const express = require('express');
const { getSavedInternships, toggleSaveInternship } = require('../controllers/savedController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('student'));

router.get('/', getSavedInternships);
router.post('/:internshipId', toggleSaveInternship);

module.exports = router;
