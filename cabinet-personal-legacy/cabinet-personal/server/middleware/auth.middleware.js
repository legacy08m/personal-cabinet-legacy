// verifica daca userul are un token jwt valid; aplicat pe rutele protejate

const jwt = require('jsonwebtoken');
const { getDatabase } = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET;

function requireAuth(req, res, next) {
    // extrage tokenul din headerul authorization (format: "Bearer <token>")
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
        return res.status(401).json({ success: false, message: 'Token de autentificare lipsă.' });
    }

    let payload;
    try {
        // verifica semnatura si expirarea tokenului; payload contine id, username, email, token_version
        payload = jwt.verify(token, JWT_SECRET);
    } catch (err) {
        return res.status(401).json({ success: false, message: 'Token invalid sau expirat.' });
    }

    // compara token_version din token cu cel din baza; daca difera, tokenul a fost invalidat
    // (se intampla la schimbarea parolei sau stergerea contului)
    const db = getDatabase();
    const row = db.prepare('SELECT token_version FROM users WHERE id = ?').get(payload.id);
    if (!row || row.token_version !== payload.token_version) {
        return res.status(401).json({ success: false, message: 'Sesiune invalidată. Autentifică-te din nou.' });
    }

    req.user = payload;
    next();
}

module.exports = { requireAuth };
