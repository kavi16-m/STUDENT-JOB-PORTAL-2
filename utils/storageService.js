const fs = require('fs');
const path = require('path');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

/**
 * Storage abstraction supporting local disk storage (default) and Cloudinary
 * when STORAGE_DRIVER=cloudinary with valid credentials.
 */
const uploadResumeFile = async (file) => {
  if (!file) {
    throw new Error('No file provided for upload');
  }

  if (isCloudinaryConfigured()) {
    const result = await cloudinary.uploader.upload(file.path, {
      folder: 'campusconnect/resumes',
      resource_type: 'raw',
      use_filename: true,
      unique_filename: true,
    });
    // Clean up temporary local file after uploading to Cloudinary
    if (fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }
    return {
      url: result.secure_url,
      publicId: result.public_id,
      storageDriver: 'cloudinary',
      originalName: file.originalname,
      size: file.size,
      uploadedAt: new Date(),
    };
  }

  const relativePath = `/uploads/resumes/${path.basename(file.path)}`;
  return {
    url: relativePath,
    publicId: path.basename(file.path),
    storageDriver: 'local',
    originalName: file.originalname,
    size: file.size,
    uploadedAt: new Date(),
  };
};

const deleteStoredResume = async (resumeObj) => {
  if (!resumeObj || !resumeObj.publicId) return;
  try {
    if (resumeObj.storageDriver === 'cloudinary' && isCloudinaryConfigured()) {
      await cloudinary.uploader.destroy(resumeObj.publicId, { resource_type: 'raw' });
    } else {
      const localPath = path.resolve(__dirname, '..', 'uploads', 'resumes', resumeObj.publicId);
      if (fs.existsSync(localPath)) {
        fs.unlinkSync(localPath);
      }
    }
  } catch (err) {
    console.warn('Could not delete previous resume file:', err.message);
  }
};

module.exports = {
  uploadResumeFile,
  deleteStoredResume,
};
