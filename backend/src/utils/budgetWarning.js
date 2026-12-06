// MEMBER 3 owns this file: budget calculation + warning logic (F6).
// Member 2 can call checkBudgetWarning(userId, month) after inserting an expense.
const db = require('../db');

const round2 = (n) => Math.round(n * 100) / 100;

// 'YYYY-MM' for today (local time).
function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// Accepts only 'YYYY-MM' with a month from 01 to 12.
function isValidMonth(month) {
  return typeof month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
}

/**
 * Computes the user's spending vs. budget for one month and a warning level.
 * Returns: { month, monthly_budget, total_spent, budget_used_percentage,
 *            warning_status: 'OK' | 'Warning' | 'Exceeded', warning_message }
 */
function checkBudgetWarning(userId, month = currentMonth()) {
  const user = db.prepare('SELECT monthly_budget FROM users WHERE id = ?').get(userId);
  const monthly_budget = Number(user?.monthly_budget) || 0;

  // Dates are stored as 'YYYY-MM-DD', so the first 7 characters are the month.
  const { total } = db
    .prepare(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM expenses
       WHERE user_id = ? AND substr(date, 1, 7) = ?`
    )
    .get(userId, month);
  const total_spent = round2(total);

  // No budget set (<= 0) -> avoid division by zero, treat as 0% used.
  const rawPercentage = monthly_budget > 0 ? (total_spent / monthly_budget) * 100 : 0;
  const budget_used_percentage = round2(rawPercentage);

  let warning_status = 'OK';
  let warning_message = 'You are within your monthly budget.';
  if (rawPercentage > 100) {
    warning_status = 'Exceeded';
    warning_message = `You have exceeded your monthly budget (${budget_used_percentage}% used).`;
  } else if (rawPercentage > 80) {
    warning_status = 'Warning';
    warning_message = `You have used ${budget_used_percentage}% of your monthly budget.`;
  }

  return { month, monthly_budget, total_spent, budget_used_percentage, warning_status, warning_message };
}

module.exports = { checkBudgetWarning, currentMonth, isValidMonth };
