-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  username TEXT UNIQUE,
  token_version INTEGER NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Goals table
CREATE TABLE IF NOT EXISTS goals (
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
  conclusion TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Blocks table
CREATE TABLE IF NOT EXISTS blocks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  decart TEXT,
  resources TEXT,
  status TEXT DEFAULT 'in_asteptare' CHECK(status IN ('in_asteptare','in_curs','executat','inghetat','replanificare','esuat')),
  deadline DATE,
  order_index INTEGER DEFAULT 0,
  conclusion TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
);

-- Tasks table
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
  importance TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE,
  FOREIGN KEY (block_id) REFERENCES blocks(id) ON DELETE SET NULL
);

-- Task Reports table
CREATE TABLE IF NOT EXISTS task_reports (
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

-- Block Reports table
CREATE TABLE IF NOT EXISTS block_reports (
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

-- Goal Reports table
CREATE TABLE IF NOT EXISTS goal_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_id INTEGER NOT NULL,
  report_date DATE NOT NULL,
  progress REAL,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(goal_id, report_date),
  FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
);

-- Emotion Sessions table
CREATE TABLE IF NOT EXISTS emotion_sessions (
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

-- Journal Spaces table
CREATE TABLE IF NOT EXISTS journal_spaces (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Journal Pages table
CREATE TABLE IF NOT EXISTS journal_pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  journal_space_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  content TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (journal_space_id) REFERENCES journal_spaces(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Password Reset Tokens table
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  token TEXT NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  used INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_goals_user_id ON goals(user_id);
CREATE INDEX IF NOT EXISTS idx_blocks_goal_id ON blocks(goal_id);
CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_goal_id ON tasks(goal_id);
CREATE INDEX IF NOT EXISTS idx_tasks_execution_date ON tasks(execution_date);
CREATE INDEX IF NOT EXISTS idx_task_reports_task_id ON task_reports(task_id);
CREATE INDEX IF NOT EXISTS idx_task_reports_user_date ON task_reports(user_id, report_date);
CREATE INDEX IF NOT EXISTS idx_block_reports_block_id ON block_reports(block_id);
CREATE INDEX IF NOT EXISTS idx_block_reports_user_id ON block_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_goal_reports_goal_id ON goal_reports(goal_id);
CREATE INDEX IF NOT EXISTS idx_emotion_sessions_user_id ON emotion_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_journal_spaces_user_id ON journal_spaces(user_id);
CREATE INDEX IF NOT EXISTS idx_journal_pages_space_id ON journal_pages(journal_space_id);