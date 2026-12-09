const { body } = require('express-validator');
const Application = require('../models/Application');

const applyValidator = [
  body('coverLetter')
    .optional()
    .trim()
    .isLength({ max: 2500 })
    .withMessage('Cover letter cannot exceed 2500 characters'),
];

const updateStatusValidator = [
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(Application.STAGES)
    .withMessage(`Status must be one of: ${Application.STAGES.join(', ')}`),
  body('note').optional().trim().isLength({ max: 500 }),
  body('recruiterNotes').optional().trim().isLength({ max: 1000 }),
];

const scheduleInterviewValidator = [
  body('scheduledAt')
    .notEmpty()
    .withMessage('Interview date/time is required')
    .isISO8601()
    .withMessage('Interview date/time must be valid ISO date'),
  body('mode')
    .optional()
    .isIn(['Video Call', 'Phone', 'In-Person'])
    .withMessage('Invalid interview mode'),
  body('meetingLink').optional().trim(),
  body('notes').optional().trim().isLength({ max: 600 }),
];

module.exports = {
  applyValidator,
  updateStatusValidator,
  scheduleInterviewValidator,
};
