// MEMBER 3 owns this file. Mounted at /api/summary (protected by authMiddleware in app.js).
const router = require('express').Router();
const ctrl = require('../controllers/summary.controller');

router.get('/', ctrl.monthly);

module.exports = router;
