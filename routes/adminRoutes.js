const express = require('express');
const {
  getAdminDashboard,
  getUsers,
  toggleUserStatus,
  deleteUser,
  expirePastDeadlines,
  generateApplicationReport,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/users', getUsers);
router.patch('/users/:id/status', toggleUserStatus);
router.delete('/users/:id', deleteUser);
router.post('/internships/expire-check', expirePastDeadlines);
router.get('/reports', generateApplicationReport);

module.exports = router;
