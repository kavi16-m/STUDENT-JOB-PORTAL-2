const express = require('express');
const { analyzeResume, careerAssistant } = require('../controllers/futureController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('student'));

router.post('/ai-resume-check', analyzeResume);
router.post('/career-assistant', careerAssistant);

module.exports = router;
