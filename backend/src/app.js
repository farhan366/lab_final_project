const express = require('express');
const cors = require('cors');
const db = require('./db');
const authMiddleware = require('./middleware/auth');

const app = express();
app.use(cors());
app.use(express.json());

// Public: verifies the server and DB connection (works even before seeding).
app.get('/api/health', (req, res) => {
  const count = (table) => db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
  res.json({
    status: 'ok',
    db: 'connected',
    counts: {
      users: count('users'),
      categories: count('categories'),
      expenses: count('expenses'),
      recurring_expenses: count('recurring_expenses'),
    },
  });
});

// Protected by the (stub) auth middleware: returns the current user.
app.get('/api/me', authMiddleware, (req, res) => res.json(req.user));

// One line per member, so mounting never causes merge conflicts.
app.use('/api/auth', require('./routes/auth.routes')); // Member 1
app.use('/api/expenses', authMiddleware, require('./routes/expenses.routes')); // Member 2
app.use('/api/summary', authMiddleware, require('./routes/summary.routes')); // Member 3
app.use('/api/categories', authMiddleware, require('./routes/categories.routes')); // shared

app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
