const db = require('../db');

// Centralized auth middleware. Every protected route uses this and reads `req.user`.
// TODO (Member 1): Replace this stub with real JWT/Session verification in one place.
// Keep the contract: on success set req.user = { id, email, display_name, monthly_budget }.
function authMiddleware(req, res, next) {
  // STUB: trust the x-user-id header, default to user 1 (hard-coded current_user).
  const userId = Number.parseInt(req.header('x-user-id') || '1', 10);

  const user = Number.isInteger(userId)
    ? db
        .prepare('SELECT id, email, display_name, monthly_budget FROM users WHERE id = ?')
        .get(userId)
    : undefined;

  if (!user) {
    return res.status(401).json({ error: 'Unknown user (stub auth). Did you run the seed script?' });
  }

  req.user = user;
  next();
}

module.exports = authMiddleware;
