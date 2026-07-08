const express = require('express');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const authController = require('../controllers/authController');
const { requireGuest } = require('../middleware/auth');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many login attempts. Please try again in a few minutes.',
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many registration attempts. Please try again later.',
});

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).render(req.path.includes('register') ? 'register' : 'login', {
      title: 'Error',
      error: errors.array()[0].msg,
      currentUser: null,
      closed: false,
    });
  }
  next();
}

router.get('/login', requireGuest, authController.getLoginPage);
router.post(
  '/login',
  requireGuest,
  loginLimiter,
  [
    body('username').trim().notEmpty().withMessage('Username is required.').escape(),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  handleValidation,
  authController.postLogin
);

router.get('/register', requireGuest, authController.getRegisterPage);
router.post(
  '/register',
  requireGuest,
  registerLimiter,
  [
    body('username')
      .trim()
      .isLength({ min: 2, max: 30 })
      .withMessage('Username must be 2-30 characters.')
      .escape(),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
    body('inviteCode').notEmpty().withMessage('Invitation code is required.'),
  ],
  handleValidation,
  authController.postRegister
);

router.post('/logout', authController.postLogout);

module.exports = router;
