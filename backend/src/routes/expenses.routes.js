// MEMBER 2 owns this file. Mounted at /api/expenses (protected by authMiddleware in app.js).
const router = require('express').Router();
const ctrl = require('../controllers/expenses.controller');

router.get('/', ctrl.list);
router.get('/:id', ctrl.getOne);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);

module.exports = router;
