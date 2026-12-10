-- ICONIC: Cloudflare D1 (SQLite) schema
-- Apply:  npx wrangler d1 execute iconic-db --remote --file=db/schema.sql
--         npx wrangler d1 execute iconic-db --remote --file=db/seed.sql
PRAGMA foreign_keys = ON;

-- ============ CONTENT (read-only, seeded) ============
CREATE TABLE IF NOT EXISTS elements (
  number            INTEGER PRIMARY KEY,          -- atomic number = protons
  symbol            TEXT NOT NULL UNIQUE,
  name              TEXT NOT NULL,
  atomic_mass       REAL NOT NULL,
  ar_rounded        REAL NOT NULL,                -- O-Level data-sheet style (Cl = 35.5)
  mass_is_estimate  INTEGER NOT NULL DEFAULT 0,   -- 1 = mass of most stable isotope
  category          TEXT NOT NULL,                -- Alkali metal, Halogen, Noble gas...
  metal_type        TEXT NOT NULL CHECK (metal_type IN ('metal','non-metal','metalloid')),
  grp               INTEGER,                      -- group 1-18 (NULL for f-block)
  period            INTEGER NOT NULL,
  block             TEXT NOT NULL,
  electron_config   TEXT NOT NULL,                -- spdf, e.g. 1s2 2s2 2p6 3s1
  shell_config      TEXT NOT NULL,                -- O-Level style, e.g. 2,8,1
  valence_electrons INTEGER,
  melting_c         REAL,
  boiling_c         REAL,
  temp_note         TEXT,
  state_rtp         TEXT NOT NULL,                -- solid / liquid / gas / unknown at 25 degC
  density_g_cm3     REAL,
  discovery_year    INTEGER,
  radioactive       INTEGER NOT NULL DEFAULT 0,
  synthetic         INTEGER NOT NULL DEFAULT 0,
  emoji             TEXT,
  uses_json         TEXT NOT NULL,                -- JSON array of real-life uses
  fun_fact          TEXT,
  olevel_focus      INTEGER NOT NULL DEFAULT 0,   -- key elements for the O-Level syllabus
  colour            TEXT NOT NULL,                -- category tile colour
  grid_x            INTEGER NOT NULL,             -- position in the table layout
  grid_y            INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS rewards (
  id            TEXT PRIMARY KEY,                 -- e.g. 'banana'
  level         INTEGER NOT NULL UNIQUE,          -- milestone level that unlocks it
  word          TEXT NOT NULL,                    -- BANANA
  display       TEXT NOT NULL,                    -- BaNaNa
  language      TEXT NOT NULL,
  meaning       TEXT NOT NULL,
  caption       TEXT NOT NULL,
  gradient_json TEXT NOT NULL,
  tiles_json    TEXT NOT NULL                     -- [{symbol, number, name, colour}]
);

CREATE TABLE IF NOT EXISTS levels (
  level      INTEGER PRIMARY KEY,                 -- 1..50
  world      INTEGER NOT NULL,                    -- 1..10
  world_name TEXT NOT NULL,
  world_desc TEXT NOT NULL,
  title      TEXT NOT NULL,
  is_boss    INTEGER NOT NULL DEFAULT 0,
  reward_id  TEXT REFERENCES rewards(id),
  pass_mark  INTEGER NOT NULL DEFAULT 3
);

CREATE TABLE IF NOT EXISTS questions (
  id             INTEGER PRIMARY KEY,
  level          INTEGER NOT NULL REFERENCES levels(level),
  position       INTEGER NOT NULL CHECK (position BETWEEN 1 AND 5),
  prompt         TEXT NOT NULL,
  options_json   TEXT NOT NULL,                   -- JSON array of 4 options
  answer_index   INTEGER NOT NULL CHECK (answer_index BETWEEN 0 AND 3),  -- never sent to the client before grading
  explanation    TEXT NOT NULL,
  topic          TEXT NOT NULL,
  element_number INTEGER REFERENCES elements(number),
  difficulty     INTEGER NOT NULL DEFAULT 1,
  UNIQUE (level, position)
);

-- ============ USERS & ACCESS APPROVAL ============
CREATE TABLE IF NOT EXISTS users (
  id              TEXT PRIMARY KEY,               -- uuid
  email           TEXT NOT NULL UNIQUE COLLATE NOCASE,
  display_name    TEXT NOT NULL,                  -- nickname shown in app, not real name
  password_hash   TEXT NOT NULL,                  -- PBKDF2-SHA256 via WebCrypto, 'pbkdf2$iter$salt$hash'
  role            TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student','admin')),
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','suspended')),
  study_level     TEXT CHECK (study_level IN ('Sec 3','Sec 4','Other')),
  avatar_element  INTEGER REFERENCES elements(number),   -- "your element" avatar
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  approved_at     TEXT,
  approved_by     TEXT REFERENCES users(id),
  last_login_at   TEXT
);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);

CREATE TABLE IF NOT EXISTS access_requests (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note              TEXT,                         -- e.g. "Sec 4 at XYZ, friend of ..."
  requested_at      TEXT NOT NULL DEFAULT (datetime('now')),
  admin_notified_at TEXT,                         -- set once the email to rid.learn@gmail.com is sent
  approve_token_hash TEXT,                        -- one-click approve/reject link in the admin email (hashed)
  token_expires_at  TEXT,
  decision          TEXT CHECK (decision IN ('approved','rejected')),
  decided_at        TEXT,
  decided_by        TEXT REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS idx_req_open ON access_requests(decision, requested_at);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT PRIMARY KEY,                   -- SHA-256 of the cookie token; raw token never stored
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS login_attempts (      -- simple brute-force throttling
  email      TEXT NOT NULL COLLATE NOCASE,
  ip_hash    TEXT,
  ok         INTEGER NOT NULL,
  at         TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_login_email_at ON login_attempts(email, at);

CREATE TABLE IF NOT EXISTS admin_audit (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id   TEXT REFERENCES users(id),
  action     TEXT NOT NULL,                       -- approve / reject / suspend / reset_progress
  target_id  TEXT REFERENCES users(id),
  detail     TEXT,
  at         TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============ GAME PROGRESS ============
CREATE TABLE IF NOT EXISTS user_stats (
  user_id          TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  xp               INTEGER NOT NULL DEFAULT 0,
  highest_level    INTEGER NOT NULL DEFAULT 0,    -- highest level passed
  streak_days      INTEGER NOT NULL DEFAULT 0,
  best_streak      INTEGER NOT NULL DEFAULT 0,
  last_active_date TEXT,                          -- YYYY-MM-DD, Asia/Singapore
  total_correct    INTEGER NOT NULL DEFAULT 0,
  total_answered   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS level_progress (
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  level        INTEGER NOT NULL REFERENCES levels(level),
  best_score   INTEGER NOT NULL DEFAULT 0,        -- 0..5
  stars        INTEGER NOT NULL DEFAULT 0,        -- 0..3
  attempts     INTEGER NOT NULL DEFAULT 0,
  first_passed_at TEXT,
  PRIMARY KEY (user_id, level)
);

CREATE TABLE IF NOT EXISTS attempts (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  level        INTEGER NOT NULL REFERENCES levels(level),
  score        INTEGER NOT NULL,
  answers_json TEXT NOT NULL,                     -- [{question_id, chosen, correct}]
  duration_ms  INTEGER,
  xp_earned    INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_attempts_user ON attempts(user_id, created_at);

CREATE TABLE IF NOT EXISTS user_rewards (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reward_id   TEXT NOT NULL REFERENCES rewards(id),
  unlocked_at TEXT NOT NULL DEFAULT (datetime('now')),
  shared      INTEGER NOT NULL DEFAULT 0,         -- tapped "share card"
  PRIMARY KEY (user_id, reward_id)
);

-- "ElementDex": every element card the student has tapped open (collect all 118)
CREATE TABLE IF NOT EXISTS element_discoveries (
  user_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  element_number INTEGER NOT NULL REFERENCES elements(number),
  first_seen_at  TEXT NOT NULL DEFAULT (datetime('now')),
  favourite      INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, element_number)
);

-- Questions a student got wrong, for a "Fix my mistakes" review mode
CREATE TABLE IF NOT EXISTS mistakes (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id),
  wrong_count INTEGER NOT NULL DEFAULT 1,
  last_wrong_at TEXT NOT NULL DEFAULT (datetime('now')),
  cleared     INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, question_id)
);

-- Admin bootstrap (run once, after setting a real hash via the Worker's /admin/bootstrap route):
-- INSERT INTO users (id,email,display_name,password_hash,role,status,approved_at)
--   VALUES ('admin-rid','rid.learn@gmail.com','Rid (Admin)','<hash>','admin','approved',datetime('now'));
