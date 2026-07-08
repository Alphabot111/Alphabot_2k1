const bcrypt = require('bcrypt');
const db = require('../database/db');

const SALT_ROUNDS = 12;
const INVITE_CODE = process.env.INVITE_CODE || 'FOREVER2026';
const MAX_USERS = 2;

function countUsers() {
  return db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
}

function registrationOpen() {
  return countUsers() < MAX_USERS;
}

function getLoginPage(req, res) {
  res.render('login', {
    title: 'Welcome Back',
    error: null,
    currentUser: null,
  });
}

function getRegisterPage(req, res) {
  if (!registrationOpen()) {
    return res.render('register', {
      title: 'Registration Closed',
      error: null,
      closed: true,
      currentUser: null,
    });
  }
  res.render('register', {
    title: 'Create Your Account',
    error: null,
    closed: false,
    currentUser: null,
  });
}

async function postRegister(req, res) {
  const render = (error) =>
    res.status(400).render('register', {
      title: 'Create Your Account',
      error,
      closed: !registrationOpen(),
      currentUser: null,
    });

  if (!registrationOpen()) {
    return render('Registration is closed. Only two accounts may ever exist.');
  }

  const { username, password, confirmPassword, inviteCode } = req.body;

  if (!username || !password || !confirmPassword || !inviteCode) {
    return render('Please fill in every field.');
  }
  if (inviteCode !== INVITE_CODE) {
    return render('Invalid invitation code.');
  }
  if (password.length < 8) {
    return render('Password must be at least 8 characters long.');
  }
  if (password !== confirmPassword) {
    return render('Passwords do not match.');
  }

  const cleanUsername = String(username).trim();
  if (cleanUsername.length < 2 || cleanUsername.length > 30) {
    return render('Username must be between 2 and 30 characters.');
  }

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(cleanUsername);
  if (existing) {
    return render('That username is already taken.');
  }

  // Double-check the slot count right before insert to prevent a race
  // between two simultaneous registrations.
  const currentCount = countUsers();
  if (currentCount >= MAX_USERS) {
    return render('Registration is closed. Only two accounts may ever exist.');
  }

  // The very first account created is reserved for the admin, "Linus".
  if (currentCount === 0 && cleanUsername.toLowerCase() !== 'linus') {
    return render('The first account on this site must be registered as "Linus".');
  }

  const role = currentCount === 0 ? 'admin' : 'user';
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const info = db
    .prepare(
      'INSERT INTO users (username, password_hash, role, questions_completed) VALUES (?, ?, ?, 0)'
    )
    .run(cleanUsername, passwordHash, role);

  req.session.userId = info.lastInsertRowid;
  req.session.save(() => {
    if (role === 'user') {
      return res.redirect('/questions');
    }
    res.redirect('/dashboard');
  });
}

async function postLogin(req, res) {
  const render = (error) =>
    res.status(400).render('login', { title: 'Welcome Back', error, currentUser: null });

  const { username, password } = req.body;
  if (!username || !password) {
    return render('Please enter your username and password.');
  }

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(String(username).trim());
  if (!user) {
    return render('Invalid username or password.');
  }

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    return render('Invalid username or password.');
  }

  db.prepare('UPDATE users SET last_login = datetime(\'now\') WHERE id = ?').run(user.id);
  db.prepare(
    'INSERT INTO login_history (user_id, ip_address, user_agent) VALUES (?, ?, ?)'
  ).run(user.id, req.ip, req.headers['user-agent'] || '');

  req.session.userId = user.id;
  req.session.save(() => {
    if (user.role === 'user' && !user.questions_completed) {
      return res.redirect('/questions');
    }
    if (user.role === 'admin') {
      return res.redirect('/dashboard');
    }
    res.redirect('/chat');
  });
}

function postLogout(req, res) {
  req.session.destroy(() => {
    res.clearCookie('foryou.sid');
    res.redirect('/login');
  });
}

module.exports = {
  registrationOpen,
  getLoginPage,
  getRegisterPage,
  postRegister,
  postLogin,
  postLogout,
};
