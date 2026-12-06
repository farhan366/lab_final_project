// MEMBER 2 owns this file: Expenses CRUD & Ownership.
// Always scope queries by req.user.id. Return 404 (or 403) for another user's expense.

const notImplemented = (name) => (req, res) =>
  res.status(501).json({ error: `Not implemented: ${name} (Member 2)` });

exports.list = notImplemented('GET /api/expenses');
exports.create = notImplemented('POST /api/expenses');
exports.update = notImplemented('PUT /api/expenses/:id');
exports.remove = notImplemented('DELETE /api/expenses/:id');
