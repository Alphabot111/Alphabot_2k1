const db = require('../database/db');
const { QUESTIONS, SECTIONS, getQuestionByKey } = require('../database/questions');

function getExistingAnswersMap(userId) {
  const rows = db.prepare('SELECT question_key, answer_text FROM answers WHERE user_id = ?').all(userId);
  const map = {};
  rows.forEach((r) => {
    map[r.question_key] = r.answer_text;
  });
  return map;
}

function getQuestionsPage(req, res) {
  // Admins have no questionnaire.
  if (req.user.role !== 'user') {
    return res.redirect('/chat');
  }

  const editMode = req.query.edit === '1';

  if (req.user.questions_completed && !editMode) {
    return res.redirect('/chat');
  }

  const answers = getExistingAnswersMap(req.user.id);

  res.render('questions', {
    title: 'Get to Know You',
    questions: QUESTIONS,
    sections: SECTIONS,
    answers,
    editMode,
    currentUser: req.user,
  });
}

// Autosave a single answer via fetch()
function postSaveAnswer(req, res) {
  if (req.user.role !== 'user') {
    return res.status(403).json({ error: 'Not applicable for this account.' });
  }

  const { key, value } = req.body;
  const question = getQuestionByKey(key);
  if (!question) {
    return res.status(400).json({ error: 'Unknown question.' });
  }

  const answerText = typeof value === 'string' ? value.slice(0, 5000) : '';

  db.prepare(
    `INSERT INTO answers (user_id, question_key, section, question_text, answer_text, updated_at)
     VALUES (?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id, question_key)
     DO UPDATE SET answer_text = excluded.answer_text, updated_at = datetime('now')`
  ).run(req.user.id, question.key, question.section, question.text, answerText);

  res.json({ ok: true });
}

// Final submission: marks questions_completed = true
function postSubmitAnswers(req, res) {
  if (req.user.role !== 'user') {
    return res.status(403).json({ error: 'Not applicable for this account.' });
  }

  const answers = req.body.answers || {};

  const upsert = db.prepare(
    `INSERT INTO answers (user_id, question_key, section, question_text, answer_text, updated_at)
     VALUES (?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id, question_key)
     DO UPDATE SET answer_text = excluded.answer_text, updated_at = datetime('now')`
  );

  const transaction = db.transaction((entries) => {
    entries.forEach(([key, value]) => {
      const question = getQuestionByKey(key);
      if (!question) return;
      const answerText = typeof value === 'string' ? value.slice(0, 5000) : '';
      upsert.run(req.user.id, question.key, question.section, question.text, answerText);
    });
  });

  transaction(Object.entries(answers));

  db.prepare('UPDATE users SET questions_completed = 1 WHERE id = ?').run(req.user.id);

  res.json({ ok: true, redirect: '/chat' });
}

module.exports = {
  getQuestionsPage,
  postSaveAnswer,
  postSubmitAnswers,
};
