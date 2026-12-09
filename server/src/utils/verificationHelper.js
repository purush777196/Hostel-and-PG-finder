export const REQUIRED_DOC_TYPES = ['ownership_proof', 'id_proof', 'address_proof'];

export const VERIFICATION_STATUSES = ['unverified', 'pending', 'verified', 'rejected'];

/**
 * Normalizes a verification status string to a canonical value, defaulting to 'unverified'.
 */
export const normalizeVerificationStatus = (status) => {
  if (typeof status !== 'string') {
    return 'unverified';
  }

  const normalized = status.trim().toLowerCase();
  return VERIFICATION_STATUSES.includes(normalized) ? normalized : 'unverified';
};

/**
 * Evaluates submitted, approved, and missing required verification documents.
 */
export const evaluateVerificationChecklist = (documents = []) => {
  if (!Array.isArray(documents)) {
    return {
      submittedTypes: [],
      missingTypes: [...REQUIRED_DOC_TYPES],
      approvedTypes: [],
      isComplete: false,
      isFullyVerified: false,
    };
  }

  const submittedSet = new Set();
  const approvedSet = new Set();

  for (const doc of documents) {
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
      continue;
    }

    const rawType = doc.type ?? doc.docType;
    const type = typeof rawType === 'string' ? rawType.trim().toLowerCase() : '';
    if (!REQUIRED_DOC_TYPES.includes(type)) {
      continue;
    }

    const docStatus =
      typeof doc.status === 'string' && doc.status.trim()
        ? doc.status.trim().toLowerCase()
        : 'pending';

    if (docStatus !== 'rejected') {
      submittedSet.add(type);
    }

    if (docStatus === 'verified' || docStatus === 'approved') {
      approvedSet.add(type);
    }
  }

  const submittedTypes = REQUIRED_DOC_TYPES.filter((type) => submittedSet.has(type));
  const approvedTypes = REQUIRED_DOC_TYPES.filter((type) => approvedSet.has(type));
  const missingTypes = REQUIRED_DOC_TYPES.filter((type) => !submittedSet.has(type));

  return {
    submittedTypes,
    missingTypes,
    approvedTypes,
    isComplete: missingTypes.length === 0,
    isFullyVerified: approvedTypes.length === REQUIRED_DOC_TYPES.length,
  };
};

/**
 * Returns the UI trust badge descriptor for a property based on verification status and docs.
 */
export const getTrustBadge = (property = {}) => {
  const status = normalizeVerificationStatus(property?.verificationStatus);
  const docs = Array.isArray(property?.verificationDocs) ? property.verificationDocs : [];

  if (status === 'verified') {
    return { level: 'verified', label: 'Verified PG', verified: true };
  }

  if (status === 'rejected') {
    return { level: 'rejected', label: 'Verification Rejected', verified: false };
  }

  if (status === 'pending' || evaluateVerificationChecklist(docs).submittedTypes.length > 0) {
    return { level: 'pending', label: 'Verification Pending', verified: false };
  }

  return { level: 'unverified', label: 'Unverified Listing', verified: false };
};
