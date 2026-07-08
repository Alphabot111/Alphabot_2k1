const db = require('../database/db');

function getDashboard(req, res) {
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  const messageCount = db.prepare('SELECT COUNT(*) AS c FROM messages').get().c;
  const answerCount = db.prepare('SELECT COUNT(*) AS c FROM answers').get().c;
  const otherUser = db.prepare('SELECT * FROM users WHERE id != ?').get(req.user.id);

  const recentLogins = db
    .prepare(
      `SELECT lh.*, u.username FROM login_history lh
       JOIN users u ON u.id = lh.user_id
       ORDER BY lh.created_at DESC LIMIT 10`
    )
    .all();

  res.render('admin/dashboard', {
    title: 'Admin Dashboard',
    currentUser: req.user,
    userCount,
    messageCount,
    answerCount,
    otherUser,
    recentLogins,
  });
}

function getUsers(req, res) {
  const users = db.prepare('SELECT * FROM users ORDER BY created_at ASC').all();
  res.render('admin/users', { title: 'Users', currentUser: req.user, users });
}

function getAnswers(req, res) {
  const targetUser = db.prepare('SELECT * FROM users WHERE role = ?').get('user');
  let answers = [];
  if (targetUser) {
    answers = db
      .prepare('SELECT * FROM answers WHERE user_id = ? ORDER BY id ASC')
      .all(targetUser.id);
  }
  res.render('admin/answers', {
    title: 'Answers',
    currentUser: req.user,
    targetUser,
    answers,
  });
}

function deleteAnswer(req, res) {
  db.prepare('DELETE FROM answers WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
}

function getChatHistory(req, res) {
  const messages = db
    .prepare(
      `SELECT m.*, u.username AS sender_username FROM messages m
       JOIN users u ON u.id = m.sender_id
       ORDER BY m.created_at ASC`
    )
    .all();
  res.render('admin/chat', { title: 'Chat History', currentUser: req.user, messages });
}

function deleteMessage(req, res) {
  db.prepare('DELETE FROM messages WHERE id = ?').run(req.params.id);
  const io = req.app.get('io');
  if (io) {
    io.emit('message:deleted', { id: Number(req.params.id) });
  }
  res.json({ ok: true });
}

function getLoginHistory(req, res) {
  const logins = db
    .prepare(
      `SELECT lh.*, u.username FROM login_history lh
       JOIN users u ON u.id = lh.user_id
       ORDER BY lh.created_at DESC LIMIT 200`
    )
    .all();
  res.render('admin/logins', { title: 'Login History', currentUser: req.user, logins });
}

module.exports = {
  getDashboard,
  getUsers,
  getAnswers,
  deleteAnswer,
  getChatHistory,
  deleteMessage,
  getLoginHistory,
};
