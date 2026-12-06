// Shared, read-only. Needed by the expense form and the summary page.
const router = require('express').Router();
const db = require('../db');

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT id, name FROM categories ORDER BY id').all());
});

module.exports = router;
