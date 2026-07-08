const express = require('express');
const adminController = require('../controllers/adminController');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/admin', requireAdmin, adminController.getDashboard);
router.get('/admin/users', requireAdmin, adminController.getUsers);
router.get('/admin/answers', requireAdmin, adminController.getAnswers);
router.post('/admin/answers/:id/delete', requireAdmin, adminController.deleteAnswer);
router.get('/admin/chat', requireAdmin, adminController.getChatHistory);
router.post('/admin/messages/:id/delete', requireAdmin, adminController.deleteMessage);
router.get('/admin/logins', requireAdmin, adminController.getLoginHistory);

module.exports = router;
