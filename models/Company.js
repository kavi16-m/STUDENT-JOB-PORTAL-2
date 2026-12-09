const mongoose = require('mongoose');

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: 120,
    },
    slug: {
      type: String,
      lowercase: true,
      trim: true,
      unique: true,
    },
    logo: {
      type: String,
      default: '',
    },
    website: {
      type: String,
      trim: true,
      default: '',
    },
    industry: {
      type: String,
      trim: true,
      default: 'Technology',
    },
    size: {
      type: String,
      enum: ['1-10', '11-50', '51-200', '201-1000', '1000+'],
      default: '51-200',
    },
    location: {
      type: String,
      trim: true,
      default: 'Bengaluru, India',
    },
    foundedYear: {
      type: Number,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    isVerified: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    collection: 'Companies',
  }
);

companySchema.index({ name: 'text', industry: 'text', location: 'text' });

companySchema.pre('validate', async function generateSlug() {
  if (this.name && !this.slug) {
    const base = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    this.slug = `${base}-${Date.now().toString(36).slice(-4)}`;
  }
});

module.exports = mongoose.model('Company', companySchema);
