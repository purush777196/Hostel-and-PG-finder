import { test, describe, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import mongoose from 'mongoose';
import request from 'supertest';
import { v2 as cloudinary } from 'cloudinary';
import app from '../src/app.js';
import Property from '../src/models/Property.js';

const MOCK_OWNER_ID = '65f000000000000000000001';
const OTHER_OWNER_ID = '65f000000000000000000002';

const buildSamplePayload = (overrides = {}) => ({
  name: 'Sunrise Scholar PG',
  description: 'Clean and quiet PG near university campus with home-style meals.',
  genderType: 'boys',
  location: {
    address: '42 MG Road, Koramangala',
    city: 'Bengaluru',
    locality: 'Koramangala',
    pincode: '560034',
    coordinates: { lat: 12.9352, lng: 77.6245 },
  },
  rooms: [
    {
      sharingType: '2-sharing',
      monthlyRent: 9500,
      securityDeposit: 15000,
      totalBeds: 10,
      availableBeds: 4,
    },
    {
      sharingType: '1-sharing',
      monthlyRent: 14000,
      securityDeposit: 20000,
      totalBeds: 4,
      availableBeds: 2,
    },
  ],
  amenities: ['Wi-Fi', 'Food', 'Laundry', 'CCTV'],
  houseRules: ['No smoking indoors', 'Gate closes at 11 PM'],
  ...overrides,
});

describe('Property API Endpoints (/api/properties)', () => {
  let store;
  let originalEnv;

  const wrapDoc = (doc) => {
    doc.save = async function saveMock() {
      const validationError = doc.validateSync();
      if (validationError) throw validationError;
      doc.updatedAt = new Date();
      const idx = store.findIndex((item) => item._id.toString() === doc._id.toString());
      if (idx >= 0) {
        store[idx] = doc;
      } else {
        store.push(doc);
      }
      return doc;
    };

    doc.deleteOne = async function deleteOneMock() {
      store = store.filter((item) => item._id.toString() !== doc._id.toString());
      return { deletedCount: 1 };
    };

    return doc;
  };

  const seedProperty = (overrides = {}) => {
    const doc = new Property({
      ownerId: MOCK_OWNER_ID,
      ...buildSamplePayload(),
      ...overrides,
    });
    const now = overrides.createdAt || new Date();
    doc.createdAt = now;
    doc.updatedAt = now;
    wrapDoc(doc);
    store.push(doc);
    return doc;
  };

  beforeEach(() => {
    store = [];
    originalEnv = {
      CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
      CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
      CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
    };

    mock.method(Property, 'create', async (data) => {
      const doc = new Property(data);
      const validationError = doc.validateSync();
      if (validationError) throw validationError;
      const now = new Date();
      doc.createdAt = now;
      doc.updatedAt = now;
      wrapDoc(doc);
      store.push(doc);
      return doc;
    });

    mock.method(Property, 'find', (query = {}) => {
      const matches = store.filter((doc) => {
        if (query.ownerId && doc.ownerId.toString() !== query.ownerId.toString()) {
          return false;
        }
        return true;
      });
      return {
        sort(sortSpec = {}) {
          if (sortSpec.createdAt === -1) {
            return [...matches].sort(
              (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
          }
          return matches;
        },
      };
    });

    mock.method(Property, 'findById', async (id) => {
      const found = store.find((doc) => doc._id.toString() === String(id));
      return found || null;
    });
  });

  afterEach(() => {
    mock.restoreAll();
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  test('POST /api/properties creates a new property with foodMenu and nearbyLandmarks', async () => {
    const payload = buildSamplePayload({
      foodMenu: [
        { day: 'Mon', breakfast: 'Idli Vada', lunch: 'Dal Rice', dinner: 'Chapati Curry' },
      ],
      nearbyLandmarks: [
        { name: 'Christ University', category: 'college', distanceKm: 1.2 },
        { name: 'Koramangala Bus Depot', category: 'bus_stop', distanceKm: 0.4 },
      ],
    });

    const response = await request(app)
      .post('/api/properties')
      .send(payload)
      .expect('Content-Type', /json/)
      .expect(201);

    assert.equal(response.body.success, true);
    assert.equal(response.body.data.name, 'Sunrise Scholar PG');
    assert.equal(response.body.data.ownerId, MOCK_OWNER_ID);
    assert.equal(response.body.data.status, 'active');
    assert.equal(response.body.data.isApproved, false);
    assert.equal(response.body.data.rooms.length, 2);
    assert.equal(response.body.data.foodMenu.length, 1);
    assert.equal(response.body.data.nearbyLandmarks.length, 2);
  });

  test('POST /api/properties allows saving incomplete draft and rejects activating incomplete draft', async () => {
    const draftRes = await request(app)
      .post('/api/properties')
      .send({
        name: 'Draft Horizon Hostel',
        status: 'draft',
      })
      .expect(201);

    assert.equal(draftRes.body.success, true);
    assert.equal(draftRes.body.data.status, 'draft');
    assert.equal(draftRes.body.data.name, 'Draft Horizon Hostel');

    const activateRes = await request(app)
      .patch(`/api/properties/${draftRes.body.data._id}/status`)
      .send({ status: 'active' })
      .expect(400);

    assert.equal(activateRes.body.success, false);
  });

  test('GET /api/properties/my-listings returns only the owner listings sorted newest first', async () => {
    seedProperty({
      name: 'Older PG',
      ownerId: MOCK_OWNER_ID,
      createdAt: new Date('2026-01-01T10:00:00Z'),
    });
    seedProperty({
      name: 'Other Owner PG',
      ownerId: OTHER_OWNER_ID,
      createdAt: new Date('2026-02-01T10:00:00Z'),
    });
    seedProperty({
      name: 'Newer PG',
      ownerId: MOCK_OWNER_ID,
      createdAt: new Date('2026-03-01T10:00:00Z'),
    });

    const response = await request(app)
      .get('/api/properties/my-listings')
      .expect('Content-Type', /json/)
      .expect(200);

    assert.equal(response.body.success, true);
    assert.equal(response.body.count, 2);
    assert.deepEqual(
      response.body.data.map((p) => p.name),
      ['Newer PG', 'Older PG']
    );
  });

  test('GET /api/properties/analytics computes status counts, occupancy rate, and monthly revenue', async () => {
    // Active property: 2-sharing (6 occupied * 9500 = 57000) + 1-sharing (2 occupied * 14000 = 28000) = 85000
    seedProperty({
      name: 'Active PG',
      status: 'active',
      ownerId: MOCK_OWNER_ID,
    });
    // Paused property: 4 total, 1 available => 3 occupied * 8000 = 24000
    seedProperty({
      name: 'Paused PG',
      status: 'paused',
      ownerId: MOCK_OWNER_ID,
      rooms: [
        {
          sharingType: '3-sharing',
          monthlyRent: 8000,
          securityDeposit: 10000,
          totalBeds: 4,
          availableBeds: 1,
        },
      ],
    });
    // Draft property: no rooms yet
    seedProperty({
      name: 'Draft PG',
      status: 'draft',
      ownerId: MOCK_OWNER_ID,
      rooms: [],
    });
    // Foreign owner property (must be excluded)
    seedProperty({
      name: 'Other Owner PG',
      status: 'active',
      ownerId: OTHER_OWNER_ID,
    });

    const res = await request(app)
      .get('/api/properties/analytics')
      .expect('Content-Type', /json/)
      .expect(200);

    assert.equal(res.body.success, true);
    assert.equal(res.body.data.totalProperties, 3);
    assert.equal(res.body.data.activeListings, 1);
    assert.equal(res.body.data.pausedListings, 1);
    assert.equal(res.body.data.draftListings, 1);
    assert.equal(res.body.data.totalBeds, 18); // 10 + 4 + 4
    assert.equal(res.body.data.occupiedBeds, 11); // 6 + 2 + 3
    assert.equal(res.body.data.occupancyRate, 61.1);
    assert.equal(res.body.data.estimatedMonthlyRevenue, 109000);
    assert.equal(res.body.data.properties.length, 3);
  });

  test('PUT /api/properties/:id updates owned property, image cover/order, and returns 403 for wrong owner', async () => {
    const owned = seedProperty({
      name: 'Original Name',
      ownerId: MOCK_OWNER_ID,
      images: [
        { url: 'https://example.com/1.jpg', publicId: 'img_1', isCover: true, order: 0 },
        { url: 'https://example.com/2.jpg', publicId: 'img_2', isCover: false, order: 1 },
      ],
    });
    const foreign = seedProperty({ name: 'Foreign PG', ownerId: OTHER_OWNER_ID });

    const okRes = await request(app)
      .put(`/api/properties/${owned._id}`)
      .send({
        name: 'Updated PG Name',
        amenities: ['Wi-Fi', 'AC'],
        existingImages: [
          { url: 'https://example.com/2.jpg', publicId: 'img_2', isCover: true, order: 0 },
          { url: 'https://example.com/1.jpg', publicId: 'img_1', isCover: false, order: 1 },
        ],
      })
      .expect(200);

    assert.equal(okRes.body.success, true);
    assert.equal(okRes.body.data.name, 'Updated PG Name');
    assert.deepEqual(okRes.body.data.amenities, ['Wi-Fi', 'AC']);
    assert.equal(okRes.body.data.images[0].publicId, 'img_2');
    assert.equal(okRes.body.data.images[0].isCover, true);
    assert.equal(okRes.body.data.images[1].isCover, false);

    const forbiddenRes = await request(app)
      .put(`/api/properties/${foreign._id}`)
      .send({ name: 'Hijacked Name' })
      .expect(403);

    assert.equal(forbiddenRes.body.success, false);
    assert.match(forbiddenRes.body.message, /do not own/i);
  });

  test('PATCH /api/properties/:id/status toggles status and enforces validation and ownership', async () => {
    const owned = seedProperty({ ownerId: MOCK_OWNER_ID, status: 'active' });
    const foreign = seedProperty({ ownerId: OTHER_OWNER_ID, status: 'active' });

    const pausedRes = await request(app)
      .patch(`/api/properties/${owned._id}/status`)
      .send({ status: 'paused' })
      .expect(200);
    assert.equal(pausedRes.body.data.status, 'paused');

    const invalidRes = await request(app)
      .patch(`/api/properties/${owned._id}/status`)
      .send({ status: 'archived' })
      .expect(400);
    assert.equal(invalidRes.body.success, false);

    await request(app)
      .patch(`/api/properties/${foreign._id}/status`)
      .send({ status: 'paused' })
      .expect(403);
  });

  test('PATCH /api/properties/:id/beds updates availableBeds and rejects availableBeds > totalBeds', async () => {
    const owned = seedProperty({ ownerId: MOCK_OWNER_ID });

    const okRes = await request(app)
      .patch(`/api/properties/${owned._id}/beds`)
      .send({ sharingType: '2-sharing', availableBeds: 7 })
      .expect(200);

    const updatedRoom = okRes.body.data.rooms.find((r) => r.sharingType === '2-sharing');
    assert.equal(updatedRoom.availableBeds, 7);

    const badRes = await request(app)
      .patch(`/api/properties/${owned._id}/beds`)
      .send({ sharingType: '2-sharing', availableBeds: 99 })
      .expect(400);

    assert.equal(badRes.body.success, false);
    assert.match(badRes.body.message, /cannot exceed totalBeds/i);
  });

  test('POST & DELETE /api/properties/:id/verification-docs uploads and removes verification documents', async () => {
    process.env.CLOUDINARY_CLOUD_NAME = 'test_cloud';
    process.env.CLOUDINARY_API_KEY = 'test_key';
    process.env.CLOUDINARY_API_SECRET = 'test_secret';

    let uploadCounter = 0;
    mock.method(cloudinary.uploader, 'upload_stream', (_options, callback) => {
      const stream = new PassThrough();
      stream.on('finish', () => {
        uploadCounter += 1;
        callback(null, {
          secure_url: `https://res.cloudinary.com/test/raw/upload/doc_${uploadCounter}.pdf`,
          public_id: `hostel-pg-finder/verification-docs/doc_${uploadCounter}`,
        });
      });
      return stream;
    });
    mock.method(cloudinary.uploader, 'destroy', async () => ({ result: 'ok' }));

    const owned = seedProperty({ ownerId: MOCK_OWNER_ID });
    const foreign = seedProperty({ ownerId: OTHER_OWNER_ID });

    // Reject upload with no files
    await request(app)
      .post(`/api/properties/${owned._id}/verification-docs`)
      .expect(400);

    // Reject unsupported file type
    await request(app)
      .post(`/api/properties/${owned._id}/verification-docs`)
      .attach('docs', Buffer.from('plain text'), {
        filename: 'notes.txt',
        contentType: 'text/plain',
      })
      .expect(400);

    // Upload valid PDF verification doc
    const uploadRes = await request(app)
      .post(`/api/properties/${owned._id}/verification-docs`)
      .field('docType', 'ownership_proof')
      .attach('docs', Buffer.from('%PDF-1.4 mock pdf'), {
        filename: 'deed.pdf',
        contentType: 'application/pdf',
      })
      .expect(201);

    assert.equal(uploadRes.body.success, true);
    assert.equal(uploadRes.body.data.verificationDocs.length, 1);
    assert.equal(uploadRes.body.data.verificationDocs[0].docType, 'ownership_proof');
    const docId = uploadRes.body.data.verificationDocs[0]._id;

    // Wrong owner cannot delete doc
    await request(app)
      .delete(`/api/properties/${foreign._id}/verification-docs/${docId}`)
      .expect(403);

    // Owner can delete doc
    const delDocRes = await request(app)
      .delete(`/api/properties/${owned._id}/verification-docs/${docId}`)
      .expect(200);

    assert.equal(delDocRes.body.success, true);
    assert.equal(delDocRes.body.data.verificationDocs.length, 0);
  });

  test('DELETE /api/properties/:id deletes owned property and enforces ownership', async () => {
    const owned = seedProperty({ ownerId: MOCK_OWNER_ID });
    const foreign = seedProperty({ ownerId: OTHER_OWNER_ID });

    const forbiddenRes = await request(app)
      .delete(`/api/properties/${foreign._id}`)
      .expect(403);
    assert.equal(forbiddenRes.body.success, false);

    const delRes = await request(app)
      .delete(`/api/properties/${owned._id}`)
      .expect(200);
    assert.equal(delRes.body.success, true);

    await request(app)
      .get(`/api/properties/${owned._id}`)
      .expect(404);
  });

  test('GET /api/properties/:id returns 404 for unknown ObjectId', async () => {
    const randomId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .get(`/api/properties/${randomId}`)
      .expect(404);

    assert.equal(res.body.success, false);
  });
});
