const db = require('../database/db');

function getOtherUser(currentUserId) {
  return db.prepare('SELECT * FROM users WHERE id != ?').get(currentUserId);
}

function getChatPage(req, res) {
  const otherUser = getOtherUser(req.user.id);

  if (!otherUser) {
    return res.render('chat', {
      title: 'Chat',
      currentUser: req.user,
      otherUser: null,
      messages: [],
    });
  }

  const messages = db
    .prepare(
      `SELECT m.*, u.username AS sender_username, u.avatar AS sender_avatar
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE (m.sender_id = ? AND m.receiver_id = ?)
          OR (m.sender_id = ? AND m.receiver_id = ?)
       ORDER BY m.created_at ASC
       LIMIT 500`
    )
    .all(req.user.id, otherUser.id, otherUser.id, req.user.id);

  // Mark messages sent to me as delivered + read since I'm viewing the chat now.
  db.prepare(
    `UPDATE messages SET delivered = 1, read_status = 1
     WHERE receiver_id = ? AND sender_id = ? AND read_status = 0`
  ).run(req.user.id, otherUser.id);

  res.render('chat', {
    title: 'Chat',
    currentUser: req.user,
    otherUser,
    messages,
  });
}

function searchMessages(req, res) {
  const q = (req.query.q || '').trim();
  if (!q) return res.json({ results: [] });

  const otherUser = getOtherUser(req.user.id);
  if (!otherUser) return res.json({ results: [] });

  const results = db
    .prepare(
      `SELECT m.* FROM messages m
       WHERE ((m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?))
         AND m.content LIKE ?
       ORDER BY m.created_at DESC
       LIMIT 100`
    )
    .all(req.user.id, otherUser.id, otherUser.id, req.user.id, `%${q}%`);

  res.json({ results });
}

function uploadChatImage(req, res) {
  if (!req.file) {
    return res.status(400).json({ error: 'No image uploaded.' });
  }
  const otherUser = getOtherUser(req.user.id);
  if (!otherUser) {
    return res.status(400).json({ error: 'No recipient exists yet.' });
  }

  const imagePath = `/uploads/chat/${req.file.filename}`;

  const info = db
    .prepare(
      `INSERT INTO messages (sender_id, receiver_id, content, image_path, delivered, read_status, created_at)
       VALUES (?, ?, NULL, ?, 0, 0, datetime('now'))`
    )
    .run(req.user.id, otherUser.id, imagePath);

  const message = db.prepare('SELECT * FROM messages WHERE id = ?').get(info.lastInsertRowid);

  res.json({ ok: true, message });
}

module.exports = { getOtherUser, getChatPage, searchMessages, uploadChatImage };
