const router = require('express').Router();
const c = require('../controllers/authController');
const { wrap } = require('../middleware/errors');
const { authenticate, rateLimiter } = require('../middleware/auth');

const loginLimiter = rateLimiter({ windowMs: 15 * 60 * 1000, max: 10, message: 'Too many attempts. Please wait 15 minutes and try again.' });
const registerLimiter = rateLimiter({ windowMs: 60 * 60 * 1000, max: 20, message: 'Too many registrations from this device. Try again later.' });

router.post('/register', registerLimiter, wrap(c.register));
router.post('/login', loginLimiter, wrap(c.login));
router.post('/logout', wrap(c.logout));
router.get('/me', authenticate, c.me);
router.post('/change-password', authenticate, wrap(c.changePassword));

module.exports = router;
