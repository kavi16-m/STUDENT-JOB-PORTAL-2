const RecruiterProfile = require('../models/RecruiterProfile');
const Company = require('../models/Company');
const Internship = require('../models/Internship');
const Application = require('../models/Application');
const Notification = require('../models/Notification');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const getOrCreateRecruiterProfile = async (userId) => {
  let profile = await RecruiterProfile.findOne({ user: userId }).populate('company');
  if (!profile) {
    profile = await RecruiterProfile.create({ user: userId });
    profile = await profile.populate('company');
  }
  return profile;
};

const getRecruiterProfile = asyncHandler(async (req, res) => {
  const profile = await getOrCreateRecruiterProfile(req.user._id);
  res.json({
    success: true,
    user: req.user.toSafeObject(),
    profile,
  });
});

const updateRecruiterProfile = asyncHandler(async (req, res) => {
  const profile = await getOrCreateRecruiterProfile(req.user._id);
  const { name, designation, department, phone, bio, company: companyPayload } = req.body;

  if (name && name.trim().length >= 2) {
    await User.findByIdAndUpdate(req.user._id, { name: name.trim() });
  }

  if (designation !== undefined) profile.designation = designation;
  if (department !== undefined) profile.department = department;
  if (phone !== undefined) profile.phone = phone;
  if (bio !== undefined) profile.bio = bio;

  if (companyPayload && companyPayload.name) {
    if (profile.company) {
      const existingCompany = await Company.findById(profile.company._id || profile.company);
      if (existingCompany) {
        Object.assign(existingCompany, {
          name: companyPayload.name,
          website: companyPayload.website ?? existingCompany.website,
          industry: companyPayload.industry ?? existingCompany.industry,
          size: companyPayload.size ?? existingCompany.size,
          location: companyPayload.location ?? existingCompany.location,
          foundedYear: companyPayload.foundedYear ?? existingCompany.foundedYear,
          description: companyPayload.description ?? existingCompany.description,
          logo: companyPayload.logo ?? existingCompany.logo,
        });
        await existingCompany.save();
      }
    } else {
      const created = await Company.create({
        name: companyPayload.name,
        website: companyPayload.website || '',
        industry: companyPayload.industry || 'Technology',
        size: companyPayload.size || '51-200',
        location: companyPayload.location || 'India',
        foundedYear: companyPayload.foundedYear || undefined,
        description: companyPayload.description || '',
        logo: companyPayload.logo || '',
        createdBy: req.user._id,
      });
      profile.company = created._id;
    }
  }

  await profile.save();
  const refreshed = await RecruiterProfile.findById(profile._id).populate('company');
  const updatedUser = await User.findById(req.user._id);

  res.json({
    success: true,
    message: 'Recruiter & company profile saved successfully.',
    user: updatedUser.toSafeObject(),
    profile: refreshed,
  });
});

const getRecruiterDashboard = asyncHandler(async (req, res) => {
  const profile = await getOrCreateRecruiterProfile(req.user._id);
  const internships = await Internship.find({ postedBy: req.user._id })
    .sort({ createdAt: -1 })
    .populate('company', 'name logo');

  const internshipIds = internships.map((i) => i._id);

  const [applications, notifications] = await Promise.all([
    Application.find({ internship: { $in: internshipIds } })
      .sort({ createdAt: -1 })
      .populate('student', 'name email')
      .populate('studentProfile', 'college degree skills resume')
      .populate('internship', 'title type'),
    Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(6),
  ]);

  const stageCounts = {
    Applied: 0,
    'Under Review': 0,
    Shortlisted: 0,
    Interview: 0,
    Selected: 0,
    Rejected: 0,
  };
  for (const app of applications) {
    if (stageCounts[app.status] !== undefined) {
      stageCounts[app.status] += 1;
    }
  }

  const funnelChart = Object.entries(stageCounts).map(([stage, count]) => ({
    stage,
    count,
  }));

  res.json({
    success: true,
    profile,
    stats: {
      totalPosts: internships.length,
      activePosts: internships.filter((i) => i.status === 'active').length,
      totalApplicants: applications.length,
      shortlistedCount: stageCounts.Shortlisted + stageCounts.Interview + stageCounts.Selected,
      selectedCount: stageCounts.Selected,
    },
    internships: internships.slice(0, 5),
    recentApplications: applications.slice(0, 6),
    funnelChart,
    notifications,
  });
});

module.exports = {
  getRecruiterProfile,
  updateRecruiterProfile,
  getRecruiterDashboard,
};
