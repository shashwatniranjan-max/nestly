const cloudinary = require('cloudinary').v2;
const { requireEnv } = require('./env');

function configureCloudinary() {
  const cloud_name = requireEnv('CLOUDINARY_CLOUD_NAME');
  const api_key = requireEnv('CLOUDINARY_API_KEY');
  const api_secret = requireEnv('CLOUDINARY_API_SECRET');

  cloudinary.config({
    cloud_name,
    api_key,
    api_secret,
  });

  return cloudinary;
}

module.exports = { configureCloudinary };

