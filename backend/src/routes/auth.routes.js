// MEMBER 1 owns this file. Mounted at /api/auth (public by default).
// signup/login must stay public; protect profile routes with authMiddleware.
const router = require('express').Router();
const authMiddleware = require('../middleware/auth');
const ctrl = require('../controllers/auth.controller');

router.post('/signup', ctrl.signup);
router.post('/login', ctrl.login);
router.get('/profile', authMiddleware, ctrl.getProfile);
router.put('/profile', authMiddleware, ctrl.updateProfile);

module.exports = router;
