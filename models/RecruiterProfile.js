const mongoose = require('mongoose');

const recruiterProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    designation: {
      type: String,
      trim: true,
      default: 'Talent Acquisition Specialist',
    },
    department: {
      type: String,
      trim: true,
      default: 'Human Resources',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    isApproved: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'RecruiterProfiles',
  }
);

module.exports = mongoose.model('RecruiterProfile', recruiterProfileSchema);
