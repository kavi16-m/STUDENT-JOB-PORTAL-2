const { v2: cloudinary } = require('cloudinary');
const config = require('./env');

/**
 * Configures Cloudinary when STORAGE_DRIVER=cloudinary and credentials are present.
 * Falls back cleanly to local Multer disk storage during local development.
 */
const isCloudinaryConfigured = () =>
  config.storageDriver === 'cloudinary' &&
  Boolean(config.cloudinary.cloudName && config.cloudinary.apiKey && config.cloudinary.apiSecret);

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
  });
}

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
};
