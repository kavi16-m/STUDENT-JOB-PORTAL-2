const express = require('express');
const {
  getRecruiterProfile,
  updateRecruiterProfile,
  getRecruiterDashboard,
} = require('../controllers/recruiterController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('recruiter'));

router.get('/profile', getRecruiterProfile);
router.put('/profile', updateRecruiterProfile);
router.get('/dashboard', getRecruiterDashboard);

module.exports = router;
