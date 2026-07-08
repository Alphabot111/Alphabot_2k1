const db = require('../database/db');

// Tracks which user IDs currently have at least one open socket connection.
const onlineUsers = new Map(); // userId -> Set(socketId)

function markOnline(userId, socketId) {
  if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
  onlineUsers.get(userId).add(socketId);
}

function markOffline(userId, socketId) {
  if (!onlineUsers.has(userId)) return;
  onlineUsers.get(userId).delete(socketId);
  if (onlineUsers.get(userId).size === 0) onlineUsers.delete(userId);
}

function isOnline(userId) {
  return onlineUsers.has(userId);
}

function initSocket(io, sessionMiddleware) {
  // Share Express session with Socket.IO so we know who's connecting.
  io.engine.use(sessionMiddleware);

  io.use((socket, next) => {
    const session = socket.request.session;
    if (!session || !session.userId) {
      return next(new Error('unauthorized'));
    }
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(session.userId);
    if (!user) {
      return next(new Error('unauthorized'));
    }
    socket.user = user;
    next();
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    markOnline(user.id, socket.id);

    const otherUser = db.prepare('SELECT * FROM users WHERE id != ?').get(user.id);

    // Let the room know this user just came online.
    io.emit('presence:update', { userId: user.id, online: true });

    // Tell the newly connected client whether the other person is online.
    if (otherUser) {
      socket.emit('presence:update', { userId: otherUser.id, online: isOnline(otherUser.id) });

      // Deliver any messages that were sent while this user was offline.
      const undelivered = db
        .prepare(
          `SELECT id FROM messages WHERE receiver_id = ? AND sender_id = ? AND delivered = 0`
        )
        .all(user.id, otherUser.id);

      if (undelivered.length > 0) {
        const markDelivered = db.prepare('UPDATE messages SET delivered = 1 WHERE id = ?');
        undelivered.forEach((m) => markDelivered.run(m.id));
        io.emit('message:delivered', { ids: undelivered.map((m) => m.id) });
      }
    }

    socket.on('message:send', (payload, ack) => {
      try {
        if (!otherUser) {
          if (ack) ack({ ok: false, error: 'No recipient exists yet.' });
          return;
        }
        const content = String(payload && payload.content ? payload.content : '').slice(0, 4000);
        if (!content.trim()) {
          if (ack) ack({ ok: false, error: 'Message cannot be empty.' });
          return;
        }

        const receiverOnline = isOnline(otherUser.id);

        const info = db
          .prepare(
            `INSERT INTO messages (sender_id, receiver_id, content, image_path, delivered, read_status, created_at)
             VALUES (?, ?, ?, NULL, ?, 0, datetime('now'))`
          )
          .run(user.id, otherUser.id, content, receiverOnline ? 1 : 0);

        const message = db.prepare('SELECT * FROM messages WHERE id = ?').get(info.lastInsertRowid);

        io.emit('message:new', {
          ...message,
          sender_username: user.username,
          sender_avatar: user.avatar,
        });

        if (ack) ack({ ok: true, message });
      } catch (err) {
        if (ack) ack({ ok: false, error: 'Failed to send message.' });
      }
    });

    socket.on('message:image', (payload) => {
      // Broadcasts an already-uploaded image message (uploaded via REST endpoint).
      if (!payload || !payload.message) return;
      io.emit('message:new', {
        ...payload.message,
        sender_username: user.username,
        sender_avatar: user.avatar,
      });
    });

    socket.on('typing:start', () => {
      if (otherUser) socket.broadcast.emit('typing:start', { userId: user.id });
    });

    socket.on('typing:stop', () => {
      if (otherUser) socket.broadcast.emit('typing:stop', { userId: user.id });
    });

    socket.on('message:read', () => {
      if (!otherUser) return;
      db.prepare(
        `UPDATE messages SET read_status = 1, delivered = 1
         WHERE sender_id = ? AND receiver_id = ? AND read_status = 0`
      ).run(otherUser.id, user.id);
      io.emit('message:read', { readerId: user.id });
    });

    socket.on('disconnect', () => {
      markOffline(user.id, socket.id);
      if (!isOnline(user.id)) {
        io.emit('presence:update', { userId: user.id, online: false });
      }
    });
  });
}

module.exports = { initSocket, isOnline };
