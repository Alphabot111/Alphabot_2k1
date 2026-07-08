const express = require('express');
const questionsController = require('../controllers/questionsController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/questions', requireAuth, questionsController.getQuestionsPage);
router.post('/questions/save', requireAuth, questionsController.postSaveAnswer);
router.post('/questions/submit', requireAuth, questionsController.postSubmitAnswers);

module.exports = router;
