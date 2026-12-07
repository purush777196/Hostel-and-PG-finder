import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';

const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_DOC_MIME_TYPES = [...ALLOWED_IMAGE_MIME_TYPES, 'application/pdf'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
export const MAX_PROPERTY_IMAGES = 6;
export const MAX_VERIFICATION_DOCS = 3;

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

const createFileFilter = (allowedMimeTypes, invalidMessage) => (req, file, cb) => {
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const error = new Error(invalidMessage);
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
  fileFilter: createFileFilter(
    ALLOWED_IMAGE_MIME_TYPES,
    'Only JPEG, PNG, and WebP images are allowed.'
  ),
});

export const uploadDocsMulter = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_VERIFICATION_DOCS,
  },
  fileFilter: createFileFilter(
    ALLOWED_DOC_MIME_TYPES,
    'Only JPEG, PNG, WebP images and PDF documents are allowed.'
  ),
});

const wrapMulterArray = (multerInstance, fieldName, maxCount, label) => (req, res, next) => {
  multerInstance.array(fieldName, maxCount)(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        err.message = `Each ${label} must be 5MB or smaller.`;
      } else if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        err.message = `You can upload at most ${maxCount} ${label}s.`;
      }
      err.statusCode = 400;
    } else if (!err.statusCode) {
      err.statusCode = 400;
    }

    return next(err);
  });
};

/**
 * Express middleware wrapper around multer.array('images', 6)
 * Ensures Multer errors return HTTP 400 with descriptive messages.
 */
export const uploadPropertyImages = wrapMulterArray(
  upload,
  'images',
  MAX_PROPERTY_IMAGES,
  'image'
);

/**
 * Express middleware wrapper around multer.array('docs', 3)
 * Accepts JPEG, PNG, WebP, and PDF up to 5MB each.
 */
export const uploadVerificationDocs = wrapMulterArray(
  uploadDocsMulter,
  'docs',
  MAX_VERIFICATION_DOCS,
  'verification document'
);

/**
 * Upload a file buffer to Cloudinary using upload_stream.
 * @param {Buffer} buffer
 * @param {string} [folder='hostel-pg-finder/properties']
 * @param {'image'|'raw'|'auto'} [resourceType='image']
 * @returns {Promise<{ url: string, publicId: string }>}
 */
export const uploadToCloudinary = async (
  buffer,
  folder = 'hostel-pg-finder/properties',
  resourceType = 'image'
) => {
  if (!buffer || !Buffer.isBuffer(buffer)) {
    const error = new Error('Invalid file buffer provided for upload.');
    error.statusCode = 400;
    throw error;
  }

  if (!isCloudinaryConfigured()) {
    const error = new Error(
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server/.env to upload files.'
    );
    error.statusCode = 503;
    throw error;
  }

  configureCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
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
 * Delete a file from Cloudinary by publicId.
 * Gracefully skips if publicId is empty or Cloudinary env vars are missing.
 * @param {string} publicId
 * @param {'image'|'raw'|'auto'} [resourceType='image']
 * @returns {Promise<{ result: string }>}
 */
export const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  if (!publicId) {
    return { result: 'skipped' };
  }

  if (!isCloudinaryConfigured()) {
    console.warn(
      `[UploadService] Cloudinary env vars missing; skipped deleting asset "${publicId}".`
    );
    return { result: 'skipped' };
  }

  configureCloudinary();

  try {
    const res = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
    return res;
  } catch (error) {
    console.error(`[UploadService] Failed to delete Cloudinary asset "${publicId}":`, error.message);
    return { result: 'error', message: error.message };
  }
};
