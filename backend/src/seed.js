// Idempotent seed: safe to run any number of times (fixed IDs + upserts).
// Run: npm run seed   (from /backend)   |   all seeded users have password "password123"
const bcrypt = require('bcryptjs');
const db = require('./db');

// ---------- date helpers (relative to today, so the data is always "this month" / "last month") ----------
const pad = (n) => String(n).padStart(2, '0');
const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

const today = new Date();
const prevMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
// Current-month dates never land in the future; previous-month days must be <= 28.
const cur = (day) => fmt(new Date(today.getFullYear(), today.getMonth(), Math.min(day, today.getDate())));
const prev = (day) => fmt(new Date(prevMonth.getFullYear(), prevMonth.getMonth(), day));

// ---------- data ----------
const hash = bcrypt.hashSync('password123', 10);

const users = [
  [1, 'alice@example.com', 'Alice Rahman', 1000],
  [2, 'bob@example.com', 'Bob Chowdhury', 1500],
  [3, 'carol@example.com', 'Carol Ahmed', 2000],
];

const FOOD = 1, TRANSPORT = 2, RENT = 3, UTILITIES = 4, ENTERTAINMENT = 5;
const categories = [
  [FOOD, 'Food'],
  [TRANSPORT, 'Transport'],
  [RENT, 'Rent'],
  [UTILITIES, 'Utilities'],
  [ENTERTAINMENT, 'Entertainment'],
];

// [id, user_id, category_id, amount, date, note]
const expenses = [
  // --- current month ---
  // Alice: 1100.50 / 1000  -> 110%  (over 100% warning)
  [1, 1, RENT, 800.0, cur(1), 'Monthly rent'],
  [2, 1, FOOD, 145.5, cur(2), 'Groceries'],
  [3, 1, TRANSPORT, 60.0, cur(3), 'Metro card top-up'],
  [4, 1, UTILITIES, 95.0, cur(4), 'Electricity bill'],
  // Bob: 1260.75 / 1500 -> ~84%  (over 80% warning)
  [5, 2, RENT, 1000.0, cur(1), 'Monthly rent'],
  [6, 2, FOOD, 165.75, cur(3), 'Groceries and dining out'],
  [7, 2, UTILITIES, 95.0, cur(4), 'Internet and water'],
  // Carol: 225.50 / 2000 -> ~11%  (no warning)
  [8, 3, FOOD, 120.0, cur(2), 'Weekly groceries'],
  [9, 3, TRANSPORT, 45.5, cur(3), 'Fuel'],
  [10, 3, ENTERTAINMENT, 60.0, cur(5), 'Concert tickets'],
  // --- previous month ---
  [11, 1, RENT, 800.0, prev(1), 'Monthly rent'],
  [12, 1, FOOD, 130.0, prev(15), 'Groceries'],
  [13, 2, RENT, 1000.0, prev(1), 'Monthly rent'],
  [14, 2, ENTERTAINMENT, 85.0, prev(20), 'Cinema and games'],
  [15, 3, FOOD, 210.0, prev(12), 'Groceries and takeout'],
];

// [id, user_id, category_id, amount, frequency, next_due_date]
const recurring = [
  [1, 1, RENT, 800.0, 'monthly', fmt(new Date(today.getFullYear(), today.getMonth() + 1, 1))],
  [2, 2, ENTERTAINMENT, 15.99, 'monthly', fmt(addDays(today, 10))],
  [3, 3, TRANSPORT, 25.0, 'weekly', fmt(addDays(today, 3))],
];

// ---------- insert (upsert by fixed id => idempotent) ----------
const upsertUser = db.prepare(`
  INSERT INTO users (id, email, password_hash, display_name, monthly_budget)
  VALUES (@id, @email, @hash, @name, @budget)
  ON CONFLICT(id) DO UPDATE SET email = excluded.email, password_hash = excluded.password_hash,
    display_name = excluded.display_name, monthly_budget = excluded.monthly_budget`);

const upsertCategory = db.prepare(`
  INSERT INTO categories (id, name) VALUES (?, ?)
  ON CONFLICT(id) DO UPDATE SET name = excluded.name`);

const upsertExpense = db.prepare(`
  INSERT INTO expenses (id, user_id, category_id, amount, date, note) VALUES (?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET user_id = excluded.user_id, category_id = excluded.category_id,
    amount = excluded.amount, date = excluded.date, note = excluded.note`);

const upsertRecurring = db.prepare(`
  INSERT INTO recurring_expenses (id, user_id, category_id, amount, frequency, next_due_date)
  VALUES (?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET user_id = excluded.user_id, category_id = excluded.category_id,
    amount = excluded.amount, frequency = excluded.frequency, next_due_date = excluded.next_due_date`);

db.transaction(() => {
  for (const [id, email, name, budget] of users) upsertUser.run({ id, email, hash, name, budget });
  for (const c of categories) upsertCategory.run(...c);
  for (const e of expenses) upsertExpense.run(...e);
  for (const r of recurring) upsertRecurring.run(...r);
})();

// ---------- report ----------
const month = fmt(today).slice(0, 7);
console.log(`Seeded ${users.length} users, ${categories.length} categories, ${expenses.length} expenses, ${recurring.length} recurring.`);
console.log(`Current month (${month}) budget usage:`);
const rows = db
  .prepare(
    `SELECT u.id, u.display_name, u.monthly_budget AS budget,
            ROUND(COALESCE(SUM(e.amount), 0), 2) AS spent
     FROM users u
     LEFT JOIN expenses e ON e.user_id = u.id AND substr(e.date, 1, 7) = ?
     WHERE u.id IN (1, 2, 3) GROUP BY u.id ORDER BY u.id`
  )
  .all(month);
for (const r of rows) {
  const pct = ((r.spent / r.budget) * 100).toFixed(1);
  console.log(`  user ${r.id} ${r.display_name}: ${r.spent} / ${r.budget} (${pct}%)`);
}
console.log('Login password for all seeded users: password123');
