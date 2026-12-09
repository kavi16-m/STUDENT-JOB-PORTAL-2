const { body } = require('express-validator');

const internshipValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Opportunity title is required')
    .isLength({ min: 3, max: 140 })
    .withMessage('Title must be between 3 and 140 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ min: 20 })
    .withMessage('Description should be at least 20 characters'),
  body('location').trim().notEmpty().withMessage('Location is required'),
  body('type')
    .optional()
    .isIn(['Internship', 'Full-Time', 'Part-Time', 'Contract'])
    .withMessage('Invalid opportunity type'),
  body('workMode')
    .optional()
    .isIn(['Remote', 'On-site', 'Hybrid'])
    .withMessage('Invalid work mode'),
  body('experienceLevel')
    .optional()
    .isIn(['Fresher', '0-1 Years', '1-2 Years', '2+ Years'])
    .withMessage('Invalid experience level'),
  body('deadline')
    .notEmpty()
    .withMessage('Application deadline is required')
    .isISO8601()
    .withMessage('Deadline must be a valid date'),
];

module.exports = {
  internshipValidator,
};
