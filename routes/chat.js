const express = require('express');
const chatController = require('../controllers/chatController');
const { requireAuth, requireQuestionsComplete } = require('../middleware/auth');
const { uploadChatImage, singleUploadJson } = require('../middleware/upload');

const router = express.Router();

router.get('/chat', requireAuth, requireQuestionsComplete, chatController.getChatPage);
router.get('/chat/search', requireAuth, chatController.searchMessages);
router.post(
  '/chat/upload',
  requireAuth,
  requireQuestionsComplete,
  singleUploadJson(uploadChatImage, 'image'),
  chatController.uploadChatImage
);

module.exports = router;
