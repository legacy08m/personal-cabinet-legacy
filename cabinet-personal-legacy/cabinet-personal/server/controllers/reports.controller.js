// upsert = creeaza inregistrarea daca nu exista sau o actualizeaza daca exista

const { getDatabase } = require('../config/database');
const { asyncHandler, TASK_STATUSES, REPORT_TYPES } = require('../utils/handlers');

const getReports = (req, res) => {
    const db = getDatabase();
    const userId = req.user.id;
    const { date } = req.query;
    if (!date) return res.status(400).json({ success: false, message: 'Parametrul date este obligatoriu.' });

    // includem si goal_id / status / execution_date ca front-end-ul sa poata re-randa
    // rapoartele istorice chiar daca task-ul s-a reprogramat sau si-a schimbat statusul intre timp
    const reports = db.prepare(`
        SELECT tr.*,
               t.goal_id, t.title as task_title, t.category, t.category_color,
               t.status as task_status, t.execution_date, t.execution_time, t.duration_minutes, t.importance
        FROM task_reports tr
        JOIN tasks t ON tr.task_id = t.id
        WHERE tr.user_id = ? AND tr.report_date = ?
        ORDER BY tr.created_at ASC
    `).all(userId, date);

    reports.forEach(r => {
        try { r.answers = JSON.parse(r.answers || '{}'); } catch { r.answers = {}; }
    });

    res.json({ success: true, data: reports });
};

const upsertReport = (req, res) => {
    const db = getDatabase();
    const userId = req.user.id;
    const { task_id, report_date, report_type, final_status, answers } = req.body;

    if (!task_id || !report_date) {
        return res.status(400).json({ success: false, message: 'task_id și report_date sunt obligatorii.' });
    }
    // final_status se scrie si in tasks.status
    if (report_type && !REPORT_TYPES.includes(report_type)) return res.status(400).json({ success: false, message: 'Tip de raport invalid.' });
    if (final_status && !TASK_STATUSES.includes(final_status)) return res.status(400).json({ success: false, message: 'Status invalid.' });

    const task = db.prepare('SELECT id FROM tasks WHERE id = ? AND user_id = ?').get(task_id, userId);
    if (!task) return res.status(404).json({ success: false, message: 'Task-ul nu a fost găsit.' });

    const answersJson = JSON.stringify(answers || {});

    // upsert atomic pe unique(task_id, report_date)
    db.prepare(`
        INSERT INTO task_reports (user_id, task_id, report_date, report_type, final_status, answers)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(task_id, report_date) DO UPDATE SET
            report_type = excluded.report_type,
            final_status = excluded.final_status,
            answers = excluded.answers,
            updated_at = CURRENT_TIMESTAMP
    `).run(userId, task_id, report_date, report_type || 'short', final_status || null, answersJson);

    // actualizeaza si statusul task-ului daca e specificat
    if (final_status) {
        db.prepare('UPDATE tasks SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?')
            .run(final_status, task_id, userId);
    }

    const saved = db.prepare('SELECT * FROM task_reports WHERE task_id = ? AND report_date = ? AND user_id = ?')
        .get(task_id, report_date, userId);
    try { saved.answers = JSON.parse(saved.answers || '{}'); } catch { saved.answers = {}; }

    res.json({ success: true, data: saved });
};

const getGoalReport = (req, res) => {
    const db = getDatabase();
    const userId = req.user.id;
    const { goal_id, date } = req.query;
    if (!goal_id || !date) return res.status(400).json({ success: false, message: 'goal_id și date sunt obligatorii.' });
    const goal = db.prepare('SELECT id FROM goals WHERE id = ? AND user_id = ?').get(goal_id, userId);
    if (!goal) return res.status(404).json({ success: false, message: 'Scopul nu a fost găsit.' });
    const report = db.prepare('SELECT * FROM goal_reports WHERE goal_id = ? AND report_date = ?').get(goal_id, date);
    res.json({ success: true, data: report || null });
};

const upsertGoalReport = (req, res) => {
    const db = getDatabase();
    const userId = req.user.id;
    const { goal_id, report_date, progress, notes } = req.body;
    if (!goal_id || !report_date) return res.status(400).json({ success: false, message: 'goal_id și report_date sunt obligatorii.' });
    const goal = db.prepare('SELECT id FROM goals WHERE id = ? AND user_id = ?').get(goal_id, userId);
    if (!goal) return res.status(404).json({ success: false, message: 'Scopul nu a fost găsit.' });
    // upsert atomic pe unique(goal_id, report_date)
    db.prepare(`
        INSERT INTO goal_reports (goal_id, report_date, progress, notes)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(goal_id, report_date) DO UPDATE SET
            progress = excluded.progress,
            notes = excluded.notes
    `).run(goal_id, report_date, progress ?? null, notes || null);
    const saved = db.prepare('SELECT * FROM goal_reports WHERE goal_id = ? AND report_date = ?').get(goal_id, report_date);
    res.json({ success: true, data: saved });
};

const getBlockDailyReport = (req, res) => {
    const db = getDatabase();
    const userId = req.user.id;
    const { block_id, date } = req.query;
    if (!block_id || !date) return res.status(400).json({ success: false, message: 'block_id și date sunt obligatorii.' });
    const block = db.prepare('SELECT b.id FROM blocks b JOIN goals g ON b.goal_id = g.id WHERE b.id = ? AND g.user_id = ?').get(block_id, userId);
    if (!block) return res.status(404).json({ success: false, message: 'Blocul nu a fost găsit.' });
    const report = db.prepare('SELECT * FROM block_reports WHERE block_id = ? AND report_date = ?').get(block_id, date);
    res.json({ success: true, data: report || null });
};

const upsertBlockReport = (req, res) => {
    const db = getDatabase();
    const userId = req.user.id;
    const { block_id, report_date, notes } = req.body;
    if (!block_id || !report_date) return res.status(400).json({ success: false, message: 'block_id și report_date sunt obligatorii.' });
    const block = db.prepare('SELECT b.id FROM blocks b JOIN goals g ON b.goal_id = g.id WHERE b.id = ? AND g.user_id = ?').get(block_id, userId);
    if (!block) return res.status(404).json({ success: false, message: 'Blocul nu a fost găsit.' });
    // upsert atomic pe unique(block_id, report_date)
    db.prepare(`
        INSERT INTO block_reports (block_id, report_date, notes, user_id)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(block_id, report_date) DO UPDATE SET
            notes = excluded.notes
    `).run(block_id, report_date, notes || null, userId);
    const saved = db.prepare('SELECT * FROM block_reports WHERE block_id = ? AND report_date = ?').get(block_id, report_date);
    res.json({ success: true, data: saved });
};

module.exports = {
    getReports: asyncHandler(getReports),
    upsertReport: asyncHandler(upsertReport),
    getGoalReport: asyncHandler(getGoalReport),
    upsertGoalReport: asyncHandler(upsertGoalReport),
    getBlockDailyReport: asyncHandler(getBlockDailyReport),
    upsertBlockReport: asyncHandler(upsertBlockReport)
};
