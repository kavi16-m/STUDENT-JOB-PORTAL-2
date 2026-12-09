const Company = require('../models/Company');
const RecruiterProfile = require('../models/RecruiterProfile');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const getCompanies = asyncHandler(async (req, res) => {
  const companies = await Company.find().sort({ createdAt: -1 });
  res.json({ success: true, companies });
});

const getCompanyById = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) {
    throw new AppError('Company not found.', 404);
  }
  res.json({ success: true, company });
});

const createCompany = asyncHandler(async (req, res) => {
  const company = await Company.create({
    name: req.body.name,
    website: req.body.website || '',
    industry: req.body.industry || 'Technology',
    size: req.body.size || '51-200',
    location: req.body.location || 'Bengaluru, India',
    foundedYear: req.body.foundedYear || undefined,
    description: req.body.description || '',
    logo: req.body.logo || '',
    createdBy: req.user._id,
  });

  if (req.user.role === 'recruiter') {
    await RecruiterProfile.findOneAndUpdate(
      { user: req.user._id },
      { company: company._id },
      { upsert: true }
    );
  }

  res.status(201).json({
    success: true,
    message: 'Company profile created successfully.',
    company,
  });
});

const updateCompany = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) {
    throw new AppError('Company not found.', 404);
  }

  const isCreator = String(company.createdBy) === String(req.user._id);
  if (req.user.role !== 'admin' && !isCreator) {
    throw new AppError('You do not have permission to update this company.', 403);
  }

  const fields = ['name', 'website', 'industry', 'size', 'location', 'foundedYear', 'description', 'logo'];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      company[field] = req.body[field];
    }
  }

  await company.save();

  res.json({
    success: true,
    message: 'Company profile updated successfully.',
    company,
  });
});

module.exports = {
  getCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
};
