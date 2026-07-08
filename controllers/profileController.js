const bcrypt = require('bcrypt');
const db = require('../database/db');

function getProfilePage(req, res) {
  res.render('profile', {
    title: 'My Profile',
    currentUser: req.user,
    error: null,
    success: null,
  });
}

async function postUpdateProfile(req, res) {
  const { username } = req.body;
  const cleanUsername = String(username || '').trim();

  const render = (error, success) =>
    res.render('profile', { title: 'My Profile', currentUser: req.user, error, success });

  if (cleanUsername.length < 2 || cleanUsername.length > 30) {
    return render('Username must be between 2 and 30 characters.', null);
  }

  const existing = db
    .prepare('SELECT id FROM users WHERE username = ? AND id != ?')
    .get(cleanUsername, req.user.id);
  if (existing) {
    return render('That username is already taken.', null);
  }

  db.prepare('UPDATE users SET username = ? WHERE id = ?').run(cleanUsername, req.user.id);
  req.user.username = cleanUsername;
  render(null, 'Profile updated successfully.');
}

function postUpdateAvatar(req, res) {
  if (!req.file) {
    return res.status(400).json({ error: 'No image uploaded.' });
  }
  const avatarPath = `/uploads/avatars/${req.file.filename}`;
  db.prepare('UPDATE users SET avatar = ? WHERE id = ?').run(avatarPath, req.user.id);
  res.json({ ok: true, avatar: avatarPath });
}

function getSettingsPage(req, res) {
  res.render('settings', {
    title: 'Settings',
    currentUser: req.user,
    error: null,
    success: null,
  });
}

async function postChangePassword(req, res) {
  const { currentPassword, newPassword, confirmPassword } = req.body;

  const render = (error, success) =>
    res.render('settings', { title: 'Settings', currentUser: req.user, error, success });

  if (!currentPassword || !newPassword || !confirmPassword) {
    return render('Please fill in every field.', null);
  }

  const match = await bcrypt.compare(currentPassword, req.user.password_hash);
  if (!match) {
    return render('Current password is incorrect.', null);
  }
  if (newPassword.length < 8) {
    return render('New password must be at least 8 characters.', null);
  }
  if (newPassword !== confirmPassword) {
    return render('New passwords do not match.', null);
  }

  const hash = await bcrypt.hash(newPassword, 12);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, req.user.id);

  render(null, 'Password changed successfully.');
}

module.exports = {
  getProfilePage,
  postUpdateProfile,
  postUpdateAvatar,
  getSettingsPage,
  postChangePassword,
};
