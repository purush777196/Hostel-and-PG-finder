import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { handleUploadError } from '../src/middleware/handleUploadError.js';

const invokeErrorMiddleware = (err) => {
  let statusCode = null;
  let payload = null;
  let nextCalled = false;
  let nextArgs = [];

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

  const next = (...args) => {
    nextCalled = true;
    nextArgs = args;
  };

  handleUploadError(err, {}, res, next);
  return { statusCode, payload, nextCalled, nextArgs };
};

const createMulterError = (code, message = 'Multer error') => {
  const err = new Error(message);
  err.name = 'MulterError';
  err.code = code;
  return err;
};

describe('handleUploadError Middleware', () => {
  test('calls next() with no arguments when err is null', () => {
    const result = invokeErrorMiddleware(null);

    assert.equal(result.nextCalled, true);
    assert.equal(result.nextArgs.length, 0);
    assert.equal(result.statusCode, null);
    assert.equal(result.payload, null);
  });

  test('returns 400 for MulterError LIMIT_FILE_SIZE', () => {
    const result = invokeErrorMiddleware(createMulterError('LIMIT_FILE_SIZE'));

    assert.equal(result.nextCalled, false);
    assert.equal(result.statusCode, 400);
    assert.deepEqual(result.payload, {
      success: false,
      message: 'Uploaded file exceeds the maximum allowed size',
    });
  });

  for (const code of ['LIMIT_FILE_COUNT', 'LIMIT_UNEXPECTED_FILE']) {
    test(`returns 400 for MulterError ${code}`, () => {
      const result = invokeErrorMiddleware(createMulterError(code));

      assert.equal(result.nextCalled, false);
      assert.equal(result.statusCode, 400);
      assert.deepEqual(result.payload, {
        success: false,
        message: 'Too many files or unexpected upload field',
      });
    });
  }

  test('returns 400 for invalid file type errors', () => {
    const codeErr = new Error('Only JPEG, PNG, and WebP images are allowed');
    codeErr.code = 'INVALID_FILE_TYPE';
    const byCode = invokeErrorMiddleware(codeErr);

    assert.equal(byCode.nextCalled, false);
    assert.equal(byCode.statusCode, 400);
    assert.deepEqual(byCode.payload, {
      success: false,
      message: 'Only JPEG, PNG, and WebP images are allowed',
    });

    const msgErr = new Error('Unsupported file type');
    const byMessage = invokeErrorMiddleware(msgErr);

    assert.equal(byMessage.nextCalled, false);
    assert.equal(byMessage.statusCode, 400);
    assert.deepEqual(byMessage.payload, {
      success: false,
      message: 'Unsupported file type',
    });
  });

  test('forwards unrelated generic errors via next(err)', () => {
    const dbError = new Error('Database connection failed');
    const result = invokeErrorMiddleware(dbError);

    assert.equal(result.nextCalled, true);
    assert.equal(result.nextArgs.length, 1);
    assert.equal(result.nextArgs[0], dbError);
    assert.equal(result.statusCode, null);
    assert.equal(result.payload, null);
  });
});
