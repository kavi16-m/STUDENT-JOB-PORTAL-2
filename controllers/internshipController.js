const Internship = require('../models/Internship');
const Company = require('../models/Company');
const RecruiterProfile = require('../models/RecruiterProfile');
const Application = require('../models/Application');
const SavedInternship = require('../models/SavedInternship');
const StudentProfile = require('../models/StudentProfile');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { calculateMatchScore } = require('../utils/matchingService');

/**
 * GET /api/internships
 * Supports search by title, company name, location, skills;
 * filters by type, workMode, minStipend, duration, experienceLevel, status;
 * and server-side pagination.
 */
const listInternships = asyncHandler(async (req, res) => {
  const {
    search = '',
    type,
    workMode,
    location,
    duration,
    experienceLevel,
    minStipend,
    skills,
    status = 'active',
    sort = 'newest',
    page = 1,
    limit = 9,
  } = req.query;

  const query = {};
  if (status && status !== 'all') {
    query.status = status;
  }
  if (type && type !== 'all') {
    query.type = type;
  }
  if (workMode && workMode !== 'all') {
    query.workMode = workMode;
  }
  if (experienceLevel && experienceLevel !== 'all') {
    query.experienceLevel = experienceLevel;
  }
  if (duration && duration !== 'all') {
    query.duration = { $regex: duration, $options: 'i' };
  }
  if (location) {
    query.location = { $regex: location, $options: 'i' };
  }
  if (minStipend && Number(minStipend) > 0) {
    query['stipend.max'] = { $gte: Number(minStipend) };
  }
  if (skills) {
    const skillTerms = String(skills)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (skillTerms.length > 0) {
      query.skillsRequired = { $in: skillTerms.map((s) => new RegExp(s, 'i')) };
    }
  }

  if (search && search.trim()) {
    const term = search.trim();
    const matchingCompanies = await Company.find({
      name: { $regex: term, $options: 'i' },
    }).distinct('_id');

    query.$or = [
      { title: { $regex: term, $options: 'i' } },
      { location: { $regex: term, $options: 'i' } },
      { skillsRequired: { $regex: term, $options: 'i' } },
      { description: { $regex: term, $options: 'i' } },
      { company: { $in: matchingCompanies } },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 9));
  const skip = (pageNum - 1) * limitNum;

  let sortObj = { isFeatured: -1, createdAt: -1 };
  if (sort === 'stipend_desc') sortObj = { 'stipend.max': -1, createdAt: -1 };
  if (sort === 'deadline_asc') sortObj = { deadline: 1 };
  if (sort === 'popular') sortObj = { applicantsCount: -1, createdAt: -1 };

  const [internships, total] = await Promise.all([
    Internship.find(query)
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum)
      .populate('company', 'name logo location industry isVerified')
      .populate('postedBy', 'name email role'),
    Internship.countDocuments(query),
  ]);

  let studentSkills = [];
  let savedSet = new Set();
  let appliedSet = new Set();

  if (req.user && req.user.role === 'student') {
    const [profile, savedIds, appliedIds] = await Promise.all([
      StudentProfile.findOne({ user: req.user._id }).select('skills'),
      SavedInternship.find({ student: req.user._id }).distinct('internship'),
      Application.find({ student: req.user._id }).distinct('internship'),
    ]);
    studentSkills = profile?.skills || [];
    savedSet = new Set(savedIds.map(String));
    appliedSet = new Set(appliedIds.map(String));
  }

  const enriched = internships.map((doc) => {
    const obj = doc.toObject();
    return {
      ...obj,
      isSaved: savedSet.has(String(obj._id)),
      hasApplied: appliedSet.has(String(obj._id)),
      matchScore:
        req.user?.role === 'student'
          ? calculateMatchScore(studentSkills, obj.skillsRequired)
          : null,
    };
  });

  res.json({
    success: true,
    internships: enriched,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

/**
 * GET /api/internships/:id
 */
const getInternshipById = asyncHandler(async (req, res) => {
  const internship = await Internship.findById(req.params.id)
    .populate('company')
    .populate('postedBy', 'name email role');

  if (!internship) {
    throw new AppError('Internship or job opportunity not found.', 404);
  }

  let hasApplied = false;
  let isSaved = false;
  let matchScore = null;
  let existingApplication = null;

  if (req.user && req.user.role === 'student') {
    const [appDoc, savedDoc, profile] = await Promise.all([
      Application.findOne({ internship: internship._id, student: req.user._id }),
      SavedInternship.findOne({ internship: internship._id, student: req.user._id }),
      StudentProfile.findOne({ user: req.user._id }).select('skills'),
    ]);
    hasApplied = Boolean(appDoc);
    existingApplication = appDoc;
    isSaved = Boolean(savedDoc);
    matchScore = calculateMatchScore(profile?.skills || [], internship.skillsRequired);
  }

  res.json({
    success: true,
    internship: {
      ...internship.toObject(),
      hasApplied,
      isSaved,
      matchScore,
      existingApplication,
    },
  });
});

/**
 * POST /api/internships
 */
const createInternship = asyncHandler(async (req, res) => {
  let companyId = req.body.company;

  if (req.user.role === 'recruiter') {
    const recruiterProfile = await RecruiterProfile.findOne({ user: req.user._id });
    if (!companyId && recruiterProfile?.company) {
      companyId = recruiterProfile.company;
    }
    if (!companyId && req.body.companyName) {
      const createdCompany = await Company.create({
        name: req.body.companyName,
        location: req.body.location || 'India',
        createdBy: req.user._id,
      });
      companyId = createdCompany._id;
      if (recruiterProfile) {
        recruiterProfile.company = createdCompany._id;
        await recruiterProfile.save();
      }
    }
  } else if (req.user.role === 'admin' && !companyId && req.body.companyName) {
    const createdCompany = await Company.create({
      name: req.body.companyName,
      location: req.body.location || 'India',
      createdBy: req.user._id,
    });
    companyId = createdCompany._id;
  }

  if (!companyId) {
    throw new AppError('Please create or select a company profile before posting an opportunity.', 400);
  }

  const companyExists = await Company.findById(companyId);
  if (!companyExists) {
    throw new AppError('Selected company was not found.', 404);
  }

  const internship = await Internship.create({
    title: req.body.title,
    company: companyId,
    postedBy: req.user._id,
    description: req.body.description,
    responsibilities: Array.isArray(req.body.responsibilities) ? req.body.responsibilities : [],
    requirements: Array.isArray(req.body.requirements) ? req.body.requirements : [],
    skillsRequired: Array.isArray(req.body.skillsRequired)
      ? req.body.skillsRequired.map((s) => String(s).trim()).filter(Boolean)
      : [],
    type: req.body.type || 'Internship',
    workMode: req.body.workMode || 'Hybrid',
    location: req.body.location,
    stipend: {
      min: Number(req.body.stipend?.min ?? req.body.stipendMin ?? 0),
      max: Number(req.body.stipend?.max ?? req.body.stipendMax ?? 0),
      currency: req.body.stipend?.currency || 'INR',
      period: req.body.stipend?.period || 'month',
    },
    duration: req.body.duration || '3 Months',
    experienceLevel: req.body.experienceLevel || 'Fresher',
    openings: Number(req.body.openings || 1),
    deadline: req.body.deadline,
    status: req.body.status || 'active',
    isFeatured: req.user.role === 'admin' ? Boolean(req.body.isFeatured) : false,
  });

  const populated = await internship.populate('company', 'name logo location industry');

  res.status(201).json({
    success: true,
    message: 'Opportunity published successfully.',
    internship: populated,
  });
});

/**
 * PUT /api/internships/:id
 */
const updateInternship = asyncHandler(async (req, res) => {
  const internship = await Internship.findById(req.params.id);
  if (!internship) {
    throw new AppError('Opportunity not found.', 404);
  }

  const isOwner = String(internship.postedBy) === String(req.user._id);
  if (req.user.role !== 'admin' && !isOwner) {
    throw new AppError('You do not have permission to edit this post.', 403);
  }

  const updatable = [
    'title',
    'description',
    'responsibilities',
    'requirements',
    'skillsRequired',
    'type',
    'workMode',
    'location',
    'duration',
    'experienceLevel',
    'openings',
    'deadline',
    'status',
  ];

  for (const field of updatable) {
    if (req.body[field] !== undefined) {
      internship[field] = req.body[field];
    }
  }

  if (req.body.stipend) {
    internship.stipend = {
      ...internship.stipend.toObject?.() || internship.stipend,
      ...req.body.stipend,
    };
  }

  if (req.user.role === 'admin' && req.body.isFeatured !== undefined) {
    internship.isFeatured = Boolean(req.body.isFeatured);
  }

  await internship.save();
  const populated = await internship.populate('company', 'name logo location industry');

  res.json({
    success: true,
    message: 'Opportunity updated successfully.',
    internship: populated,
  });
});

/**
 * DELETE /api/internships/:id
 */
const deleteInternship = asyncHandler(async (req, res) => {
  const internship = await Internship.findById(req.params.id);
  if (!internship) {
    throw new AppError('Opportunity not found.', 404);
  }

  const isOwner = String(internship.postedBy) === String(req.user._id);
  if (req.user.role !== 'admin' && !isOwner) {
    throw new AppError('You do not have permission to delete this post.', 403);
  }

  await Promise.all([
    Application.deleteMany({ internship: internship._id }),
    SavedInternship.deleteMany({ internship: internship._id }),
    internship.deleteOne(),
  ]);

  res.json({
    success: true,
    message: 'Opportunity and associated records deleted successfully.',
  });
});

/**
 * GET /api/internships/my/posted
 */
const getMyPostedInternships = asyncHandler(async (req, res) => {
  const internships = await Internship.find({ postedBy: req.user._id })
    .sort({ createdAt: -1 })
    .populate('company', 'name logo location');

  res.json({
    success: true,
    internships,
  });
});

module.exports = {
  listInternships,
  getInternshipById,
  createInternship,
  updateInternship,
  deleteInternship,
  getMyPostedInternships,
};
