const multer = require('multer');
const { configureCloudinary } = require('../config/cloudinary');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024, // 8MB per image
  },
});

function uploadToCloudinary(file, { folder }) {
  const cloudinary = configureCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        // Cloudinary generates the final format; we store it from the response.
      },
      (err, result) => {
        if (err) return reject(err);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          format: result.format,
          width: result.width,
          height: result.height,
        });
      },
    );

    stream.end(file.buffer);
  });
}

/**
 * Usage:
 *   uploadImages.singleOrArray middleware for multer
 *   then cloudinaryUploadImages to populate req.cloudinaryImages
 */
function imagesMulterMiddleware({ fieldName = 'images', maxCount = 12 } = {}) {
  // Expect: multipart/form-data field named `images` with multiple files
  return upload.array(fieldName, maxCount);
}

async function cloudinaryUploadImages(req, _res, next) {
  try {
    const files = req.files || [];
    if (!files.length) {
      req.cloudinaryImages = [];
      return next();
    }

    const folder = req.cloudinaryFolder || 'property_images';
    const uploaded = await Promise.all(files.map((f) => uploadToCloudinary(f, { folder })));
    req.cloudinaryImages = uploaded;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { imagesMulterMiddleware, cloudinaryUploadImages };

