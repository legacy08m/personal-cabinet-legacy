// un spatiu = folder de pagini; fiecare pagina are titlu si continut json (blocuri de text)

const { getDatabase } = require('../config/database');
const { asyncHandler } = require('../utils/handlers');

const getSpaces = (req, res) => {
    const db = getDatabase();
    const userId = req.user.id;
    const spaces = db.prepare('SELECT * FROM journal_spaces WHERE user_id = ? ORDER BY created_at DESC').all(userId);
    res.json({ success: true, data: spaces });
};

const createSpace = (req, res) => {
    const { title, description } = req.body;
    const userId = req.user.id;
    if (!title) {
        return res.status(400).json({ success: false, message: 'Titlul este obligatoriu.' });
    }
    const db = getDatabase();
    const result = db.prepare('INSERT INTO journal_spaces (user_id, title, description) VALUES (?, ?, ?)')
        .run(userId, title, description || null);
    const created = db.prepare('SELECT * FROM journal_spaces WHERE id = ?').get(result.lastInsertRowid);
    res.json({ success: true, data: created });
};

const getPagesForSpace = (req, res) => {
    const { spaceId } = req.params;
    const userId = req.user.id;
    const db = getDatabase();

    const space = db.prepare('SELECT * FROM journal_spaces WHERE id = ? AND user_id = ?').get(spaceId, userId);
    if (!space) {
        return res.status(404).json({ success: false, message: 'Spațiul nu a fost găsit.' });
    }

    const pages = db.prepare('SELECT id, journal_space_id, title, created_at, updated_at FROM journal_pages WHERE journal_space_id = ? AND user_id = ? ORDER BY updated_at DESC')
        .all(spaceId, userId);
    res.json({ success: true, data: pages });
};

const createPage = (req, res) => {
    const { spaceId, title, content } = req.body;
    const userId = req.user.id;

    if (!spaceId || !title) {
        return res.status(400).json({ success: false, message: 'ID-ul spațiului și titlul sunt obligatorii.' });
    }

    const db = getDatabase();

    const space = db.prepare('SELECT * FROM journal_spaces WHERE id = ? AND user_id = ?').get(spaceId, userId);
    if (!space) {
        return res.status(404).json({ success: false, message: 'Spațiul nu a fost găsit.' });
    }

    // continut implicit daca nu e trimis: un paragraf gol
    const defaultContent = content || JSON.stringify([
        { id: 'b1', type: 'paragraph', text: '' }
    ]);

    const result = db.prepare('INSERT INTO journal_pages (journal_space_id, user_id, title, content) VALUES (?, ?, ?, ?)')
        .run(spaceId, userId, title, defaultContent);
    const created = db.prepare('SELECT * FROM journal_pages WHERE id = ?').get(result.lastInsertRowid);
    res.json({ success: true, data: created });
};

const getPage = (req, res) => {
    const { pageId } = req.params;
    const userId = req.user.id;
    const db = getDatabase();

    const page = db.prepare('SELECT * FROM journal_pages WHERE id = ? AND user_id = ?').get(pageId, userId);
    if (!page) {
        return res.status(404).json({ success: false, message: 'Pagina nu a fost găsită.' });
    }

    // continutul e stocat ca string json, il parsam inainte sa trimitems
    if (typeof page.content === 'string') {
        try {
            page.content = JSON.parse(page.content);
        } catch (e) {
            page.content = [];
        }
    }

    res.json({ success: true, data: page });
};

const updatePage = (req, res) => {
    const { pageId } = req.params;
    const { title, content } = req.body;
    const userId = req.user.id;
    const db = getDatabase();

    const page = db.prepare('SELECT * FROM journal_pages WHERE id = ? AND user_id = ?').get(pageId, userId);
    if (!page) {
        return res.status(404).json({ success: false, message: 'Pagina nu a fost găsită.' });
    }

    // construiesc update-ul dinamic; valorile raman parametrizate
    const updates = [];
    const values = [];

    if (title !== undefined) {
        updates.push('title = ?');
        values.push(title);
    }

    if (content !== undefined) {
        // continutul se salveaza ca string json
        const contentStr = typeof content === 'string' ? content : JSON.stringify(content);
        updates.push('content = ?');
        values.push(contentStr);
    }

    if (updates.length === 0) {
        return res.status(400).json({ success: false, message: 'Niciun câmp de actualizat.' });
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(pageId);
    values.push(userId);

    const query = `UPDATE journal_pages SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`;
    db.prepare(query).run(...values);

    const updatedPage = db.prepare('SELECT * FROM journal_pages WHERE id = ? AND user_id = ?').get(pageId, userId);
    if (typeof updatedPage.content === 'string') {
        try {
            updatedPage.content = JSON.parse(updatedPage.content);
        } catch (e) {
            updatedPage.content = [];
        }
    }

    res.json({ success: true, data: updatedPage });
};

const updateSpace = (req, res) => {
    const { spaceId } = req.params;
    const { title, description } = req.body;
    const userId = req.user.id;
    if (!title || !title.trim()) {
        return res.status(400).json({ success: false, message: 'Titlul este obligatoriu.' });
    }
    const db = getDatabase();
    const space = db.prepare('SELECT id FROM journal_spaces WHERE id = ? AND user_id = ?').get(spaceId, userId);
    if (!space) return res.status(404).json({ success: false, message: 'Spațiul nu a fost găsit.' });
    // description e optional, ca la createSpace; il actualizam doar cand e trimis explicit
    if (description !== undefined) {
        db.prepare('UPDATE journal_spaces SET title = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?')
            .run(title.trim(), description || null, spaceId, userId);
    } else {
        db.prepare('UPDATE journal_spaces SET title = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?')
            .run(title.trim(), spaceId, userId);
    }
    const updated = db.prepare('SELECT * FROM journal_spaces WHERE id = ?').get(spaceId);
    res.json({ success: true, data: updated });
};

const deletePage = (req, res) => {
    const { pageId } = req.params;
    const userId = req.user.id;
    const db = getDatabase();

    const page = db.prepare('SELECT * FROM journal_pages WHERE id = ? AND user_id = ?').get(pageId, userId);
    if (!page) {
        return res.status(404).json({ success: false, message: 'Pagina nu a fost găsită.' });
    }

    db.prepare('DELETE FROM journal_pages WHERE id = ? AND user_id = ?').run(pageId, userId);
    res.json({ success: true, message: 'Pagina a fost ștearsă.' });
};

const deleteSpace = (req, res) => {
    const { spaceId } = req.params;
    const userId = req.user.id;
    const db = getDatabase();

    const space = db.prepare('SELECT * FROM journal_spaces WHERE id = ? AND user_id = ?').get(spaceId, userId);
    if (!space) {
        return res.status(404).json({ success: false, message: 'Spațiul nu a fost găsit.' });
    }

    // stergem paginile explicit inainte de spatiu
    db.prepare('DELETE FROM journal_pages WHERE journal_space_id = ? AND user_id = ?').run(spaceId, userId);
    db.prepare('DELETE FROM journal_spaces WHERE id = ? AND user_id = ?').run(spaceId, userId);

    res.json({ success: true, message: 'Spațiul și toate paginile lui au fost șterse.' });
};

module.exports = {
    getSpaces: asyncHandler(getSpaces),
    createSpace: asyncHandler(createSpace),
    updateSpace: asyncHandler(updateSpace),
    getPagesForSpace: asyncHandler(getPagesForSpace),
    createPage: asyncHandler(createPage),
    getPage: asyncHandler(getPage),
    updatePage: asyncHandler(updatePage),
    deletePage: asyncHandler(deletePage),
    deleteSpace: asyncHandler(deleteSpace)
};
