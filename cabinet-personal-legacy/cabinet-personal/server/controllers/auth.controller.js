const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { getDatabase } = require('../config/database');
const { asyncHandler } = require('../utils/handlers');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = '7d';
const SALT_ROUNDS = 10; // echilibru intre securitate si viteza

// hash fals cand emailul nu exista, ca sa rulam tot un bcrypt.compare si timpul de raspuns sa fie la fel
// (asa nu se poate ghici ce emailuri exista)
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('cont-inexistent-timing-guard', SALT_ROUNDS);

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD
    }
});

async function signup(req, res) {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
        return res.status(400).json({ success: false, message: 'Toate câmpurile sunt obligatorii.' });
    }
    // verifica formatul de email
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        return res.status(400).json({ success: false, message: 'Email invalid.' });
    }
    if (password.length < 6) {
        return res.status(400).json({ success: false, message: 'Parola trebuie să aibă cel puțin 6 caractere.' });
    }
    if (username.length > 100) return res.status(400).json({ success: false, message: 'Username-ul depășește 100 caractere.' });
    if (email.length > 255) return res.status(400).json({ success: false, message: 'Email-ul depășește 255 caractere.' });
    if (password.length > 128) return res.status(400).json({ success: false, message: 'Parola depășește 128 caractere.' });

    const db = getDatabase();

    const existing = db.prepare('SELECT id FROM users WHERE email = ? OR username = ?').get(email, username);
    if (existing) {
        return res.status(409).json({ success: false, message: 'Email-ul sau numele de utilizator există deja.' });
    }

    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
    const result = db.prepare(
        'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)'
    ).run(username, email, password_hash);

    // includ token_version in token ca sa putem invalida sesiunile vechi la schimbarea parolei
    const token = jwt.sign({ id: result.lastInsertRowid, username, email, token_version: 0 }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    res.status(201).json({ success: true, token, user: { id: result.lastInsertRowid, username, email } });
}

async function login(req, res) {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Email și parolă sunt obligatorii.' });
    }

    const db = getDatabase();
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

    // compara parola; daca userul nu exista folosim hash-ul fals ca timpii sa fie similari
    const passwordOk = await bcrypt.compare(password, user ? user.password_hash : DUMMY_PASSWORD_HASH);
    if (!user || !passwordOk) {
        return res.status(401).json({ success: false, message: 'Email sau parolă incorectă.' });
    }

    const token = jwt.sign({ id: user.id, username: user.username, email: user.email, token_version: user.token_version }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    res.json({ success: true, token, user: { id: user.id, username: user.username, email: user.email } });
}

function logout(req, res) {
    // tokenul e sters de client; serverul nu tine sesiuni
    res.json({ success: true, message: 'Deconectat cu succes.' });
}

function getMe(req, res) {
    // intoarcem date proaspete din DB, nu payload-ul (posibil invechit) din token;
    // asa /me reflecta modificarile de profil facute in alta sesiune
    const db = getDatabase();
    const user = db.prepare('SELECT id, username, email, created_at, updated_at FROM users WHERE id = ?').get(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'Utilizatorul nu a fost găsit.' });
    res.json({ success: true, user });
}

async function updateProfile(req, res) {
    const db = getDatabase();
    const userId = req.user.id;
    const { username, email, currentPassword } = req.body;

    if (!username && !email) {
        return res.status(400).json({ success: false, message: 'Cel puțin un câmp trebuie completat.' });
    }

    const current = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!current) return res.status(404).json({ success: false, message: 'Utilizatorul nu a fost găsit.' });

    const newUsername = username || current.username;
    const newEmail    = email    || current.email;

    // schimbarea emailului necesita confirmarea parolei
    if (newEmail !== current.email) {
        if (!currentPassword) {
            return res.status(400).json({ success: false, message: 'Introdu parola curentă pentru a schimba emailul.' });
        }
        if (!(await bcrypt.compare(currentPassword, current.password_hash))) {
            return res.status(403).json({ success: false, message: 'Parola introdusă este incorectă.' });
        }
        const taken = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(newEmail, userId);
        if (taken) return res.status(409).json({ success: false, message: 'Email-ul este deja folosit.' });
    }
    if (newUsername !== current.username) {
        const taken = db.prepare('SELECT id FROM users WHERE username = ? AND id != ?').get(newUsername, userId);
        if (taken) return res.status(409).json({ success: false, message: 'Username-ul este deja folosit.' });
    }

    db.prepare('UPDATE users SET username = ?, email = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(newUsername, newEmail, userId);

    // token_version ramane neschimbat; emitem token nou cu datele actualizate
    const updatedUser = { id: userId, username: newUsername, email: newEmail };
    const token = jwt.sign({ ...updatedUser, token_version: current.token_version }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    res.json({ success: true, user: updatedUser, token });
}

async function changePassword(req, res) {
    const db = getDatabase();
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        return res.status(400).json({ success: false, message: 'Parola curentă și cea nouă sunt obligatorii.' });
    }
    if (newPassword.length < 6) {
        return res.status(400).json({ success: false, message: 'Parola nouă trebuie să aibă cel puțin 6 caractere.' });
    }
    if (newPassword.length > 128) {
        return res.status(400).json({ success: false, message: 'Parola nouă depășește 128 caractere.' });
    }

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!user || !(await bcrypt.compare(currentPassword, user.password_hash))) {
        return res.status(403).json({ success: false, message: 'Parola curentă este incorectă.' });
    }

    const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    // creste token_version ca sa invalideze sesiunile vechi
    db.prepare('UPDATE users SET password_hash = ?, token_version = token_version + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newHash, userId);

    // emite token nou pentru sesiunea curenta, ca userul sa nu fie deconectat imediat
    const fresh = db.prepare('SELECT id, username, email, token_version FROM users WHERE id = ?').get(userId);
    const token = jwt.sign({ id: fresh.id, username: fresh.username, email: fresh.email, token_version: fresh.token_version }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    res.json({ success: true, message: 'Parola a fost schimbată cu succes.', token });
}

async function deleteAccount(req, res) {
    const db = getDatabase();
    const userId = req.user.id;
    const { password } = req.body;

    if (!password) {
        return res.status(400).json({ success: false, message: 'Parola este obligatorie pentru ștergerea contului.' });
    }

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        return res.status(403).json({ success: false, message: 'Parola introdusă este incorectă.' });
    }

    // cascade sterge automat scopurile, task-urile etc.
    db.prepare('DELETE FROM users WHERE id = ?').run(userId);

    res.json({ success: true, message: 'Contul a fost șters definitiv.' });
}

async function forgotPassword(req, res) {
    const db = getDatabase();
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email-ul este obligatoriu.' });

    const user = db.prepare('SELECT id, username FROM users WHERE email = ?').get(email);
    // raspundem cu succes chiar daca emailul nu exista, ca sa nu dezvaluim ce conturi exista
    if (!user) return res.json({ success: true });

    const token = crypto.randomBytes(32).toString('hex');
    // stochez hash-ul sha256, nu tokenul brut; tokenul brut pleaca doar in email
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    db.prepare('DELETE FROM password_reset_tokens WHERE user_id = ?').run(user.id);
    db.prepare('INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES (?, ?, ?)').run(user.id, tokenHash, expiresAt);

    const baseUrl = process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`;
    const resetUrl = `${baseUrl}/pages/reset-password.html?token=${token}`;

    try {
        await transporter.sendMail({
            from: `"Cabinet Personal" <${process.env.GMAIL_USER}>`,
            to: email,
            subject: 'Restabilire parolă — Cabinet Personal',
            html: `
                <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#131315;color:#E8E8EA;border-radius:12px;">
                    <h2 style="color:#5C8A7A;margin-bottom:8px;">Cabinet Personal</h2>
                    <p style="color:#9CA3AF;margin-bottom:24px;">Ai solicitat resetarea parolei.</p>
                    <p style="margin-bottom:24px;">Salut, <strong>${user.username}</strong>! Apasă butonul de mai jos pentru a seta o parolă nouă. Link-ul expiră în <strong>1 oră</strong>.</p>
                    <a href="${resetUrl}" style="display:inline-block;background:#5C8A7A;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;">Resetează parola</a>
                    <p style="margin-top:24px;font-size:12px;color:#6B6B7A;">Dacă nu ai solicitat resetarea, ignoră acest email. Parola ta rămâne neschimbată.</p>
                </div>
            `
        });
    } catch (emailErr) {
        console.error('Eroare la trimiterea emailului de resetare:', emailErr);
    }

    res.json({ success: true });
}

async function resetPassword(req, res) {
    const db = getDatabase();
    const { token, newPassword } = req.body;
    if (!token || !newPassword) return res.status(400).json({ success: false, message: 'Token și parola nouă sunt obligatorii.' });
    if (newPassword.length < 6) return res.status(400).json({ success: false, message: 'Parola trebuie să aibă cel puțin 6 caractere.' });
    if (newPassword.length > 128) return res.status(400).json({ success: false, message: 'Parola depășește 128 caractere.' });

    // caut dupa hash-ul tokenului, nu dupa tokenul brut
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const record = db.prepare('SELECT * FROM password_reset_tokens WHERE token = ? AND used = 0').get(tokenHash);
    if (!record) return res.status(400).json({ success: false, message: 'Link invalid sau deja folosit.' });
    if (new Date(record.expires_at) < new Date()) return res.status(400).json({ success: false, message: 'Link-ul a expirat. Solicită unul nou.' });

    const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    // creste token_version; sesiunile vechi vor primi 401 la urmatoarea cerere
    db.prepare('UPDATE users SET password_hash = ?, token_version = token_version + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newHash, record.user_id);
    db.prepare('UPDATE password_reset_tokens SET used = 1 WHERE id = ?').run(record.id);

    res.json({ success: true, message: 'Parola a fost resetată cu succes.' });
}

// invelite in asyncHandler ca sa prinda erorile de baza (ex: unique pe email -> 409)
module.exports = {
    signup: asyncHandler(signup),
    login: asyncHandler(login),
    logout: asyncHandler(logout),
    getMe: asyncHandler(getMe),
    updateProfile: asyncHandler(updateProfile),
    changePassword: asyncHandler(changePassword),
    deleteAccount: asyncHandler(deleteAccount),
    forgotPassword: asyncHandler(forgotPassword),
    resetPassword: asyncHandler(resetPassword)
};
