const express = require('express');
const {
  listInternships,
  getInternshipById,
  createInternship,
  updateInternship,
  deleteInternship,
  getMyPostedInternships,
} = require('../controllers/internshipController');
const { protect, optionalAuth, authorize } = require('../middleware/authMiddleware');
const { internshipValidator } = require('../validators/internshipValidators');
const validate = require('../validators/validate');

const router = express.Router();

router.get('/', optionalAuth, listInternships);
router.get('/my/posted', protect, authorize('recruiter', 'admin'), getMyPostedInternships);
router.get('/:id', optionalAuth, getInternshipById);
router.post(
  '/',
  protect,
  authorize('recruiter', 'admin'),
  internshipValidator,
  validate,
  createInternship
);
router.put('/:id', protect, authorize('recruiter', 'admin'), updateInternship);
router.delete('/:id', protect, authorize('recruiter', 'admin'), deleteInternship);

module.exports = router;
