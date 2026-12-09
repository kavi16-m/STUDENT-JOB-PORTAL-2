const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const RecruiterProfile = require('../models/RecruiterProfile');
const Internship = require('../models/Internship');
const Application = require('../models/Application');
const Company = require('../models/Company');
const Notification = require('../models/Notification');
const SavedInternship = require('../models/SavedInternship');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/admin/dashboard
 * Returns platform-wide counts, monthly registration chart, application breakdown,
 * recent applications, and recent activities from MongoDB.
 */
const getAdminDashboard = asyncHandler(async (req, res) => {
  const [
    totalStudents,
    totalRecruiters,
    totalInternships,
    activeOpportunities,
    expiredOpportunities,
    totalApplications,
    totalCompanies,
    recentApplications,
    recentUsers,
    statusBreakdown,
    allUsersForChart,
    allAppsForChart,
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'recruiter' }),
    Internship.countDocuments(),
    Internship.countDocuments({ status: 'active' }),
    Internship.countDocuments({ status: 'expired' }),
    Application.countDocuments(),
    Company.countDocuments(),
    Application.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('student', 'name email')
      .populate({
        path: 'internship',
        select: 'title type',
        populate: { path: 'company', select: 'name' },
      }),
    User.find().sort({ createdAt: -1 }).limit(6).select('name email role isActive createdAt'),
    Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    User.find().select('role createdAt'),
    Application.find().select('createdAt'),
  ]);

  // Build 6-month registration & application chart from real documents
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const now = new Date();
  const monthlyMap = new Map();

  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    monthlyMap.set(key, {
      month: `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
      students: 0,
      recruiters: 0,
      applications: 0,
    });
  }

  for (const u of allUsersForChart) {
    const d = new Date(u.createdAt);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    if (monthlyMap.has(key)) {
      const bucket = monthlyMap.get(key);
      if (u.role === 'student') bucket.students += 1;
      if (u.role === 'recruiter') bucket.recruiters += 1;
    }
  }

  for (const a of allAppsForChart) {
    const d = new Date(a.createdAt);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    if (monthlyMap.has(key)) {
      monthlyMap.get(key).applications += 1;
    }
  }

  const recentActivities = [
    ...recentUsers.map((u) => ({
      id: `user-${u._id}`,
      type: 'registration',
      title: `New ${u.role} joined`,
      description: `${u.name} (${u.email}) registered on CampusConnect.`,
      timestamp: u.createdAt,
    })),
    ...recentApplications.slice(0, 5).map((a) => ({
      id: `app-${a._id}`,
      type: 'application',
      title: `Application ${a.status}`,
      description: `${a.student?.name || 'Student'} applied to ${a.internship?.title || 'Opportunity'}.`,
      timestamp: a.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 8);

  res.json({
    success: true,
    stats: {
      totalStudents,
      totalRecruiters,
      totalInternships,
      activeOpportunities,
      expiredOpportunities,
      totalApplications,
      totalCompanies,
    },
    monthlyChart: Array.from(monthlyMap.values()),
    applicationStatusChart: statusBreakdown.map((item) => ({
      status: item._id,
      count: item.count,
    })),
    recentApplications,
    recentActivities,
  });
});

/**
 * GET /api/admin/users
 */
const getUsers = asyncHandler(async (req, res) => {
  const { role, search = '' } = req.query;
  const query = {};
  if (role && role !== 'all') {
    query.role = role;
  }
  if (search.trim()) {
    query.$or = [
      { name: { $regex: search.trim(), $options: 'i' } },
      { email: { $regex: search.trim(), $options: 'i' } },
    ];
  }

  const users = await User.find(query)
    .sort({ createdAt: -1 })
    .select('-password');

  const [studentProfiles, recruiterProfiles] = await Promise.all([
    StudentProfile.find({ user: { $in: users.map((u) => u._id) } }).select(
      'user college degree profileCompletion resume'
    ),
    RecruiterProfile.find({ user: { $in: users.map((u) => u._id) } }).populate('company', 'name'),
  ]);

  const studentMap = new Map(studentProfiles.map((p) => [String(p.user), p]));
  const recruiterMap = new Map(recruiterProfiles.map((p) => [String(p.user), p]));

  const enriched = users.map((u) => ({
    ...u.toObject(),
    studentProfile: studentMap.get(String(u._id)) || null,
    recruiterProfile: recruiterMap.get(String(u._id)) || null,
  }));

  res.json({
    success: true,
    users: enriched,
  });
});

/**
 * PATCH /api/admin/users/:id/status
 */
const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }
  if (String(user._id) === String(req.user._id)) {
    throw new AppError('Administrators cannot deactivate their own account.', 400);
  }

  user.isActive = typeof req.body.isActive === 'boolean' ? req.body.isActive : !user.isActive;
  await user.save();

  res.json({
    success: true,
    message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully.`,
    user: user.toSafeObject(),
  });
});

/**
 * DELETE /api/admin/users/:id
 */
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }
  if (String(user._id) === String(req.user._id)) {
    throw new AppError('You cannot delete your own admin account.', 400);
  }

  await Promise.all([
    StudentProfile.deleteMany({ user: user._id }),
    RecruiterProfile.deleteMany({ user: user._id }),
    Application.deleteMany({ student: user._id }),
    SavedInternship.deleteMany({ student: user._id }),
    Notification.deleteMany({ recipient: user._id }),
    user.deleteOne(),
  ]);

  res.json({
    success: true,
    message: 'User account and associated data deleted.',
  });
});

/**
 * POST /api/admin/internships/expire-check
 * Marks active internships whose deadline has passed as 'expired'.
 */
const expirePastDeadlines = asyncHandler(async (req, res) => {
  const result = await Internship.updateMany(
    { status: 'active', deadline: { $lt: new Date() } },
    { $set: { status: 'expired' } }
  );

  res.json({
    success: true,
    message: `Marked ${result.modifiedCount} past-deadline internship(s) as expired.`,
    modifiedCount: result.modifiedCount,
  });
});

/**
 * GET /api/admin/reports
 * Generates an application report in JSON or downloadable CSV format.
 */
const generateApplicationReport = asyncHandler(async (req, res) => {
  const { format = 'json', status } = req.query;
  const query = {};
  if (status && status !== 'all') {
    query.status = status;
  }

  const applications = await Application.find(query)
    .sort({ createdAt: -1 })
    .populate('student', 'name email')
    .populate('studentProfile', 'college degree cgpa')
    .populate({
      path: 'internship',
      select: 'title type workMode location',
      populate: { path: 'company', select: 'name' },
    });

  const rows = applications.map((app) => ({
    applicationId: String(app._id),
    studentName: app.student?.name || 'N/A',
    studentEmail: app.student?.email || 'N/A',
    college: app.studentProfile?.college || 'N/A',
    degree: app.studentProfile?.degree || 'N/A',
    cgpa: app.studentProfile?.cgpa ?? 'N/A',
    opportunityTitle: app.internship?.title || 'N/A',
    companyName: app.internship?.company?.name || 'N/A',
    type: app.internship?.type || 'N/A',
    status: app.status,
    matchScore: `${app.matchScore}%`,
    appliedDate: new Date(app.createdAt).toISOString().split('T')[0],
  }));

  if (format === 'csv') {
    const headers = [
      'Application ID',
      'Student Name',
      'Student Email',
      'College',
      'Degree',
      'CGPA',
      'Opportunity',
      'Company',
      'Type',
      'Status',
      'Match Score',
      'Applied Date',
    ];
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const csvLines = [
      headers.join(','),
      ...rows.map((r) =>
        [
          r.applicationId,
          r.studentName,
          r.studentEmail,
          r.college,
          r.degree,
          r.cgpa,
          r.opportunityTitle,
          r.companyName,
          r.type,
          r.status,
          r.matchScore,
          r.appliedDate,
        ]
          .map(escapeCsv)
          .join(',')
      ),
    ];

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="campusconnect-applications-report-${Date.now()}.csv"`
    );
    return res.status(200).send(csvLines.join('\n'));
  }

  res.json({
    success: true,
    generatedAt: new Date().toISOString(),
    totalRecords: rows.length,
    report: rows,
  });
});

module.exports = {
  getAdminDashboard,
  getUsers,
  toggleUserStatus,
  deleteUser,
  expirePastDeadlines,
  generateApplicationReport,
};
