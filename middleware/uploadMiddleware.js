const fs = require('fs');
const path = require('path');
const multer = require('multer');
const AppError = require('../utils/AppError');

const resumeUploadDir = path.resolve(__dirname, '..', 'uploads', 'resumes');
fs.mkdirSync(resumeUploadDir, { recursive: true });

const resumeStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, resumeUploadDir);
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .toLowerCase();
    cb(null, `${req.user?._id || 'user'}-${Date.now()}-${safeName}`);
  },
});

const pdfFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const isPdfMime = file.mimetype === 'application/pdf';
  if (ext !== '.pdf' || !isPdfMime) {
    return cb(new AppError('Only PDF files (.pdf) are allowed for resumes.', 400), false);
  }
  cb(null, true);
};

const uploadResume = multer({
  storage: resumeStorage,
  fileFilter: pdfFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
  },
});

module.exports = { uploadResume };
