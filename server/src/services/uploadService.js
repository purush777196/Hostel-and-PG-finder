import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
export const MAX_PROPERTY_IMAGES = 6;

export const isCloudinaryConfigured = () => {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
};

const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
};

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const error = new Error('Only JPEG, PNG, and WebP images are allowed.');
    error.statusCode = 400;
    cb(error, false);
  }
};

export const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_PROPERTY_IMAGES,
  },
  fileFilter,
});

/**
 * Express middleware wrapper around multer.array('images', 6)
 * Ensures Multer errors return HTTP 400 with descriptive messages.
 */
export const uploadPropertyImages = (req, res, next) => {
  upload.array('images', MAX_PROPERTY_IMAGES)(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        err.message = 'Each image must be 5MB or smaller.';
      } else if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        err.message = `You can upload at most ${MAX_PROPERTY_IMAGES} images.`;
      }
      err.statusCode = 400;
    } else if (!err.statusCode) {
      err.statusCode = 400;
    }

    return next(err);
  });
};

/**
 * Upload an image buffer to Cloudinary using upload_stream.
 * @param {Buffer} buffer
 * @param {string} [folder='hostel-pg-finder/properties']
 * @returns {Promise<{ url: string, publicId: string }>}
 */
export const uploadToCloudinary = async (buffer, folder = 'hostel-pg-finder/properties') => {
  if (!buffer || !Buffer.isBuffer(buffer)) {
    const error = new Error('Invalid image buffer provided for upload.');
    error.statusCode = 400;
    throw error;
  }

  if (!isCloudinaryConfigured()) {
    const error = new Error(
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server/.env to upload images.'
    );
    error.statusCode = 503;
    throw error;
  }

  configureCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
      },
      (error, result) => {
        if (error) {
          const uploadError = new Error(`Cloudinary upload failed: ${error.message}`);
          uploadError.statusCode = 502;
          return reject(uploadError);
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
};

/**
 * Delete an image from Cloudinary by publicId.
 * Gracefully skips if publicId is empty or Cloudinary env vars are missing.
 * @param {string} publicId
 * @returns {Promise<{ result: string }>}
 */
export const deleteFromCloudinary = async (publicId) => {
  if (!publicId) {
    return { result: 'skipped' };
  }

  if (!isCloudinaryConfigured()) {
    console.warn(
      `[UploadService] Cloudinary env vars missing; skipped deleting image "${publicId}".`
    );
    return { result: 'skipped' };
  }

  configureCloudinary();

  try {
    const res = await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    return res;
  } catch (error) {
    console.error(`[UploadService] Failed to delete Cloudinary image "${publicId}":`, error.message);
    return { result: 'error', message: error.message };
  }
};
