const mongoose = require('mongoose');

const savedInternshipSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    internship: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Internship',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'SavedInternships',
  }
);

savedInternshipSchema.index({ student: 1, internship: 1 }, { unique: true });

module.exports = mongoose.model('SavedInternship', savedInternshipSchema);
