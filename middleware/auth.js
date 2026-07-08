const db = require('../database/db');

function attachUser(req, res, next) {
  if (req.session && req.session.userId) {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId);
    if (user) {
      req.user = user;
      res.locals.currentUser = user;
    } else {
      req.session.destroy(() => {});
    }
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.redirect('/login');
  }
  next();
}

function requireGuest(req, res, next) {
  if (req.user) {
    return res.redirect('/chat');
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.redirect('/login');
  }
  if (req.user.role !== 'admin') {
    return res.status(403).render('error', {
      title: 'Access Denied',
      message: "You don't have permission to view this page.",
      currentUser: req.user,
    });
  }
  next();
}

// Redirects a logged-in non-admin user to the questionnaire if they
// haven't completed it yet, unless they are explicitly editing it.
function requireQuestionsComplete(req, res, next) {
  if (req.user.role === 'user' && !req.user.questions_completed) {
    return res.redirect('/questions');
  }
  next();
}

module.exports = {
  attachUser,
  requireAuth,
  requireGuest,
  requireAdmin,
  requireQuestionsComplete,
};
