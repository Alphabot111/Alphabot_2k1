require('dotenv').config();

const path = require('path');
const http = require('http');
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');

const { attachUser } = require('./middleware/auth');
const { initSocket } = require('./sockets/chat');

const indexRoutes = require('./routes/index');
const authRoutes = require('./routes/auth');
const questionsRoutes = require('./routes/questions');
const chatRoutes = require('./routes/chat');
const profileRoutes = require('./routes/profile');
const adminRoutes = require('./routes/admin');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Trust Railway's proxy so Express (and express-rate-limit) can read the
// real client IP from the X-Forwarded-For header without throwing a
// ValidationError.
app.set('trust proxy', 1);

// ---------- Security & performance middleware ----------
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'", 'ws:', 'wss:'],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: isProd ? [] : null,
      },
    },
  })
);
app.use(compression());

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(globalLimiter);

// ---------- View engine ----------
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ---------- Body parsing ----------
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// ---------- Static assets ----------
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ---------- Sessions ----------
const sessionMiddleware = session({
  name: 'foryou.sid',
  secret: process.env.SESSION_SECRET || 'insecure-dev-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 1000 * 60 * 60 * 24 * 30, // 30 days
  },
});
app.use(sessionMiddleware);
app.use(attachUser);

// Make io accessible inside controllers (e.g. to broadcast deletions).
app.set('io', io);

// ---------- Routes ----------
app.use(indexRoutes);
app.use(authRoutes);
app.use(questionsRoutes);
app.use(chatRoutes);
app.use(profileRoutes);
app.use(adminRoutes);

// ---------- 404 ----------
app.use((req, res) => {
  res.status(404).render('error', {
    title: 'Page Not Found',
    message: "This page doesn't exist.",
    currentUser: req.user || null,
  });
});

// ---------- Error handler ----------
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', {
    title: 'Something Went Wrong',
    message: isProd ? 'An unexpected error occurred.' : err.message,
    currentUser: req.user || null,
  });
});

// ---------- Socket.IO ----------
initSocket(io, sessionMiddleware);

server.listen(PORT, () => {
  console.log(`For You ❤️  is running on http://localhost:${PORT}`);
});
