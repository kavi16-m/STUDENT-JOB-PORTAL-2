const mongoose = require('mongoose');

const internshipSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Opportunity title is required'],
      trim: true,
      maxlength: 140,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Company reference is required'],
      index: true,
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: 5000,
    },
    responsibilities: [{ type: String, trim: true }],
    requirements: [{ type: String, trim: true }],
    skillsRequired: [{ type: String, trim: true }],
    type: {
      type: String,
      enum: ['Internship', 'Full-Time', 'Part-Time', 'Contract'],
      default: 'Internship',
      index: true,
    },
    workMode: {
      type: String,
      enum: ['Remote', 'On-site', 'Hybrid'],
      default: 'Hybrid',
      index: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    stipend: {
      min: { type: Number, default: 0, min: 0 },
      max: { type: Number, default: 0, min: 0 },
      currency: { type: String, default: 'INR' },
      period: { type: String, enum: ['month', 'year', 'total'], default: 'month' },
    },
    duration: {
      type: String,
      trim: true,
      default: '3 Months',
    },
    experienceLevel: {
      type: String,
      enum: ['Fresher', '0-1 Years', '1-2 Years', '2+ Years'],
      default: 'Fresher',
      index: true,
    },
    openings: {
      type: Number,
      default: 1,
      min: 1,
    },
    deadline: {
      type: Date,
      required: [true, 'Application deadline is required'],
      index: true,
    },
    status: {
      type: String,
      enum: ['active', 'expired', 'closed', 'draft'],
      default: 'active',
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    applicantsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    collection: 'Internships',
  }
);

internshipSchema.index({ title: 'text', description: 'text', location: 'text', skillsRequired: 'text' });
internshipSchema.index({ status: 1, createdAt: -1 });
internshipSchema.index({ 'stipend.min': 1, 'stipend.max': 1 });

module.exports = mongoose.model('Internship', internshipSchema);
