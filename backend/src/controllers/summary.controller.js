// MEMBER 3 owns this file: Monthly Summary & Budget Warnings (F5 + F6).
const db = require('../db');
const { checkBudgetWarning, currentMonth, isValidMonth } = require('../utils/budgetWarning');

// GET /api/summary?month=YYYY-MM   (month defaults to the current month)
exports.monthly = (req, res) => {
  const month = req.query.month || currentMonth();
  if (!isValidMonth(month)) {
    return res.status(400).json({ error: 'Invalid month. Use YYYY-MM, e.g. 2026-12.' });
  }

  // Budget, total and warning all come from one helper (single source of truth).
  const budget = checkBudgetWarning(req.user.id, month);

  // Per-category totals, strictly for the logged-in user.
  const by_category = db
    .prepare(
      `SELECT c.id AS category_id, c.name AS category_name, ROUND(SUM(e.amount), 2) AS total
       FROM expenses e
       JOIN categories c ON c.id = e.category_id
       WHERE e.user_id = ? AND substr(e.date, 1, 7) = ?
       GROUP BY c.id, c.name
       ORDER BY total DESC`
    )
    .all(req.user.id, month);

  res.json({ ...budget, by_category });
};
