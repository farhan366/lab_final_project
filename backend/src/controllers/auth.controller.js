// MEMBER 1 owns this file: Auth & Profile (F1 signup/login, F2 profile + monthly budget).
const bcrypt = require('bcryptjs');
const db = require('../db');
const { signToken } = require('../middleware/auth');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PUBLIC_COLS = 'id, email, display_name, monthly_budget';

const clean = (v) => (typeof v === 'string' ? v.trim() : '');

// Returns { value } or { error } for a monthly budget: positive number, max 2 decimals.
function parseBudget(raw) {
  const str = typeof raw === 'number' ? String(raw) : clean(raw);
  if (!/^\d+(\.\d{1,2})?$/.test(str)) {
    return { error: 'Monthly budget must be a positive number with at most 2 decimals' };
  }
  const value = Number(str);
  if (!(value > 0)) return { error: 'Monthly budget must be greater than 0' };
  return { value };
}

// POST /api/auth/signup  { email, password, display_name }
exports.signup = (req, res) => {
  const { password } = req.body || {};
  const email = clean(req.body?.email).toLowerCase();
  const displayName = clean(req.body?.display_name);

  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'A valid email is required' });
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  if (!displayName || displayName.length > 100) {
    return res.status(400).json({ error: 'Display name is required (max 100 characters)' });
  }

  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
    return res.status(409).json({ error: 'Email is already registered' });
  }

  const hash = bcrypt.hashSync(password, 10);
  const info = db
    .prepare('INSERT INTO users (email, password_hash, display_name) VALUES (?, ?, ?)')
    .run(email, hash, displayName);

  const user = db.prepare(`SELECT ${PUBLIC_COLS} FROM users WHERE id = ?`).get(info.lastInsertRowid);
  res.status(201).json({ token: signToken(user.id), user });
};

// POST /api/auth/login  { email, password }
exports.login = (req, res) => {
  const email = clean(req.body?.email).toLowerCase();
  const password = req.body?.password;

  if (!email || typeof password !== 'string' || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  // Same message for unknown email and wrong password (no user enumeration).
  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const user = db.prepare(`SELECT ${PUBLIC_COLS} FROM users WHERE id = ?`).get(row.id);
  res.json({ token: signToken(user.id), user });
};

// GET /api/auth/profile
exports.getProfile = (req, res) => res.json(req.user);

// PUT /api/auth/profile  { display_name?, monthly_budget? }
exports.updateProfile = (req, res) => {
  const body = req.body || {};
  const hasName = body.display_name !== undefined;
  const hasBudget = body.monthly_budget !== undefined;

  if (!hasName && !hasBudget) {
    return res.status(400).json({ error: 'Provide display_name and/or monthly_budget' });
  }

  let displayName = req.user.display_name;
  let budget = req.user.monthly_budget;

  if (hasName) {
    displayName = clean(body.display_name);
    if (!displayName || displayName.length > 100) {
      return res.status(400).json({ error: 'Display name is required (max 100 characters)' });
    }
  }
  if (hasBudget) {
    const parsed = parseBudget(body.monthly_budget);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    budget = parsed.value;
  }

  db.prepare('UPDATE users SET display_name = ?, monthly_budget = ? WHERE id = ?').run(
    displayName,
    budget,
    req.user.id
  );
  res.json(db.prepare(`SELECT ${PUBLIC_COLS} FROM users WHERE id = ?`).get(req.user.id));
};
