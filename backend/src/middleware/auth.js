const jwt = require('jsonwebtoken');
const db = require('../db');

// Centralized auth middleware (Member 1). Every protected route uses this and reads `req.user`.
// Contract: on success sets req.user = { id, email, display_name, monthly_budget }.
// Token: "Authorization: Bearer <JWT>", signed with JWT_SECRET, expires after 30 minutes.
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me';
const JWT_EXPIRES_IN = '30m';

function signToken(userId) {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function authMiddleware(req, res, next) {
  const header = req.header('authorization') || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Authentication required', code: 'NO_TOKEN' });
  }

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch (err) {
    const expired = err.name === 'TokenExpiredError';
    return res.status(401).json({
      error: expired ? 'Session expired, please log in again' : 'Invalid token',
      code: expired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN',
    });
  }

  const user = db
    .prepare('SELECT id, email, display_name, monthly_budget FROM users WHERE id = ?')
    .get(payload.sub);

  if (!user) {
    return res.status(401).json({ error: 'User no longer exists', code: 'INVALID_TOKEN' });
  }

  req.user = user;
  next();
}

module.exports = authMiddleware;
module.exports.signToken = signToken;
