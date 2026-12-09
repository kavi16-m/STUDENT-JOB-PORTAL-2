const SavedInternship = require('../models/SavedInternship');
const Internship = require('../models/Internship');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/saved
 */
const getSavedInternships = asyncHandler(async (req, res) => {
  const saved = await SavedInternship.find({ student: req.user._id })
    .sort({ createdAt: -1 })
    .populate({
      path: 'internship',
      populate: { path: 'company', select: 'name logo location industry isVerified' },
    });

  res.json({
    success: true,
    saved: saved.filter((s) => Boolean(s.internship)),
  });
});

/**
 * POST /api/saved/:internshipId
 * Toggles save/bookmark state in MongoDB.
 */
const toggleSaveInternship = asyncHandler(async (req, res) => {
  const { internshipId } = req.params;
  const exists = await Internship.findById(internshipId);
  if (!exists) {
    throw new AppError('Opportunity not found.', 404);
  }

  const existing = await SavedInternship.findOne({
    student: req.user._id,
    internship: internshipId,
  });

  if (existing) {
    await existing.deleteOne();
    return res.json({
      success: true,
      saved: false,
      message: 'Removed from saved opportunities.',
    });
  }

  await SavedInternship.create({
    student: req.user._id,
    internship: internshipId,
  });

  res.status(201).json({
    success: true,
    saved: true,
    message: 'Opportunity saved to your bookmarks.',
  });
});

module.exports = {
  getSavedInternships,
  toggleSaveInternship,
};
