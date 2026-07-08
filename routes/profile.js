const express = require('express');
const profileController = require('../controllers/profileController');
const { requireAuth } = require('../middleware/auth');
const { uploadAvatar, singleUploadJson } = require('../middleware/upload');

const router = express.Router();

router.get('/profile', requireAuth, profileController.getProfilePage);
router.post('/profile/update', requireAuth, profileController.postUpdateProfile);
router.post(
  '/profile/avatar',
  requireAuth,
  singleUploadJson(uploadAvatar, 'avatar'),
  profileController.postUpdateAvatar
);

router.get('/settings', requireAuth, profileController.getSettingsPage);
router.post('/settings/password', requireAuth, profileController.postChangePassword);

module.exports = router;
