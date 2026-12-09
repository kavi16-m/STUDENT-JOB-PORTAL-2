const mongoose = require('mongoose');

const APPLICATION_STAGES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview',
  'Selected',
  'Rejected',
];

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: APPLICATION_STAGES,
      required: true,
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    internship: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Internship',
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    studentProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudentProfile',
      default: null,
    },
    coverLetter: {
      type: String,
      trim: true,
      maxlength: 2500,
      default: '',
    },
    resumeUrl: {
      type: String,
      required: [true, 'A resume PDF is required to apply'],
    },
    resumeName: {
      type: String,
      default: 'resume.pdf',
    },
    status: {
      type: String,
      enum: APPLICATION_STAGES,
      default: 'Applied',
      index: true,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    matchScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    recruiterNotes: {
      type: String,
      trim: true,
      default: '',
    },
    // Future-ready online interview scheduling
    interviewDetails: {
      scheduledAt: { type: Date, default: null },
      mode: { type: String, enum: ['Video Call', 'Phone', 'In-Person', ''], default: '' },
      meetingLink: { type: String, trim: true, default: '' },
      notes: { type: String, trim: true, default: '' },
    },
    // Future-ready certificate linkage once internship is completed
    certificateIssued: {
      issued: { type: Boolean, default: false },
      certificateId: { type: String, default: '' },
      issuedAt: { type: Date, default: null },
    },
  },
  {
    timestamps: true,
    collection: 'Applications',
  }
);

// Prevent duplicate applications by the same student to the same internship
applicationSchema.index({ internship: 1, student: 1 }, { unique: true });
applicationSchema.index({ student: 1, createdAt: -1 });
applicationSchema.index({ internship: 1, status: 1 });

applicationSchema.statics.STAGES = APPLICATION_STAGES;

module.exports = mongoose.model('Application', applicationSchema);
