-- Complete schema for the whole project. Safe to run repeatedly (IF NOT EXISTS).
-- NOTE: SQLite has no true DECIMAL type. NUMERIC columns + CHECK constraints
-- enforce "> 0" and "max 2 decimals". Dates are stored as 'YYYY-MM-DD' text.

CREATE TABLE IF NOT EXISTS users (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  email          TEXT    NOT NULL UNIQUE,
  password_hash  TEXT    NOT NULL,
  display_name   TEXT    NOT NULL,
  monthly_budget NUMERIC NOT NULL DEFAULT 0
                 CHECK (monthly_budget >= 0 AND monthly_budget = ROUND(monthly_budget, 2)),
  created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS categories (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS expenses (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  amount      NUMERIC NOT NULL CHECK (amount > 0 AND amount = ROUND(amount, 2)),
  date        DATE    NOT NULL,
  note        TEXT,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_expenses_user_date ON expenses (user_id, date);

CREATE TABLE IF NOT EXISTS recurring_expenses (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id   INTEGER NOT NULL REFERENCES categories(id),
  amount        NUMERIC NOT NULL CHECK (amount > 0 AND amount = ROUND(amount, 2)),
  frequency     TEXT    NOT NULL CHECK (frequency IN ('weekly', 'monthly')),
  next_due_date DATE    NOT NULL
);
