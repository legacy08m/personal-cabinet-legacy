const { getDatabase } = require('../config/database');
const {
    asyncHandler, GOAL_STATUSES, TASK_STATUSES, BLOCK_STATUSES, IMPORTANCES,
    MAX_CATEGORY_LEN, isValidHexColor, validateOptionalInt, validateProgress
} = require('../utils/handlers');

// verifica lungimea unui camp text
function validateLength(value, maxLen, fieldName) {
    if (value && value.length > maxLen) {
        return `${fieldName} depășește limita de ${maxLen} caractere.`;
    }
    return null;
}

// daca primeste string il lasa asa, altfel il serializeaza ca json
function toJsonText(v) {
    if (v === undefined || v === null) return null;
    return typeof v === 'string' ? v : JSON.stringify(v);
}

const getGoals = (req, res) => {
    const db = getDatabase();
    const userId = req.user.id;
    // filtrez si dupa user_id ca sa nu numar task-urile altui utilizator
    const goals = db.prepare(`
        SELECT g.*,
            (SELECT COUNT(*) FROM tasks t WHERE t.goal_id = g.id AND t.user_id = g.user_id AND t.status = 'executat') as completed_tasks,
            (SELECT COUNT(*) FROM tasks t WHERE t.goal_id = g.id AND t.user_id = g.user_id) as total_tasks
        FROM goals g WHERE g.user_id = ? ORDER BY g.created_at DESC
    `).all(userId);
    res.json({ success: true, data: goals });
};
// todo: la multe scopuri ar prinde bine paginare

const getGoal = (req, res) => {
    const db = getDatabase();
    const { id } = req.params;
    const userId = req.user.id;
    const goal = db.prepare('SELECT * FROM goals WHERE id = ? AND user_id = ?').get(id, userId);
    if (!goal) return res.status(404).json({ success: false, message: 'Scopul nu a fost găsit.' });
    const blocks = db.prepare('SELECT * FROM blocks WHERE goal_id = ? ORDER BY order_index ASC, created_at ASC').all(id);
    const tasks = db.prepare('SELECT * FROM tasks WHERE goal_id = ? AND user_id = ? ORDER BY execution_date ASC').all(id, userId);
    res.json({ success: true, data: { ...goal, blocks, tasks } });
};

const createGoal = (req, res) => {
    const db = getDatabase();
    const userId = req.user.id;
    const { title, category, description, why_chain, importance, success_standard, decart, resources, start_date, end_date } = req.body;
    if (!title || !category) return res.status(400).json({ success: false, message: 'Titlul și categoria sunt obligatorii.' });
    const lenErr = validateLength(title, 300, 'Titlul') || validateLength(description, 5000, 'Descrierea') || validateLength(category, MAX_CATEGORY_LEN, 'Categoria');
    if (lenErr) return res.status(400).json({ success: false, message: lenErr });
    if (importance && !IMPORTANCES.includes(importance)) return res.status(400).json({ success: false, message: 'Importanță invalidă.' });
    const result = db.prepare(`
        INSERT INTO goals (user_id, title, category, description, why_chain, importance, success_standard, decart, resources, start_date, end_date)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
        userId, title, category,
        description || null,
        toJsonText(why_chain),
        importance || 'important',
        success_standard || null,
        toJsonText(decart),
        toJsonText(resources),
        start_date || null, end_date || null
    );
    const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: goal });
};

// Actualizează un scop după id
const updateGoal = (req, res) => {
    const db = getDatabase();
    const { id } = req.params;
    const userId = req.user.id;

    const goal = db.prepare('SELECT * FROM goals WHERE id = ? AND user_id = ?').get(id, userId);
    if (!goal) return res.status(404).json({ success: false, message: 'Scopul nu a fost gasit.' });

    const body = req.body;

    if (body.status && !GOAL_STATUSES.includes(body.status)) return res.status(400).json({ success: false, message: 'Status invalid.' });
    if (body.importance && !IMPORTANCES.includes(body.importance)) return res.status(400).json({ success: false, message: 'Importanță invalidă.' });
    // validam progresul (0..100) si lungimea categoriei
    const goalValErr = validateProgress(body.progress)
        || (body.category !== undefined ? validateLength(body.category, MAX_CATEGORY_LEN, 'Categoria') : null);
    if (goalValErr) return res.status(400).json({ success: false, message: goalValErr });

    const title = body.title || goal.title;
    const category = body.category || goal.category;
    const description = body.description !== undefined ? body.description : goal.description;
    const status = body.status || goal.status;
    const progress = body.progress !== undefined ? body.progress : goal.progress;
    const conclusion = body.conclusion !== undefined ? body.conclusion : goal.conclusion;
    const start_date = body.start_date !== undefined ? body.start_date : goal.start_date;
    const end_date = body.end_date !== undefined ? body.end_date : goal.end_date;
    const importance = body.importance || goal.importance;
    const success_standard = body.success_standard !== undefined ? body.success_standard : goal.success_standard;

    // campurile json se salveaza ca string
    const why_chain = body.why_chain !== undefined
        ? toJsonText(body.why_chain)
        : goal.why_chain;
    const decart = body.decart !== undefined
        ? toJsonText(body.decart)
        : goal.decart;
    const resources = body.resources !== undefined
        ? toJsonText(body.resources)
        : goal.resources;

    db.prepare(`
        UPDATE goals
        SET title = ?, category = ?, description = ?, status = ?, progress = ?,
            conclusion = ?, start_date = ?, end_date = ?, importance = ?,
            success_standard = ?, why_chain = ?, decart = ?, resources = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND user_id = ?
    `).run(title, category, description, status, progress, conclusion,
           start_date, end_date, importance, success_standard,
           why_chain, decart, resources, id, userId);

    const updated = db.prepare('SELECT * FROM goals WHERE id = ? AND user_id = ?').get(id, userId);
    res.json({ success: true, data: updated });
};

// sterge scopul si toate datele asociate prin cascade
const deleteGoal = (req, res) => {
    const db = getDatabase();
    const { id } = req.params;
    const userId = req.user.id;
    const goal = db.prepare('SELECT * FROM goals WHERE id = ? AND user_id = ?').get(id, userId);
    if (!goal) return res.status(404).json({ success: false, message: 'Scopul nu a fost găsit.' });
    db.prepare('DELETE FROM goals WHERE id = ? AND user_id = ?').run(id, userId);
    res.json({ success: true, message: 'Scop șters.' });
};

const getBlocks = (req, res) => {
    const db = getDatabase();
    const { goalId } = req.params;
    const userId = req.user.id;
    const goal = db.prepare('SELECT id FROM goals WHERE id = ? AND user_id = ?').get(goalId, userId);
    if (!goal) return res.status(404).json({ success: false, message: 'Scopul nu a fost găsit.' });
    const blocks = db.prepare('SELECT * FROM blocks WHERE goal_id = ? ORDER BY order_index ASC, created_at ASC').all(goalId);
    res.json({ success: true, data: blocks });
};

const createBlock = (req, res) => {
    const db = getDatabase();
    const { goalId } = req.params;
    const userId = req.user.id;
    const { title, description, decart, resources, deadline, order_index, conclusion } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'Titlul este obligatoriu.' });
    const _lenErr = validateLength(title, 300, 'Titlul') || validateLength(description, 5000, 'Descrierea') || validateOptionalInt(order_index, 'order_index');
    if (_lenErr) return res.status(400).json({ success: false, message: _lenErr });
    const goal = db.prepare('SELECT id FROM goals WHERE id = ? AND user_id = ?').get(goalId, userId);
    if (!goal) return res.status(404).json({ success: false, message: 'Scopul nu a fost găsit.' });
    const result = db.prepare(`
        INSERT INTO blocks (goal_id, title, description, decart, resources, deadline, order_index, conclusion)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(goalId, title, description || null, decart || null, resources || null, deadline || null, order_index || 0, conclusion || null);
    const block = db.prepare('SELECT * FROM blocks WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: block });
};

// Actualizează un bloc după id
const updateBlock = (req, res) => {
    const db = getDatabase();
    const { goalId, blockId } = req.params;
    const userId = req.user.id;

    const goal = db.prepare('SELECT id FROM goals WHERE id = ? AND user_id = ?').get(goalId, userId);
    if (!goal) return res.status(404).json({ success: false, message: 'Scopul nu a fost gasit.' });

    const block = db.prepare('SELECT * FROM blocks WHERE id = ? AND goal_id = ?').get(blockId, goalId);
    if (!block) return res.status(404).json({ success: false, message: 'Blocul nu a fost gasit.' });

    const body = req.body;

    if (body.status && !BLOCK_STATUSES.includes(body.status)) return res.status(400).json({ success: false, message: 'Status invalid.' });
    const blockOrderErr = validateOptionalInt(body.order_index, 'order_index');
    if (blockOrderErr) return res.status(400).json({ success: false, message: blockOrderErr });

    const title = body.title || block.title;
    const description = body.description !== undefined ? body.description : block.description;
    const status = body.status || block.status;
    const deadline = body.deadline !== undefined ? body.deadline : block.deadline;
    const conclusion = body.conclusion !== undefined ? body.conclusion : block.conclusion;
    const order_index = body.order_index !== undefined ? body.order_index : block.order_index;
    const decart = body.decart !== undefined ? body.decart : block.decart;
    const resources = body.resources !== undefined ? body.resources : block.resources;

    db.prepare(`
        UPDATE blocks
        SET title = ?, description = ?, status = ?, deadline = ?,
            conclusion = ?, order_index = ?, decart = ?, resources = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND goal_id = ?
    `).run(title, description, status, deadline, conclusion, order_index, decart, resources, blockId, goalId);

    const updated = db.prepare('SELECT * FROM blocks WHERE id = ? AND goal_id = ?').get(blockId, goalId);
    res.json({ success: true, data: updated });
};

// sterge blocul; task-urile raman dar pierd referinta la bloc
const deleteBlock = (req, res) => {
    const db = getDatabase();
    const { goalId, blockId } = req.params;
    const userId = req.user.id;
    const goal = db.prepare('SELECT id FROM goals WHERE id = ? AND user_id = ?').get(goalId, userId);
    if (!goal) return res.status(404).json({ success: false, message: 'Scopul nu a fost găsit.' });
    db.prepare('DELETE FROM blocks WHERE id = ? AND goal_id = ?').run(blockId, goalId);
    res.json({ success: true, message: 'Bloc șters.' });
};

const getTasks = (req, res) => {
    const db = getDatabase();
    const userId = req.user.id;
    const { date, goalId, start_date, end_date, status } = req.query;
    // includem si categoria si importanta scopului ca sa le afisam langa task
    let query = 'SELECT t.*, g.category AS goal_category, g.importance AS goal_importance FROM tasks t LEFT JOIN goals g ON t.goal_id = g.id WHERE t.user_id = ?';
    const params = [userId];
    if (date) { query += ' AND t.execution_date = ?'; params.push(date); }
    if (start_date) { query += ' AND t.execution_date >= ?'; params.push(start_date); }
    if (end_date) { query += ' AND t.execution_date <= ?'; params.push(end_date); }
    if (goalId) { query += ' AND t.goal_id = ?'; params.push(goalId); }
    if (status) { query += ' AND t.status = ?'; params.push(status); }
    query += ' ORDER BY t.execution_time ASC';
    const tasks = db.prepare(query).all(...params);
    res.json({ success: true, data: tasks });
};

const createTask = (req, res) => {
    const db = getDatabase();
    const userId = req.user.id;
    const { title, goal_id, block_id, category, category_color, execution_date, execution_time, duration_minutes, priority_order, how_to_do, what_needed, description, status, importance } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'Titlul este obligatoriu.' });
    const _lenErr = validateLength(title, 300, 'Titlul') || validateLength(description, 5000, 'Descrierea') || validateLength(category, MAX_CATEGORY_LEN, 'Categoria');
    if (_lenErr) return res.status(400).json({ success: false, message: _lenErr });
    if (status && !TASK_STATUSES.includes(status)) return res.status(400).json({ success: false, message: 'Status invalid.' });
    if (importance && !IMPORTANCES.includes(importance)) return res.status(400).json({ success: false, message: 'Importanță invalidă.' });
    if (category_color !== undefined && category_color !== null && !isValidHexColor(category_color)) return res.status(400).json({ success: false, message: 'Culoare invalidă (format așteptat: #RRGGBB).' });
    const _taskNumErr = validateOptionalInt(duration_minutes, 'Durata') || validateOptionalInt(priority_order, 'priority_order');
    if (_taskNumErr) return res.status(400).json({ success: false, message: _taskNumErr });
    // verific ca scopul e al userului curent
    if (goal_id) {
        const g = db.prepare('SELECT id FROM goals WHERE id = ? AND user_id = ?').get(goal_id, userId);
        if (!g) return res.status(404).json({ success: false, message: 'Scopul nu a fost găsit.' });
    }
    // verific blocul prin scopul lui (bloc -> scop -> user)
    if (block_id) {
        const b = db.prepare('SELECT b.id FROM blocks b JOIN goals g ON b.goal_id = g.id WHERE b.id = ? AND g.user_id = ?').get(block_id, userId);
        if (!b) return res.status(404).json({ success: false, message: 'Blocul nu a fost găsit.' });
    }
    const result = db.prepare(`
        INSERT INTO tasks (user_id, goal_id, block_id, title, description, how_to_do, what_needed, category, category_color, execution_date, execution_time, duration_minutes, priority_order, status, importance)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(userId, goal_id || null, block_id || null, title, description || null, how_to_do || null, what_needed || null, category || 'Personal', category_color || '#8B5CF6', execution_date || null, execution_time || null, duration_minutes || null, priority_order || 0, status || 'in_asteptare', importance || null);
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: task });
};

const updateTask = (req, res) => {
    const db = getDatabase();
    const { id } = req.params;
    const userId = req.user.id;

    const task = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(id, userId);
    if (!task) return res.status(404).json({ success: false, message: 'Task-ul nu a fost gasit.' });

    const body = req.body;

    // daca task-ul se muta pe alt scop/bloc, verific ca noul scop/bloc e tot al userului
    if (body.goal_id) {
        const g = db.prepare('SELECT id FROM goals WHERE id = ? AND user_id = ?').get(body.goal_id, userId);
        if (!g) return res.status(404).json({ success: false, message: 'Scopul nu a fost găsit.' });
    }
    if (body.block_id) {
        const b = db.prepare('SELECT b.id FROM blocks b JOIN goals g ON b.goal_id = g.id WHERE b.id = ? AND g.user_id = ?').get(body.block_id, userId);
        if (!b) return res.status(404).json({ success: false, message: 'Blocul nu a fost găsit.' });
    }

    if (body.status && !TASK_STATUSES.includes(body.status)) return res.status(400).json({ success: false, message: 'Status invalid.' });
    if (body.importance !== undefined && body.importance !== null && !IMPORTANCES.includes(body.importance)) return res.status(400).json({ success: false, message: 'Importanță invalidă.' });
    if (body.category_color !== undefined && body.category_color !== null && !isValidHexColor(body.category_color)) return res.status(400).json({ success: false, message: 'Culoare invalidă (format așteptat: #RRGGBB).' });
    const _updTaskErr = (body.category !== undefined ? validateLength(body.category, MAX_CATEGORY_LEN, 'Categoria') : null)
        || validateOptionalInt(body.duration_minutes, 'Durata')
        || validateOptionalInt(body.priority_order, 'priority_order');
    if (_updTaskErr) return res.status(400).json({ success: false, message: _updTaskErr });

    const title = body.title || task.title;
    const status = body.status || task.status;
    const category = body.category || task.category;
    const category_color = body.category_color !== undefined ? body.category_color : task.category_color;
    const execution_date = body.execution_date !== undefined ? body.execution_date : task.execution_date;
    const execution_time = body.execution_time !== undefined ? body.execution_time : task.execution_time;
    const duration_minutes = body.duration_minutes !== undefined ? body.duration_minutes : task.duration_minutes;
    const priority_order = body.priority_order !== undefined ? body.priority_order : task.priority_order;
    const goal_id = body.goal_id !== undefined ? body.goal_id : task.goal_id;
    const block_id = body.block_id !== undefined ? body.block_id : task.block_id;
    const description = body.description !== undefined ? body.description : task.description;
    const how_to_do = body.how_to_do !== undefined ? body.how_to_do : task.how_to_do;
    const what_needed = body.what_needed !== undefined ? body.what_needed : task.what_needed;
    const importance = body.importance !== undefined ? body.importance : task.importance;

    db.prepare(`
        UPDATE tasks
        SET title = ?, status = ?, category = ?, category_color = ?,
            execution_date = ?, execution_time = ?, duration_minutes = ?,
            priority_order = ?, goal_id = ?, block_id = ?,
            description = ?, how_to_do = ?, what_needed = ?, importance = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND user_id = ?
    `).run(title, status, category, category_color, execution_date, execution_time,
           duration_minutes, priority_order, goal_id, block_id,
           description, how_to_do, what_needed, importance, id, userId);

    const updated = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(id, userId);
    res.json({ success: true, data: updated });
};

const deleteTask = (req, res) => {
    const db = getDatabase();
    const { id } = req.params;
    const userId = req.user.id;
    const task = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(id, userId);
    if (!task) return res.status(404).json({ success: false, message: 'Task-ul nu a fost găsit.' });
    db.prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?').run(id, userId);
    res.json({ success: true, message: 'Task șters.' });
};

// toate blocurile userului, din toate scopurile (folosit pentru selectoare)
const getAllBlocks = (req, res) => {
    const db = getDatabase();
    const userId = req.user.id;
    const blocks = db.prepare(`
        SELECT b.* FROM blocks b
        INNER JOIN goals g ON b.goal_id = g.id
        WHERE g.user_id = ?
        ORDER BY b.goal_id ASC, b.order_index ASC, b.created_at ASC
    `).all(userId);
    res.json({ success: true, data: blocks });
};

module.exports = {
    getGoals: asyncHandler(getGoals),
    getGoal: asyncHandler(getGoal),
    createGoal: asyncHandler(createGoal),
    updateGoal: asyncHandler(updateGoal),
    deleteGoal: asyncHandler(deleteGoal),
    getBlocks: asyncHandler(getBlocks),
    getAllBlocks: asyncHandler(getAllBlocks),
    createBlock: asyncHandler(createBlock),
    updateBlock: asyncHandler(updateBlock),
    deleteBlock: asyncHandler(deleteBlock),
    getTasks: asyncHandler(getTasks),
    createTask: asyncHandler(createTask),
    updateTask: asyncHandler(updateTask),
    deleteTask: asyncHandler(deleteTask)
};
