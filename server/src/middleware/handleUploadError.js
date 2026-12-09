const MULTER_ERROR_MESSAGES = {
  LIMIT_FILE_SIZE: 'Uploaded file exceeds the maximum allowed size',
  LIMIT_FILE_COUNT: 'Too many files or unexpected upload field',
  LIMIT_UNEXPECTED_FILE: 'Too many files or unexpected upload field',
};

const INVALID_FILE_TYPE_PATTERN = /invalid file type|unsupported file/i;

/**
 * Express error-handling middleware for Multer and file-type upload errors.
 */
export const handleUploadError = (err, req, res, next) => {
  if (!err) {
    return next();
  }

  if (err.name === 'MulterError') {
    const message = Object.hasOwn(MULTER_ERROR_MESSAGES, err.code)
      ? MULTER_ERROR_MESSAGES[err.code]
      : err.message || 'File upload error';

    return res.status(400).json({
      success: false,
      message,
    });
  }

  if (
    err.code === 'INVALID_FILE_TYPE' ||
    INVALID_FILE_TYPE_PATTERN.test(err.message || '')
  ) {
    return res.status(400).json({
      success: false,
      message: err.message || 'Unsupported file type',
    });
  }

  return next(err);
};

export default handleUploadError;
