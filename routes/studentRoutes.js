const express = require('express');
const {
  getProfile,
  updateProfile,
  uploadStudentResume,
  getDashboard,
  getRecommendations,
} = require('../controllers/studentController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadResume } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect, authorize('student'));

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.post('/resume', uploadResume.single('resume'), uploadStudentResume);
router.get('/dashboard', getDashboard);
router.get('/recommendations', getRecommendations);

module.exports = router;
