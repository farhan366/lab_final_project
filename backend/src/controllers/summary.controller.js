// MEMBER 3 owns this file: Monthly Summary & Budget Warnings.
// Suggested: GET /api/summary?month=YYYY-MM -> total, per-category totals,
// budget (req.user.monthly_budget), percent used, warning: null | 'over80' | 'over100'.
// Tip: use ROUND(SUM(amount), 2) in SQL to avoid floating point noise.

exports.monthly = (req, res) =>
  res.status(501).json({ error: 'Not implemented: GET /api/summary (Member 3)' });
