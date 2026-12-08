import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { validateVerificationDoc } from '../src/middleware/validateVerificationDoc.js';

const invokeMiddleware = ({ body = {}, files, file } = {}) => {
  const req = { body };
  if (files !== undefined) req.files = files;
  if (file !== undefined) req.file = file;

  let statusCode = null;
  let payload = null;
  let nextCalled = false;

  const res = {
    status(code) {
      statusCode = code;
      return res;
    },
    json(data) {
      payload = data;
      return res;
    },
  };

  const next = () => {
    nextCalled = true;
  };

  validateVerificationDoc(req, res, next);
  return { statusCode, payload, nextCalled };
};

describe('validateVerificationDoc Middleware', () => {
  for (const docType of ['ownership_proof', 'id_proof', 'electricity_bill', 'other']) {
    test(`calls next() for valid docType "${docType}" with req.files`, () => {
      const result = invokeMiddleware({
        body: { docType },
        files: [{ originalname: 'doc.pdf' }],
      });

      assert.equal(result.nextCalled, true);
      assert.equal(result.statusCode, null);
      assert.equal(result.payload, null);
    });
  }

  test('calls next() for valid docType with single req.file', () => {
    const result = invokeMiddleware({
      body: { docType: 'ownership_proof' },
      file: { originalname: 'doc.pdf' },
    });

    assert.equal(result.nextCalled, true);
    assert.equal(result.statusCode, null);
    assert.equal(result.payload, null);
  });

  for (const invalidDocType of ['passport', '', undefined]) {
    test(`returns 400 and skips next() for invalid docType (${String(invalidDocType)})`, () => {
      const result = invokeMiddleware({
        body: invalidDocType === undefined ? {} : { docType: invalidDocType },
        files: [{ originalname: 'doc.pdf' }],
      });

      assert.equal(result.nextCalled, false);
      assert.equal(result.statusCode, 400);
      assert.equal(result.payload.success, false);
      assert.equal(result.payload.message, 'Invalid verification document payload');
      assert.ok(Array.isArray(result.payload.errors));
      assert.ok(result.payload.errors.some((err) => /docType/i.test(err)));
    });
  }

  test('returns 400 and skips next() when no files are uploaded', () => {
    const result = invokeMiddleware({
      body: { docType: 'id_proof' },
      files: [],
    });

    assert.equal(result.nextCalled, false);
    assert.equal(result.statusCode, 400);
    assert.equal(result.payload.success, false);
    assert.equal(result.payload.message, 'Invalid verification document payload');
    assert.ok(Array.isArray(result.payload.errors));
    assert.ok(result.payload.errors.some((err) => /file/i.test(err)));
  });
});
