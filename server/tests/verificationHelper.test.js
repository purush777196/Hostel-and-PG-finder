import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  REQUIRED_DOC_TYPES,
  normalizeVerificationStatus,
  evaluateVerificationChecklist,
  getTrustBadge,
} from '../src/utils/verificationHelper.js';

describe('verificationHelper Utility', () => {
  test('normalizeVerificationStatus normalizes valid statuses and defaults invalid inputs to unverified', () => {
    assert.equal(normalizeVerificationStatus('  VERIFIED '), 'verified');
    assert.equal(normalizeVerificationStatus('Pending'), 'pending');
    assert.equal(normalizeVerificationStatus('  REJECTED  '), 'rejected');
    assert.equal(normalizeVerificationStatus('unverified'), 'unverified');

    assert.equal(normalizeVerificationStatus('approved'), 'unverified');
    assert.equal(normalizeVerificationStatus(''), 'unverified');
    assert.equal(normalizeVerificationStatus(null), 'unverified');
    assert.equal(normalizeVerificationStatus(undefined), 'unverified');
    assert.equal(normalizeVerificationStatus(123), 'unverified');
  });

  test('evaluateVerificationChecklist handles empty and non-array inputs safely', () => {
    const emptyExpected = {
      submittedTypes: [],
      missingTypes: REQUIRED_DOC_TYPES,
      approvedTypes: [],
      isComplete: false,
      isFullyVerified: false,
    };

    assert.deepEqual(evaluateVerificationChecklist([]), emptyExpected);
    assert.deepEqual(evaluateVerificationChecklist(null), emptyExpected);
    assert.deepEqual(evaluateVerificationChecklist('invalid'), emptyExpected);
  });

  test('evaluateVerificationChecklist tracks partial, rejected, complete, and fully verified checklists', () => {
    const partial = evaluateVerificationChecklist([
      { type: 'OWNERSHIP_PROOF', status: 'verified' },
      { type: 'id_proof', status: 'rejected' },
      { type: 'other', status: 'pending' },
    ]);

    assert.deepEqual(partial, {
      submittedTypes: ['ownership_proof'],
      missingTypes: ['id_proof', 'address_proof'],
      approvedTypes: ['ownership_proof'],
      isComplete: false,
      isFullyVerified: false,
    });

    const completeNotVerified = evaluateVerificationChecklist([
      { type: 'ownership_proof', status: 'verified' },
      { type: 'id_proof', status: 'approved' },
      { type: 'address_proof', status: 'pending' },
    ]);

    assert.deepEqual(completeNotVerified, {
      submittedTypes: ['ownership_proof', 'id_proof', 'address_proof'],
      missingTypes: [],
      approvedTypes: ['ownership_proof', 'id_proof'],
      isComplete: true,
      isFullyVerified: false,
    });

    const fullyVerified = evaluateVerificationChecklist([
      { type: 'ownership_proof', status: 'verified' },
      { type: 'id_proof', status: 'approved' },
      { type: 'address_proof', status: 'verified' },
    ]);

    assert.deepEqual(fullyVerified, {
      submittedTypes: ['ownership_proof', 'id_proof', 'address_proof'],
      missingTypes: [],
      approvedTypes: ['ownership_proof', 'id_proof', 'address_proof'],
      isComplete: true,
      isFullyVerified: true,
    });
  });

  test('getTrustBadge returns the expected badge for verified, rejected, pending, and unverified states', () => {
    assert.deepEqual(getTrustBadge({ verificationStatus: 'verified' }), {
      level: 'verified',
      label: 'Verified PG',
      verified: true,
    });

    assert.deepEqual(getTrustBadge({ verificationStatus: 'rejected' }), {
      level: 'rejected',
      label: 'Verification Rejected',
      verified: false,
    });

    assert.deepEqual(getTrustBadge({ verificationStatus: 'pending' }), {
      level: 'pending',
      label: 'Verification Pending',
      verified: false,
    });

    assert.deepEqual(
      getTrustBadge({
        verificationStatus: 'unverified',
        verificationDocs: [{ type: 'id_proof', status: 'pending' }],
      }),
      {
        level: 'pending',
        label: 'Verification Pending',
        verified: false,
      }
    );

    assert.deepEqual(getTrustBadge({}), {
      level: 'unverified',
      label: 'Unverified Listing',
      verified: false,
    });
  });
});
