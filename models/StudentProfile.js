const mongoose = require('mongoose');

const educationSchema = new mongoose.Schema(
  {
    institution: { type: String, required: true, trim: true },
    degree: { type: String, required: true, trim: true },
    fieldOfStudy: { type: String, trim: true, default: '' },
    startYear: { type: Number },
    endYear: { type: Number },
    grade: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    techStack: [{ type: String, trim: true }],
    liveUrl: { type: String, trim: true, default: '' },
    repoUrl: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const certificationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    issuer: { type: String, required: true, trim: true },
    issueDate: { type: String, trim: true, default: '' },
    credentialUrl: { type: String, trim: true, default: '' },
    // Future-ready flag for verified internship certificates issued on CampusConnect
    isPlatformCertificate: { type: Boolean, default: false },
  },
  { _id: true }
);

const studentProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    headline: { type: String, trim: true, maxlength: 140, default: '' },
    bio: { type: String, trim: true, maxlength: 1000, default: '' },
    phone: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    college: { type: String, trim: true, default: '' },
    degree: { type: String, trim: true, default: '' },
    graduationYear: { type: Number },
    cgpa: { type: Number, min: 0, max: 10 },
    education: [educationSchema],
    skills: [{ type: String, trim: true }],
    projects: [projectSchema],
    certifications: [certificationSchema],
    resume: {
      url: { type: String, default: '' },
      originalName: { type: String, default: '' },
      publicId: { type: String, default: '' },
      storageDriver: { type: String, enum: ['local', 'cloudinary'], default: 'local' },
      size: { type: Number, default: 0 },
      uploadedAt: { type: Date, default: null },
    },
    socialLinks: {
      github: { type: String, trim: true, default: '' },
      linkedin: { type: String, trim: true, default: '' },
      portfolio: { type: String, trim: true, default: '' },
    },
    profileCompletion: {
      type: Number,
      default: 15,
      min: 0,
      max: 100,
    },
    // Future-ready fields for student performance & AI resume scoring
    performanceMetrics: {
      resumeScore: { type: Number, default: 0 },
      interviewReadiness: { type: Number, default: 0 },
      lastAnalyzedAt: { type: Date, default: null },
    },
  },
  {
    timestamps: true,
    collection: 'StudentProfiles',
  }
);

studentProfileSchema.index({ skills: 1 });
studentProfileSchema.index({ college: 1 });

/**
 * Computes profile completion percentage across 8 key career sections.
 */
studentProfileSchema.methods.computeCompletion = function computeCompletion() {
  let score = 10; // Base account created
  if (this.headline && this.bio) score += 10;
  if (this.phone && this.location) score += 10;
  if (this.college && this.degree) score += 15;
  if (Array.isArray(this.education) && this.education.length > 0) score += 10;
  if (Array.isArray(this.skills) && this.skills.length >= 3) score += 15;
  if (Array.isArray(this.projects) && this.projects.length > 0) score += 10;
  if (Array.isArray(this.certifications) && this.certifications.length > 0) score += 5;
  if (this.resume && this.resume.url) score += 15;
  return Math.min(100, score);
};

studentProfileSchema.pre('save', async function updateCompletion() {
  this.profileCompletion = this.computeCompletion();
});

module.exports = mongoose.model('StudentProfile', studentProfileSchema);
