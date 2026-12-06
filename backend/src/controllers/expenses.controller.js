// MEMBER 2 owns this file: Expenses CRUD & Ownership (F3 + F4).
const db = require('../db');

const pad = (n) => String(n).padStart(2, '0');

// Today's date as 'YYYY-MM-DD' (local time). ISO date strings compare correctly as plain strings.
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// True only for real calendar dates in YYYY-MM-DD form (rejects 2026-02-31, 2026-13-01, "abc").
function isRealDate(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

// ---------- validation (used by both POST and PUT) ----------
// Returns { error } for the first problem found, or { data } with clean values.
function validateExpense(body = {}) {
  const { amount: rawAmount, category_id: rawCategory, date, note: rawNote } = body;

  // amount: a number (or numeric string) > 0 with at most 2 decimals (the DB enforces this too).
  const isNumeric = typeof rawAmount === 'number' || (typeof rawAmount === 'string' && rawAmount.trim() !== '');
  const amount = isNumeric ? Number(rawAmount) : NaN;
  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: 'Amount must be a number greater than 0.' };
  }
  if (Math.round(amount * 100) / 100 !== amount) {
    return { error: 'Amount can have at most 2 decimal places.' };
  }

  // category_id: must be an existing category.
  const category_id = Number(rawCategory);
  const category = Number.isInteger(category_id)
    ? db.prepare('SELECT id FROM categories WHERE id = ?').get(category_id)
    : undefined;
  if (!category) {
    return { error: 'Category does not exist.' };
  }

  // date: required, real YYYY-MM-DD, not in the future.
  if (!date) return { error: 'Date is required (YYYY-MM-DD).' };
  if (!isRealDate(date)) return { error: 'Date must be a valid date in YYYY-MM-DD format.' };
  if (date > today()) return { error: 'Date cannot be in the future.' };

  // note: optional text.
  if (rawNote != null && typeof rawNote !== 'string') return { error: 'Note must be text.' };
  const note = rawNote && rawNote.trim() ? rawNote.trim() : null;

  return { data: { amount, category_id, date, note } };
}

// ---------- queries ----------
const SELECT_WITH_CATEGORY = `
  SELECT e.id, e.user_id, e.category_id, c.name AS category_name,
         e.amount, e.date, e.note, e.created_at
  FROM expenses e
  JOIN categories c ON c.id = e.category_id`;

const findWithCategory = (id) => db.prepare(`${SELECT_WITH_CATEGORY} WHERE e.id = ?`).get(id);

// ---------- ownership check (F4) ----------
// Looks the expense up by id ONLY, so we can tell "missing" (404) from "someone else's" (403).
// Sends the error response itself and returns null when access is not allowed.
function getOwnedExpense(req, res) {
  const id = Number(req.params.id);
  const expense = Number.isInteger(id) ? db.prepare('SELECT id, user_id FROM expenses WHERE id = ?').get(id) : undefined;

  if (!expense) {
    res.status(404).json({ error: 'Expense not found.' });
    return null;
  }
  if (expense.user_id !== req.user.id) {
    res.status(403).json({ error: 'Forbidden: this expense belongs to another user.' });
    return null;
  }
  return expense;
}

// ---------- handlers ----------

// GET /api/expenses : only the logged-in user's expenses, newest first
exports.list = (req, res) => {
  const rows = db
    .prepare(`${SELECT_WITH_CATEGORY} WHERE e.user_id = ? ORDER BY e.date DESC, e.id DESC`)
    .all(req.user.id);
  res.json(rows);
};

// GET /api/expenses/:id
exports.getOne = (req, res) => {
  const owned = getOwnedExpense(req, res);
  if (!owned) return;
  res.json(findWithCategory(owned.id));
};

// POST /api/expenses
exports.create = (req, res) => {
  const { error, data } = validateExpense(req.body);
  if (error) return res.status(400).json({ error });

  const result = db
    .prepare('INSERT INTO expenses (user_id, category_id, amount, date, note) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, data.category_id, data.amount, data.date, data.note);

  const expense = findWithCategory(result.lastInsertRowid);

  // TODO (Integration with Member 3): Call checkBudgetWarning(req.user.id, date.slice(0, 7)) and include it in the response
  res.status(201).json({ expense });
};

// PUT /api/expenses/:id
exports.update = (req, res) => {
  const owned = getOwnedExpense(req, res);
  if (!owned) return;

  const { error, data } = validateExpense(req.body);
  if (error) return res.status(400).json({ error });

  // user_id in the WHERE clause is a second safety net on top of the ownership check.
  db.prepare('UPDATE expenses SET category_id = ?, amount = ?, date = ?, note = ? WHERE id = ? AND user_id = ?').run(
    data.category_id,
    data.amount,
    data.date,
    data.note,
    owned.id,
    req.user.id
  );

  res.json(findWithCategory(owned.id));
};

// DELETE /api/expenses/:id
exports.remove = (req, res) => {
  const owned = getOwnedExpense(req, res);
  if (!owned) return;

  db.prepare('DELETE FROM expenses WHERE id = ? AND user_id = ?').run(owned.id, req.user.id);
  res.json({ message: 'Expense deleted.' });
};

