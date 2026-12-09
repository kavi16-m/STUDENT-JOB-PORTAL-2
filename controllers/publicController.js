const User = require('../models/User');
const Internship = require('../models/Internship');
const Company = require('../models/Company');
const Application = require('../models/Application');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/public/landing
 * Returns real MongoDB platform metrics, featured internships, and popular companies
 * for the public landing page.
 */
const getLandingData = asyncHandler(async (req, res) => {
  const [
    totalStudents,
    totalRecruiters,
    activeInternships,
    totalCompanies,
    totalApplications,
    selectedCount,
    featuredInternships,
    popularCompanies,
  ] = await Promise.all([
    User.countDocuments({ role: 'student', isActive: true }),
    User.countDocuments({ role: 'recruiter', isActive: true }),
    Internship.countDocuments({ status: 'active' }),
    Company.countDocuments(),
    Application.countDocuments(),
    Application.countDocuments({ status: 'Selected' }),
    Internship.find({ status: 'active' })
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(6)
      .populate('company', 'name logo location industry isVerified'),
    Company.find({ isVerified: true }).sort({ createdAt: -1 }).limit(8),
  ]);

  res.json({
    success: true,
    stats: {
      totalStudents,
      totalRecruiters,
      activeInternships,
      totalCompanies,
      totalApplications,
      selectedCount,
    },
    featuredInternships,
    popularCompanies,
  });
});

module.exports = { getLandingData };
