// MEMBER 1 owns this file: Auth & Profile.
// Suggested: signup, login (JWT), get/update profile + monthly_budget.

const notImplemented = (name) => (req, res) =>
  res.status(501).json({ error: `Not implemented: ${name} (Member 1)` });

exports.signup = notImplemented('POST /api/auth/signup');
exports.login = notImplemented('POST /api/auth/login');
exports.updateProfile = notImplemented('PUT /api/auth/profile');

// Works with the stub already, so the Profile page can show something.
exports.getProfile = (req, res) => res.json(req.user);
