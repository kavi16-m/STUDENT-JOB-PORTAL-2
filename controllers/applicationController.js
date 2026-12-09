const Application = require('../models/Application');
const Internship = require('../models/Internship');
const StudentProfile = require('../models/StudentProfile');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { calculateMatchScore, dispatchNotification } = require('../utils/matchingService');

/**
 * POST /api/applications/:internshipId
 * Student applies to an active internship. Duplicate applications are blocked at
 * both application and MongoDB unique-index level.
 */
const applyToInternship = asyncHandler(async (req, res) => {
  const { internshipId } = req.params;
  const { coverLetter = '' } = req.body;

  const internship = await Internship.findById(internshipId).populate('company', 'name');
  if (!internship) {
    throw new AppError('Opportunity not found.', 404);
  }

  if (internship.status !== 'active') {
    throw new AppError('This opportunity is no longer accepting applications.', 400);
  }

  if (new Date(internship.deadline) < new Date()) {
    internship.status = 'expired';
    await internship.save();
    throw new AppError('The application deadline for this opportunity has passed.', 400);
  }

  const existing = await Application.findOne({
    internship: internship._id,
    student: req.user._id,
  });
  if (existing) {
    throw new AppError('You have already applied for this opportunity.', 409);
  }

  const studentProfile = await StudentProfile.findOne({ user: req.user._id });
  if (!studentProfile || !studentProfile.resume || !studentProfile.resume.url) {
    throw new AppError(
      'Please upload your PDF resume in your Student Profile before applying.',
      400
    );
  }

  const matchScore = calculateMatchScore(studentProfile.skills, internship.skillsRequired);

  const application = await Application.create({
    internship: internship._id,
    student: req.user._id,
    studentProfile: studentProfile._id,
    coverLetter,
    resumeUrl: studentProfile.resume.url,
    resumeName: studentProfile.resume.originalName || 'resume.pdf',
    status: 'Applied',
    matchScore,
    statusHistory: [
      {
        status: 'Applied',
        note: 'Application submitted by student.',
        updatedBy: req.user._id,
        updatedAt: new Date(),
      },
    ],
  });

  internship.applicantsCount += 1;
  await internship.save();

  // Notify recruiter / owner
  await dispatchNotification({
    recipient: internship.postedBy,
    sender: req.user._id,
    type: 'new_application',
    title: 'New Application Received',
    message: `${req.user.name} applied for ${internship.title} (${matchScore}% skill match).`,
    link: `/recruiter/internships/${internship._id}/applicants`,
    metadata: {
      applicationId: application._id,
      internshipId: internship._id,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Application submitted successfully.',
    application,
  });
});

/**
 * GET /api/applications/my
 */
const getMyApplications = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const query = { student: req.user._id };
  if (status && status !== 'all') {
    query.status = status;
  }

  const applications = await Application.find(query)
    .sort({ createdAt: -1 })
    .populate({
      path: 'internship',
      populate: { path: 'company', select: 'name logo location industry' },
    });

  res.json({
    success: true,
    applications,
  });
});

/**
 * GET /api/applications/internship/:internshipId
 * Recruiter (owner) or Admin views all applicants for a specific internship.
 */
const getApplicantsForInternship = asyncHandler(async (req, res) => {
  const internship = await Internship.findById(req.params.internshipId).populate(
    'company',
    'name logo'
  );
  if (!internship) {
    throw new AppError('Opportunity not found.', 404);
  }

  const isOwner = String(internship.postedBy) === String(req.user._id);
  if (req.user.role !== 'admin' && !isOwner) {
    throw new AppError('You do not have permission to view applicants for this post.', 403);
  }

  const { status } = req.query;
  const query = { internship: internship._id };
  if (status && status !== 'all') {
    query.status = status;
  }

  const applications = await Application.find(query)
    .sort({ matchScore: -1, createdAt: -1 })
    .populate('student', 'name email avatar')
    .populate(
      'studentProfile',
      'college degree graduationYear cgpa skills projects certifications location phone headline socialLinks resume'
    );

  res.json({
    success: true,
    internship,
    applications,
  });
});

/**
 * GET /api/applications/recruiter/all
 * Recruiter views all applicants across all internships they posted.
 */
const getRecruiterAllApplications = asyncHandler(async (req, res) => {
  const myInternshipIds = await Internship.find({ postedBy: req.user._id }).distinct('_id');
  const { status } = req.query;
  const query = { internship: { $in: myInternshipIds } };
  if (status && status !== 'all') {
    query.status = status;
  }

  const applications = await Application.find(query)
    .sort({ createdAt: -1 })
    .populate('student', 'name email')
    .populate('studentProfile', 'college degree skills cgpa resume')
    .populate({
      path: 'internship',
      select: 'title type workMode location',
      populate: { path: 'company', select: 'name' },
    });

  res.json({
    success: true,
    applications,
  });
});

/**
 * GET /api/applications/all
 * Admin views all applications across the platform.
 */
const getAllApplications = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const query = {};
  if (status && status !== 'all') {
    query.status = status;
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  const [applications, total] = await Promise.all([
    Application.find(query)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate('student', 'name email')
      .populate('studentProfile', 'college degree skills cgpa resume')
      .populate({
        path: 'internship',
        select: 'title type workMode location status',
        populate: { path: 'company', select: 'name logo' },
      }),
    Application.countDocuments(query),
  ]);

  res.json({
    success: true,
    applications,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

/**
 * PATCH /api/applications/:id/status
 * Updates application stage and sends notification to the student.
 */
const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status, note = '', recruiterNotes } = req.body;

  const application = await Application.findById(req.params.id).populate({
    path: 'internship',
    populate: { path: 'company', select: 'name' },
  });

  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  const isOwner = String(application.internship.postedBy) === String(req.user._id);
  if (req.user.role !== 'admin' && !isOwner) {
    throw new AppError('You do not have permission to update this application.', 403);
  }

  application.status = status;
  if (recruiterNotes !== undefined) {
    application.recruiterNotes = recruiterNotes;
  }

  application.statusHistory.push({
    status,
    note: note || `Status updated to ${status}.`,
    updatedBy: req.user._id,
    updatedAt: new Date(),
  });

  await application.save();

  await dispatchNotification({
    recipient: application.student,
    sender: req.user._id,
    type: 'application_status',
    title: `Application Update: ${status}`,
    message: `Your application for ${application.internship.title} at ${
      application.internship.company?.name || 'Company'
    } moved to "${status}".`,
    link: '/student/applications',
    metadata: {
      applicationId: application._id,
      status,
    },
  });

  res.json({
    success: true,
    message: `Application status updated to ${status}.`,
    application,
  });
});

/**
 * PATCH /api/applications/:id/interview
 * Schedules an interview and moves status to Interview.
 */
const scheduleInterview = asyncHandler(async (req, res) => {
  const { scheduledAt, mode = 'Video Call', meetingLink = '', notes = '' } = req.body;

  const application = await Application.findById(req.params.id).populate({
    path: 'internship',
    populate: { path: 'company', select: 'name' },
  });

  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  const isOwner = String(application.internship.postedBy) === String(req.user._id);
  if (req.user.role !== 'admin' && !isOwner) {
    throw new AppError('You do not have permission to schedule this interview.', 403);
  }

  application.interviewDetails = {
    scheduledAt: new Date(scheduledAt),
    mode,
    meetingLink,
    notes,
  };
  application.status = 'Interview';
  application.statusHistory.push({
    status: 'Interview',
    note: `Interview scheduled (${mode}) for ${new Date(scheduledAt).toLocaleString()}.`,
    updatedBy: req.user._id,
    updatedAt: new Date(),
  });

  await application.save();

  await dispatchNotification({
    recipient: application.student,
    sender: req.user._id,
    type: 'interview',
    title: 'Interview Scheduled!',
    message: `Interview scheduled for ${application.internship.title} at ${
      application.internship.company?.name || 'Company'
    } via ${mode}.`,
    link: '/student/applications',
    metadata: {
      applicationId: application._id,
      scheduledAt,
    },
  });

  res.json({
    success: true,
    message: 'Interview scheduled and candidate notified.',
    application,
  });
});

module.exports = {
  applyToInternship,
  getMyApplications,
  getApplicantsForInternship,
  getRecruiterAllApplications,
  getAllApplications,
  updateApplicationStatus,
  scheduleInterview,
};
