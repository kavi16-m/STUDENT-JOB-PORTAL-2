const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Application = require('../models/Application');
const SavedInternship = require('../models/SavedInternship');
const Internship = require('../models/Internship');
const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { uploadResumeFile, deleteStoredResume } = require('../utils/storageService');
const { calculateMatchScore } = require('../utils/matchingService');

/**
 * Ensures a StudentProfile document exists for the current user.
 */
const getOrCreateStudentProfile = async (userId) => {
  let profile = await StudentProfile.findOne({ user: userId });
  if (!profile) {
    profile = await StudentProfile.create({ user: userId });
  }
  return profile;
};

/**
 * GET /api/students/profile
 */
const getProfile = asyncHandler(async (req, res) => {
  const profile = await getOrCreateStudentProfile(req.user._id);
  res.json({
    success: true,
    user: req.user.toSafeObject(),
    profile,
  });
});

/**
 * PUT /api/students/profile
 */
const updateProfile = asyncHandler(async (req, res) => {
  const profile = await getOrCreateStudentProfile(req.user._id);

  const {
    name,
    headline,
    bio,
    phone,
    location,
    college,
    degree,
    graduationYear,
    cgpa,
    education,
    skills,
    projects,
    certifications,
    socialLinks,
  } = req.body;

  if (name && name.trim().length >= 2) {
    await User.findByIdAndUpdate(req.user._id, { name: name.trim() });
  }

  if (headline !== undefined) profile.headline = headline;
  if (bio !== undefined) profile.bio = bio;
  if (phone !== undefined) profile.phone = phone;
  if (location !== undefined) profile.location = location;
  if (college !== undefined) profile.college = college;
  if (degree !== undefined) profile.degree = degree;
  if (graduationYear !== undefined) profile.graduationYear = graduationYear || undefined;
  if (cgpa !== undefined) profile.cgpa = cgpa === '' ? undefined : Number(cgpa);
  if (Array.isArray(education)) profile.education = education;
  if (Array.isArray(skills)) {
    profile.skills = [...new Set(skills.map((s) => String(s).trim()).filter(Boolean))];
  }
  if (Array.isArray(projects)) profile.projects = projects;
  if (Array.isArray(certifications)) profile.certifications = certifications;
  if (socialLinks && typeof socialLinks === 'object') {
    profile.socialLinks = {
      ...profile.socialLinks,
      ...socialLinks,
    };
  }

  await profile.save();
  const updatedUser = await User.findById(req.user._id);

  res.json({
    success: true,
    message: 'Student profile updated successfully.',
    user: updatedUser.toSafeObject(),
    profile,
  });
});

/**
 * POST /api/students/resume
 * Handles PDF resume upload via Multer and Cloudinary-ready storageService.
 */
const uploadStudentResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please choose a PDF file to upload.', 400);
  }

  const profile = await getOrCreateStudentProfile(req.user._id);
  const previousResume = profile.resume ? { ...profile.resume.toObject?.() || profile.resume } : null;

  const uploaded = await uploadResumeFile(req.file);
  profile.resume = uploaded;
  await profile.save();

  if (previousResume && previousResume.publicId) {
    await deleteStoredResume(previousResume);
  }

  res.json({
    success: true,
    message: 'Resume uploaded successfully.',
    resume: profile.resume,
    profileCompletion: profile.profileCompletion,
  });
});

/**
 * GET /api/students/dashboard
 */
const getDashboard = asyncHandler(async (req, res) => {
  const studentId = req.user._id;
  const profile = await getOrCreateStudentProfile(studentId);

  const [applications, savedDocs, recentInternships, notifications, unreadNotifications] =
    await Promise.all([
      Application.find({ student: studentId })
        .sort({ createdAt: -1 })
        .populate({
          path: 'internship',
          select: 'title type workMode location stipend company status deadline',
          populate: { path: 'company', select: 'name logo location' },
        }),
      SavedInternship.find({ student: studentId })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate({
          path: 'internship',
          populate: { path: 'company', select: 'name logo location' },
        }),
      Internship.find({ status: 'active' })
        .sort({ createdAt: -1 })
        .limit(6)
        .populate('company', 'name logo location industry'),
      Notification.find({ recipient: studentId }).sort({ createdAt: -1 }).limit(6),
      Notification.countDocuments({ recipient: studentId, isRead: false }),
    ]);

  const totalApplications = applications.length;
  const pendingApplications = applications.filter((a) =>
    ['Applied', 'Under Review'].includes(a.status)
  ).length;
  const shortlistedApplications = applications.filter((a) =>
    ['Shortlisted', 'Interview', 'Selected'].includes(a.status)
  ).length;
  const rejectedApplications = applications.filter((a) => a.status === 'Rejected').length;

  // Build application activity chart data across the last 6 months from real MongoDB dates
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const now = new Date();
  const activityMap = new Map();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    activityMap.set(key, {
      month: `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
      applied: 0,
      shortlisted: 0,
    });
  }

  for (const app of applications) {
    const d = new Date(app.createdAt);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    if (activityMap.has(key)) {
      const entry = activityMap.get(key);
      entry.applied += 1;
      if (['Shortlisted', 'Interview', 'Selected'].includes(app.status)) {
        entry.shortlisted += 1;
      }
    }
  }

  const savedOpportunities = savedDocs.map((s) => s.internship).filter(Boolean);

  res.json({
    success: true,
    stats: {
      profileCompletion: profile.profileCompletion,
      totalApplications,
      pendingApplications,
      shortlistedApplications,
      rejectedApplications,
      savedCount: savedDocs.length,
      unreadNotifications,
    },
    profile,
    recentApplications: applications.slice(0, 5),
    recentInternships,
    savedOpportunities,
    notifications,
    activityChart: Array.from(activityMap.values()),
  });
});

/**
 * GET /api/students/recommendations
 * Skill-based internship recommendations ranked by matchScore.
 */
const getRecommendations = asyncHandler(async (req, res) => {
  const profile = await getOrCreateStudentProfile(req.user._id);
  const appliedIds = await Application.find({ student: req.user._id }).distinct('internship');

  const activeInternships = await Internship.find({
    status: 'active',
    _id: { $nin: appliedIds },
  })
    .sort({ createdAt: -1 })
    .limit(20)
    .populate('company', 'name logo location industry');

  const recommendations = activeInternships
    .map((item) => {
      const matchScore = calculateMatchScore(profile.skills, item.skillsRequired);
      return {
        ...item.toObject(),
        matchScore,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 6);

  res.json({
    success: true,
    recommendations,
  });
});

module.exports = {
  getProfile,
  updateProfile,
  uploadStudentResume,
  getDashboard,
  getRecommendations,
};
