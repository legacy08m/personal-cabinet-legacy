// fiecare sesiune stocheaza emotiile selectate, sursa si raspunsurile la reflectie ca json

const { getDatabase } = require('../config/database');
const { asyncHandler } = require('../utils/handlers');

const getSessions = (req, res) => {
    const db = getDatabase();
    const userId = req.user.id;
    const sessions = db.prepare(`
        SELECT * FROM emotion_sessions WHERE user_id = ? ORDER BY created_at DESC
    `).all(userId);

    sessions.forEach(s => {
        try { s.selected_emotions = JSON.parse(s.selected_emotions || '[]'); } catch { s.selected_emotions = []; }
        try { s.source_details    = JSON.parse(s.source_details    || '{}'); } catch { s.source_details = {}; }
        try { s.reflection_answers = JSON.parse(s.reflection_answers || '{}'); } catch { s.reflection_answers = {}; }
    });

    res.json({ success: true, data: sessions });
};

const getSession = (req, res) => {
    const db = getDatabase();
    const { id } = req.params;
    const userId = req.user.id;
    const session = db.prepare('SELECT * FROM emotion_sessions WHERE id = ? AND user_id = ?').get(id, userId);
    if (!session) return res.status(404).json({ success: false, message: 'Sesiunea nu a fost găsită.' });

    try { session.selected_emotions  = JSON.parse(session.selected_emotions  || '[]'); } catch { session.selected_emotions = []; }
    try { session.source_details     = JSON.parse(session.source_details     || '{}'); } catch { session.source_details = {}; }
    try { session.reflection_answers = JSON.parse(session.reflection_answers || '{}'); } catch { session.reflection_answers = {}; }

    res.json({ success: true, data: session });
};

const createSession = (req, res) => {
    const db = getDatabase();
    const userId = req.user.id;
    const { name, session_date, selected_emotions, source_type, source_details, reflection_answers, feels_overwhelmed } = req.body;

    if (!session_date) return res.status(400).json({ success: false, message: 'session_date este obligatoriu.' });

    const result = db.prepare(`
        INSERT INTO emotion_sessions (user_id, name, session_date, selected_emotions, source_type, source_details, reflection_answers, feels_overwhelmed)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
        userId,
        name || null,
        session_date,
        JSON.stringify(selected_emotions || []),
        source_type || null,
        JSON.stringify(source_details || {}),
        JSON.stringify(reflection_answers || {}),
        feels_overwhelmed ? 1 : 0
    );

    const session = db.prepare('SELECT * FROM emotion_sessions WHERE id = ?').get(result.lastInsertRowid);
    try { session.selected_emotions  = JSON.parse(session.selected_emotions  || '[]'); } catch { session.selected_emotions = []; }
    try { session.source_details     = JSON.parse(session.source_details     || '{}'); } catch { session.source_details = {}; }
    try { session.reflection_answers = JSON.parse(session.reflection_answers || '{}'); } catch { session.reflection_answers = {}; }

    res.status(201).json({ success: true, data: session });
};

// actualizeaza doar campurile trimise explicit
const updateSession = (req, res) => {
    const db = getDatabase();
    const { id } = req.params;
    const userId = req.user.id;
    const session = db.prepare('SELECT id FROM emotion_sessions WHERE id = ? AND user_id = ?').get(id, userId);
    if (!session) return res.status(404).json({ success: false, message: 'Sesiunea nu a fost găsită.' });
    const b = req.body;
    const sets = [], vals = [];
    if ('name' in b)               { sets.push('name = ?');               vals.push(b.name || null); }
    if ('selected_emotions' in b)  { sets.push('selected_emotions = ?');  vals.push(JSON.stringify(b.selected_emotions || [])); }
    if ('source_type' in b)        { sets.push('source_type = ?');        vals.push(b.source_type || null); }
    if ('source_details' in b)     { sets.push('source_details = ?');     vals.push(JSON.stringify(b.source_details || {})); }
    if ('reflection_answers' in b) { sets.push('reflection_answers = ?'); vals.push(JSON.stringify(b.reflection_answers || {})); }
    if ('feels_overwhelmed' in b)  { sets.push('feels_overwhelmed = ?');  vals.push(b.feels_overwhelmed ? 1 : 0); }
    if (sets.length === 0) return res.status(400).json({ success: false, message: 'Niciun câmp de actualizat.' });
    vals.push(id, userId);
    db.prepare(`UPDATE emotion_sessions SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`).run(...vals);
    const updated = db.prepare('SELECT * FROM emotion_sessions WHERE id = ? AND user_id = ?').get(id, userId);
    try { updated.selected_emotions  = JSON.parse(updated.selected_emotions  || '[]'); } catch { updated.selected_emotions = []; }
    try { updated.source_details     = JSON.parse(updated.source_details     || '{}'); } catch { updated.source_details = {}; }
    try { updated.reflection_answers = JSON.parse(updated.reflection_answers || '{}'); } catch { updated.reflection_answers = {}; }
    res.json({ success: true, data: updated });
};

const deleteSession = (req, res) => {
    const db = getDatabase();
    const { id } = req.params;
    const userId = req.user.id;
    const session = db.prepare('SELECT id FROM emotion_sessions WHERE id = ? AND user_id = ?').get(id, userId);
    if (!session) return res.status(404).json({ success: false, message: 'Sesiunea nu a fost găsită.' });
    db.prepare('DELETE FROM emotion_sessions WHERE id = ? AND user_id = ?').run(id, userId);
    res.json({ success: true, message: 'Sesiunea a fost ștearsă.' });
};

module.exports = {
    getSessions: asyncHandler(getSessions),
    getSession: asyncHandler(getSession),
    createSession: asyncHandler(createSession),
    updateSession: asyncHandler(updateSession),
    deleteSession: asyncHandler(deleteSession)
};
