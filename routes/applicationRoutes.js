const express = require('express');
const {
  applyToInternship,
  getMyApplications,
  getApplicantsForInternship,
  getRecruiterAllApplications,
  getAllApplications,
  updateApplicationStatus,
  scheduleInterview,
} = require('../controllers/applicationController');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  applyValidator,
  updateStatusValidator,
  scheduleInterviewValidator,
} = require('../validators/applicationValidators');
const validate = require('../validators/validate');

const router = express.Router();

router.get('/my', protect, authorize('student'), getMyApplications);
router.get('/recruiter/all', protect, authorize('recruiter'), getRecruiterAllApplications);
router.get('/all', protect, authorize('admin'), getAllApplications);
router.get(
  '/internship/:internshipId',
  protect,
  authorize('recruiter', 'admin'),
  getApplicantsForInternship
);

router.post(
  '/:internshipId',
  protect,
  authorize('student'),
  applyValidator,
  validate,
  applyToInternship
);

router.patch(
  '/:id/status',
  protect,
  authorize('recruiter', 'admin'),
  updateStatusValidator,
  validate,
  updateApplicationStatus
);

router.patch(
  '/:id/interview',
  protect,
  authorize('recruiter', 'admin'),
  scheduleInterviewValidator,
  validate,
  scheduleInterview
);

module.exports = router;
