const ALLOWED_DOC_TYPES = ['ownership_proof', 'id_proof', 'electricity_bill', 'other'];

/**
 * Validates verification document upload payloads and attached files.
 */
export const validateVerificationDoc = (req, res, next) => {
  const { docType } = req.body || {};
  const errors = [];

  if (!ALLOWED_DOC_TYPES.includes(docType)) {
    errors.push(
      'docType must be one of: ownership_proof, id_proof, electricity_bill, other'
    );
  }

  const hasFile =
    (Array.isArray(req.files) && req.files.length > 0) || Boolean(req.file);
  if (!hasFile) {
    errors.push('At least one verification document file is required');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid verification document payload',
      errors,
    });
  }

  return next();
};

export default validateVerificationDoc;
