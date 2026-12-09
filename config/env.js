const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const isProduction = process.env.NODE_ENV === 'production';

const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),

  mongodbUri: process.env.MONGODB_URI || (
    isProduction
      ? ''
      : 'mongodb://127.0.0.1:27017/campusconnect'
  ),

  jwtSecret: process.env.JWT_SECRET || (
    isProduction ? '' : 'dev_fallback_secret_do_not_use_in_prod'
  ),

  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

  storageDriver: process.env.STORAGE_DRIVER || 'local',

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },

  aiProvider: process.env.AI_PROVIDER || 'heuristic',
  aiApiKey: process.env.AI_API_KEY || '',
};

if (isProduction && (!config.mongodbUri || !config.jwtSecret)) {
  throw new Error('MONGODB_URI and JWT_SECRET must be configured in production.');
}

module.exports = config;