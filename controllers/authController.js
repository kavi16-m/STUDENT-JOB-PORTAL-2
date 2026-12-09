const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const RecruiterProfile = require('../models/RecruiterProfile');
const Company = require('../models/Company');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/jwt');
const { dispatchNotification } = require('../utils/matchingService');

/**
 * POST /api/auth/register
 * Registers a student or recruiter and provisions their role profile in MongoDB.
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'student', college, companyName, designation } = req.body;

  if (!['student', 'recruiter'].includes(role)) {
    throw new AppError('Self-registration is available only for student or recruiter roles.', 400);
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password,
    role,
    lastLogin: new Date(),
  });

  if (role === 'student') {
    await StudentProfile.create({
      user: user._id,
      college: college || '',
    });
  } else if (role === 'recruiter') {
    let company = null;
    if (companyName && companyName.trim()) {
      company = await Company.create({
        name: companyName.trim(),
        createdBy: user._id,
      });
    }
    await RecruiterProfile.create({
      user: user._id,
      company: company ? company._id : null,
      designation: designation || 'Talent Acquisition Specialist',
    });
  }

  await dispatchNotification({
    recipient: user._id,
    type: 'system',
    title: 'Welcome to CampusConnect!',
    message:
      role === 'student'
        ? 'Complete your profile and upload your PDF resume to start applying for internships.'
        : 'Set up your company profile and publish your first internship or job opportunity.',
    link: role === 'student' ? '/student/profile' : '/recruiter/company',
  });

  const token = signToken(user._id, user.role);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: user.toSafeObject(),
  });
});

/**
 * POST /api/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  user.lastLogin = new Date();
  await user.save();

  const token = signToken(user._id, user.role);

  res.json({
    success: true,
    message: 'Logged in successfully.',
    token,
    user: user.toSafeObject(),
  });
});

/**
 * GET /api/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  let profile = null;
  if (req.user.role === 'student') {
    profile = await StudentProfile.findOne({ user: req.user._id });
  } else if (req.user.role === 'recruiter') {
    profile = await RecruiterProfile.findOne({ user: req.user._id }).populate('company');
  }

  res.json({
    success: true,
    user: req.user.toSafeObject(),
    profile,
  });
});

/**
 * PUT /api/auth/change-password
 */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || newPassword.length < 6) {
    throw new AppError('Provide current password and a new password of at least 6 characters.', 400);
  }

  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 401);
  }

  user.password = newPassword;
  await user.save();

  res.json({
    success: true,
    message: 'Password updated successfully.',
  });
});

module.exports = {
  register,
  login,
  getMe,
  changePassword,
};
