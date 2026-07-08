const express = require('express');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', (req, res) => {
  if (!req.user) return res.redirect('/login');
  if (req.user.role === 'admin') return res.redirect('/dashboard');
  return res.redirect('/chat');
});

// "Dashboard" is the admin's landing page after login.
router.get('/dashboard', requireAuth, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.redirect('/chat');
  }
  res.redirect('/admin');
});

module.exports = router;
