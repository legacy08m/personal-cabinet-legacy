// configureaza baza de date sqlite: initializeaza schema, ruleaza migrarile

const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

// db_path poate fi suprascris din env; folosit la teste pe o baza temporara
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../database/app.db');
const SCHEMA_PATH = path.join(__dirname, '../database/schema.sql');

let db = null;

// aduce o baza mai veche la zi; rulata o singura data, versiunea e tinuta minte in runMigrations
const legacyChecks = (db) => {
    // recreeaza goals daca are statusuri vechi ('active') sau coloane lipsa
    const goalCols = db.prepare('PRAGMA table_info(goals)').all().map(c => c.name);
    const goalsStatusInfo = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='goals'").get();
    const hasWrongStatus = goalsStatusInfo && goalsStatusInfo.sql.includes("'active'");
    if (hasWrongStatus || !goalCols.includes('importance')) {
        db.exec(`
      CREATE TABLE IF NOT EXISTS goals_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        description TEXT,
        why_chain TEXT,
        importance TEXT DEFAULT 'important',
        success_standard TEXT,
        decart TEXT,
        resources TEXT,
        start_date DATE,
        end_date DATE,
        status TEXT DEFAULT 'in_curs' CHECK(status IN ('in_curs','executat','inghetat','esuat','replanificare','in_asteptare')),
        progress REAL DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      INSERT INTO goals_new (id, user_id, title, category, description, why_chain, start_date, end_date, created_at, updated_at,
        importance, success_standard, decart, resources, progress, status)
      SELECT id, user_id, title, category, description, why_chain, start_date, end_date, created_at, updated_at,
        COALESCE(${goalCols.includes('importance') ? 'importance' : "NULL"}, 'important'),
        ${goalCols.includes('success_standard') ? 'success_standard' : 'NULL'},
        ${goalCols.includes('decart') ? 'decart' : 'NULL'},
        ${goalCols.includes('resources') ? 'resources' : 'NULL'},
        ${goalCols.includes('progress') ? 'progress' : '0'},
        CASE status
          WHEN 'active'    THEN 'in_curs'
          WHEN 'completed' THEN 'executat'
          WHEN 'abandoned' THEN 'esuat'
          WHEN 'paused'    THEN 'inghetat'
          ELSE CASE WHEN status IN ('in_curs','executat','inghetat','esuat','replanificare','in_asteptare') THEN status ELSE 'in_curs' END
        END
      FROM goals;
      DROP TABLE goals;
      ALTER TABLE goals_new RENAME TO goals;
      CREATE INDEX IF NOT EXISTS idx_goals_user_id ON goals(user_id);
    `);
    } else {
        if (!goalCols.includes('progress'))         db.exec("ALTER TABLE goals ADD COLUMN progress REAL DEFAULT 0");
        if (!goalCols.includes('success_standard')) db.exec("ALTER TABLE goals ADD COLUMN success_standard TEXT");
        if (!goalCols.includes('decart'))           db.exec("ALTER TABLE goals ADD COLUMN decart TEXT");
        if (!goalCols.includes('resources'))        db.exec("ALTER TABLE goals ADD COLUMN resources TEXT");
    }

    // adauga coloana conclusion daca lipseste din goals
    const goalColsPost = db.prepare('PRAGMA table_info(goals)').all().map(c => c.name);
    if (!goalColsPost.includes('conclusion')) db.exec("ALTER TABLE goals ADD COLUMN conclusion TEXT");

    // adauga coloane lipsa in blocks
    const blockCols = db.prepare('PRAGMA table_info(blocks)').all().map(c => c.name);
    if (!blockCols.includes('status'))      db.exec("ALTER TABLE blocks ADD COLUMN status TEXT DEFAULT 'in_asteptare'");
    if (!blockCols.includes('deadline'))    db.exec("ALTER TABLE blocks ADD COLUMN deadline DATE");
    if (!blockCols.includes('order_index')) db.exec("ALTER TABLE blocks ADD COLUMN order_index INTEGER DEFAULT 0");
    if (!blockCols.includes('conclusion'))  db.exec("ALTER TABLE blocks ADD COLUMN conclusion TEXT");

    // creeaza tasks daca nu exista si adauga coloanele lipsa
    db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      goal_id INTEGER,
      block_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      how_to_do TEXT,
      what_needed TEXT,
      category TEXT DEFAULT 'Personal',
      category_color TEXT DEFAULT '#8B5CF6',
      status TEXT DEFAULT 'in_asteptare' CHECK(status IN ('executat','in_asteptare','in_curs','inghetat','replanificare','esuat')),
      priority_order INTEGER DEFAULT 0,
      execution_date DATE,
      execution_time TEXT,
      duration_minutes INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_goal_id ON tasks(goal_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_execution_date ON tasks(execution_date);
  `);
    // adauga coloane lipsa in task_reports
    const taskReportCols = db.prepare('PRAGMA table_info(task_reports)').all().map(c => c.name);
    if (taskReportCols.length === 0) {
        db.exec(`
      CREATE TABLE IF NOT EXISTS task_reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        task_id INTEGER NOT NULL,
        report_date DATE NOT NULL,
        report_type TEXT DEFAULT 'short',
        final_status TEXT,
        answers TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(task_id, report_date),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_task_reports_user_date ON task_reports(user_id, report_date);
    `);
    } else {
        if (!taskReportCols.includes('user_id'))      db.exec("ALTER TABLE task_reports ADD COLUMN user_id INTEGER");
        if (!taskReportCols.includes('report_type'))  db.exec("ALTER TABLE task_reports ADD COLUMN report_type TEXT DEFAULT 'short'");
        if (!taskReportCols.includes('final_status')) db.exec("ALTER TABLE task_reports ADD COLUMN final_status TEXT");
        if (!taskReportCols.includes('answers'))      db.exec("ALTER TABLE task_reports ADD COLUMN answers TEXT");
        if (!taskReportCols.includes('updated_at'))   db.exec("ALTER TABLE task_reports ADD COLUMN updated_at DATETIME DEFAULT CURRENT_TIMESTAMP");
    }

    const taskCols = db.prepare('PRAGMA table_info(tasks)').all().map(c => c.name);
    if (!taskCols.includes('block_id'))          db.exec("ALTER TABLE tasks ADD COLUMN block_id INTEGER");
    if (!taskCols.includes('how_to_do'))         db.exec("ALTER TABLE tasks ADD COLUMN how_to_do TEXT");
    if (!taskCols.includes('what_needed'))       db.exec("ALTER TABLE tasks ADD COLUMN what_needed TEXT");
    if (!taskCols.includes('category'))          db.exec("ALTER TABLE tasks ADD COLUMN category TEXT DEFAULT 'Personal'");
    if (!taskCols.includes('category_color'))    db.exec("ALTER TABLE tasks ADD COLUMN category_color TEXT DEFAULT '#8B5CF6'");
    if (!taskCols.includes('priority_order'))    db.exec("ALTER TABLE tasks ADD COLUMN priority_order INTEGER DEFAULT 0");
    if (!taskCols.includes('execution_time'))    db.exec("ALTER TABLE tasks ADD COLUMN execution_time TEXT");
    if (!taskCols.includes('duration_minutes'))  db.exec("ALTER TABLE tasks ADD COLUMN duration_minutes INTEGER");
    if (!taskCols.includes('updated_at'))        db.exec("ALTER TABLE tasks ADD COLUMN updated_at DATETIME DEFAULT CURRENT_TIMESTAMP");
    if (!taskCols.includes('importance'))        db.exec("ALTER TABLE tasks ADD COLUMN importance TEXT");

    // task-urile se sterg odata cu scopul, prin legatura goal_id pe cascade
    // verifica specific legatura goal_id, nu block_id; block_id pastreaza 'on delete set null' intentionat
    const tasksSchemaInfo = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='tasks'").get();
    const goalIdSetNull = tasksSchemaInfo &&
        /goal_id\s*\)\s*REFERENCES\s+goals\s*\(\s*id\s*\)\s+ON\s+DELETE\s+SET\s+NULL/i.test(tasksSchemaInfo.sql);
    if (goalIdSetNull) {
        db.exec(`
      DROP TABLE IF EXISTS tasks_new;
      DELETE FROM tasks WHERE goal_id IS NULL;
      CREATE TABLE tasks_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        goal_id INTEGER,
        block_id INTEGER,
        title TEXT NOT NULL,
        description TEXT,
        how_to_do TEXT,
        what_needed TEXT,
        category TEXT DEFAULT 'Personal',
        category_color TEXT DEFAULT '#8B5CF6',
        status TEXT DEFAULT 'in_asteptare' CHECK(status IN ('executat','in_asteptare','in_curs','inghetat','replanificare','esuat')),
        priority_order INTEGER DEFAULT 0,
        execution_date DATE,
        execution_time TEXT,
        duration_minutes INTEGER,
        importance TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
      );
      INSERT INTO tasks_new (id,user_id,goal_id,block_id,title,description,how_to_do,what_needed,
        category,category_color,status,priority_order,execution_date,execution_time,duration_minutes,
        importance,created_at,updated_at)
      SELECT id,user_id,goal_id,block_id,title,description,how_to_do,what_needed,
        category,category_color,status,priority_order,execution_date,execution_time,duration_minutes,
        importance,created_at,updated_at FROM tasks;
      DROP TABLE tasks;
      ALTER TABLE tasks_new RENAME TO tasks;
      CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
      CREATE INDEX IF NOT EXISTS idx_tasks_goal_id ON tasks(goal_id);
      CREATE INDEX IF NOT EXISTS idx_tasks_execution_date ON tasks(execution_date);
    `);
    }

    // creeaza tabela pentru tokenurile de resetare parola daca nu exista
    const prtTables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='password_reset_tokens'").get();
    if (!prtTables) {
        db.exec(`
      CREATE TABLE password_reset_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        token TEXT NOT NULL UNIQUE,
        expires_at DATETIME NOT NULL,
        used INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `);
    }

    // adauga user_id la block_reports daca lipseste, ca sa putem filtra pe utilizator
    const blockReportCols = db.prepare('PRAGMA table_info(block_reports)').all().map(c => c.name);
    if (!blockReportCols.includes('user_id')) {
        db.exec(`
      ALTER TABLE block_reports ADD COLUMN user_id INTEGER;
      UPDATE block_reports
        SET user_id = (
          SELECT g.user_id FROM blocks b JOIN goals g ON b.goal_id = g.id WHERE b.id = block_reports.block_id
        )
        WHERE user_id IS NULL;
      CREATE INDEX IF NOT EXISTS idx_block_reports_user_id ON block_reports(user_id);
    `);
    }

    // adauga cheia straina pe block_id in tasks; sqlite necesita recrearea tabelei pentru asta
    const tasksSchemaFk = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='tasks'").get();
    if (tasksSchemaFk && !tasksSchemaFk.sql.includes('REFERENCES blocks')) {
        db.exec(`
      DROP TABLE IF EXISTS tasks_fk_new;
      CREATE TABLE tasks_fk_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        goal_id INTEGER,
        block_id INTEGER,
        title TEXT NOT NULL,
        description TEXT,
        how_to_do TEXT,
        what_needed TEXT,
        category TEXT DEFAULT 'Personal',
        category_color TEXT DEFAULT '#8B5CF6',
        status TEXT DEFAULT 'in_asteptare' CHECK(status IN ('executat','in_asteptare','in_curs','inghetat','replanificare','esuat')),
        priority_order INTEGER DEFAULT 0,
        execution_date DATE,
        execution_time TEXT,
        duration_minutes INTEGER,
        importance TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE,
        FOREIGN KEY (block_id) REFERENCES blocks(id) ON DELETE SET NULL
      );
      INSERT INTO tasks_fk_new SELECT id,user_id,goal_id,block_id,title,description,how_to_do,what_needed,
        category,category_color,status,priority_order,execution_date,execution_time,duration_minutes,
        importance,created_at,updated_at FROM tasks;
      DROP TABLE tasks;
      ALTER TABLE tasks_fk_new RENAME TO tasks;
      CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
      CREATE INDEX IF NOT EXISTS idx_tasks_goal_id ON tasks(goal_id);
      CREATE INDEX IF NOT EXISTS idx_tasks_execution_date ON tasks(execution_date);
    `);
    }

    // recreeaza emotion_sessions daca nu are coloana selected_emotions
    const emotionCols = db.prepare('PRAGMA table_info(emotion_sessions)').all().map(c => c.name);
    const hasOldSchema = !emotionCols.includes('selected_emotions');
    if (hasOldSchema) {
        db.exec(`
      DROP TABLE IF EXISTS emotion_sessions;
      CREATE TABLE emotion_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT,
        session_date DATE NOT NULL,
        selected_emotions TEXT,
        source_type TEXT,
        source_details TEXT,
        reflection_answers TEXT,
        feels_overwhelmed INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_emotion_sessions_user_id ON emotion_sessions(user_id);
    `);
    }
};

// curata task_reports daca are coloane vechi (status/notes) sau report_type fara check
const rebuildTaskReports = (db) => {
    const info = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='task_reports'").get();
    if (!info) return; // nu exista inca, schema.sql o va crea
    const cols = db.prepare('PRAGMA table_info(task_reports)').all().map(c => c.name);
    const hasCheck = /CHECK\s*\(\s*report_type/i.test(info.sql);
    const hasDeadCols = cols.includes('status') || cols.includes('notes');
    if (hasCheck && !hasDeadCols) return; // structura e deja corecta

    db.exec(`
    DROP TABLE IF EXISTS task_reports_new;
    CREATE TABLE task_reports_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      task_id INTEGER NOT NULL,
      report_date DATE NOT NULL,
      report_type TEXT DEFAULT 'short' CHECK(report_type IN ('full','short','skipped')),
      final_status TEXT,
      answers TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(task_id, report_date),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
    );
    -- copiez randurile valide; user_id il iau de la task daca lipseste; elimin duplicatele (pastrez cel mai nou per (task, data))
    INSERT INTO task_reports_new (id, user_id, task_id, report_date, report_type, final_status, answers, created_at, updated_at)
    SELECT tr.id,
           COALESCE(tr.user_id, t.user_id),
           tr.task_id, tr.report_date,
           CASE WHEN tr.report_type IN ('full','short','skipped') THEN tr.report_type ELSE 'short' END,
           tr.final_status, tr.answers, tr.created_at, tr.updated_at
    FROM task_reports tr
    JOIN tasks t ON t.id = tr.task_id
    WHERE NOT EXISTS (
      SELECT 1 FROM task_reports tr2
      WHERE tr2.task_id = tr.task_id AND tr2.report_date = tr.report_date AND tr2.id > tr.id
    );
    DROP TABLE task_reports;
    ALTER TABLE task_reports_new RENAME TO task_reports;
    CREATE INDEX IF NOT EXISTS idx_task_reports_task_id ON task_reports(task_id);
    CREATE INDEX IF NOT EXISTS idx_task_reports_user_date ON task_reports(user_id, report_date);
  `);
};

// v2: adauga token_version la users ca sa putem invalida tokenuri la schimbarea parolei
const migrateV2 = (db) => {
    const userCols = db.prepare('PRAGMA table_info(users)').all().map(c => c.name);
    if (!userCols.includes('token_version')) {
        db.exec("ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0");
    }
};

// v3: adauga unique pe goal_reports si block_reports; sqlite necesita recreare tabel; curatam duplicatele inainte
const migrateV3 = (db) => {
    // goal_reports: recreeaza cu unique daca nu are constrangerea
    const grSql = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='goal_reports'").get();
    const grHasUnique = grSql && /UNIQUE\s*\(\s*goal_id\s*,\s*report_date\s*\)/i.test(grSql.sql);
    if (grSql && !grHasUnique) {
        db.exec(`
      DROP TABLE IF EXISTS goal_reports_new;
      CREATE TABLE goal_reports_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        goal_id INTEGER NOT NULL,
        report_date DATE NOT NULL,
        progress REAL,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(goal_id, report_date),
        FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
      );
      -- pastrez un singur rand per (goal_id, data): cel mai nou (id maxim)
      INSERT INTO goal_reports_new (id, goal_id, report_date, progress, notes, created_at)
      SELECT id, goal_id, report_date, progress, notes, created_at FROM goal_reports gr
      WHERE NOT EXISTS (
        SELECT 1 FROM goal_reports gr2
        WHERE gr2.goal_id = gr.goal_id AND gr2.report_date = gr.report_date AND gr2.id > gr.id
      );
      DROP TABLE goal_reports;
      ALTER TABLE goal_reports_new RENAME TO goal_reports;
      CREATE INDEX IF NOT EXISTS idx_goal_reports_goal_id ON goal_reports(goal_id);
    `);
    }

    // block_reports: recreeaza cu unique; pastreaza user_id si answers daca exista
    const brSql = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='block_reports'").get();
    const brHasUnique = brSql && /UNIQUE\s*\(\s*block_id\s*,\s*report_date\s*\)/i.test(brSql.sql);
    if (brSql && !brHasUnique) {
        const brCols = db.prepare('PRAGMA table_info(block_reports)').all().map(c => c.name);
        const userIdExpr = brCols.includes('user_id') ? 'user_id' : 'NULL';
        const answersExpr = brCols.includes('answers') ? 'answers' : 'NULL';
        db.exec(`
      DROP TABLE IF EXISTS block_reports_new;
      CREATE TABLE block_reports_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        block_id INTEGER NOT NULL,
        user_id INTEGER,
        report_date DATE NOT NULL,
        notes TEXT,
        answers TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(block_id, report_date),
        FOREIGN KEY (block_id) REFERENCES blocks(id) ON DELETE CASCADE
      );
      INSERT INTO block_reports_new (id, block_id, user_id, report_date, notes, answers, created_at)
      SELECT id, block_id, ${userIdExpr}, report_date, notes, ${answersExpr}, created_at FROM block_reports br
      WHERE NOT EXISTS (
        SELECT 1 FROM block_reports br2
        WHERE br2.block_id = br.block_id AND br2.report_date = br.report_date AND br2.id > br.id
      );
      DROP TABLE block_reports;
      ALTER TABLE block_reports_new RENAME TO block_reports;
      CREATE INDEX IF NOT EXISTS idx_block_reports_block_id ON block_reports(block_id);
      CREATE INDEX IF NOT EXISTS idx_block_reports_user_id ON block_reports(user_id);
    `);
    }
};

// versiunea curenta a schemei bazei
const LATEST_DB_VERSION = 3;

// ruleaza migrarile o singura data folosind user_version ca numar de versiune
const runMigrations = (db) => {
    const version = db.pragma('user_version', { simple: true });
    if (version >= LATEST_DB_VERSION) return; // baza e deja la zi

    // opresc cheile straine cat fac rebuild de tabele, ca un drop sa nu stearga randuri in lant
    db.pragma('foreign_keys = OFF');

    // v1: aduce baza la zi si curata task_reports, totul intr-o tranzactie
    if (version < 1) {
        const migrateV1 = db.transaction(() => {
            legacyChecks(db);
            rebuildTaskReports(db);
        });
        migrateV1();
        db.pragma('user_version = 1');
    }

    // v2: adauga token_version la users
    if (version < 2) {
        const migrateToV2 = db.transaction(() => {
            migrateV2(db);
        });
        migrateToV2();
        db.pragma('user_version = 2');
    }

    // v3: adauga unique pe goal_reports si block_reports
    if (version < 3) {
        const migrateToV3 = db.transaction(() => {
            migrateV3(db);
        });
        migrateToV3();
        db.pragma('user_version = 3');
    }

    // migrari viitoare: if (version < 4) { ...; db.pragma('user_version = 4'); }
};

const initializeDatabase = () => {
    const dbExists = fs.existsSync(DB_PATH);

    try {
        db = new Database(DB_PATH);

        if (!dbExists) {
            const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
            db.exec(schema);
            // baza noua porneste direct la versiunea curenta, fara sa mai ruleze migrarile vechi
            db.pragma(`user_version = ${LATEST_DB_VERSION}`);
        }

        db.pragma('journal_mode = WAL');
        runMigrations(db);
        // pornesc cheile straine explicit; better-sqlite3 nu le activeaza implicit
        db.pragma('foreign_keys = ON');
        // verific integritatea referintelor dupa migrari
        const fkProblems = db.pragma('foreign_key_check');
        if (fkProblems.length) console.warn('Atentie: probleme de integritate FK dupa migrari:', fkProblems);

        return db;
    } catch (error) {
        console.error('Eroare la initializarea bazei de date:', error.message);
        process.exit(1);
    }
};

const getDatabase = () => {
    if (!db) {
        initializeDatabase();
    }
    return db;
};

const closeDatabase = () => {
    if (db) {
        db.close();
    }
};

module.exports = {
    initializeDatabase,
    getDatabase,
    closeDatabase,
    runMigrations,    // exportat pentru teste
    LATEST_DB_VERSION // exportat pentru teste
};
