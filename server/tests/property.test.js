import { test, describe, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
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
  });

  test('POST /api/properties creates a new property for the authenticated owner', async () => {
    const response = await request(app)
      .post('/api/properties')
      .send(buildSamplePayload())
      .expect('Content-Type', /json/)
      .expect(201);

    assert.equal(response.body.success, true);
    assert.equal(response.body.data.name, 'Sunrise Scholar PG');
    assert.equal(response.body.data.ownerId, MOCK_OWNER_ID);
    assert.equal(response.body.data.isApproved, false);
    assert.equal(response.body.data.rooms.length, 2);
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

  test('PUT /api/properties/:id updates owned property and returns 403 for wrong owner', async () => {
    const owned = seedProperty({ name: 'Original Name', ownerId: MOCK_OWNER_ID });
    const foreign = seedProperty({ name: 'Foreign PG', ownerId: OTHER_OWNER_ID });

    const okRes = await request(app)
      .put(`/api/properties/${owned._id}`)
      .send({ name: 'Updated PG Name', amenities: ['Wi-Fi', 'AC'] })
      .expect(200);

    assert.equal(okRes.body.success, true);
    assert.equal(okRes.body.data.name, 'Updated PG Name');
    assert.deepEqual(okRes.body.data.amenities, ['Wi-Fi', 'AC']);

    const forbiddenRes = await request(app)
      .put(`/api/properties/${foreign._id}`)
      .send({ name: 'Hijacked Name' })
      .expect(403);

    assert.equal(forbiddenRes.body.success, false);
    assert.match(forbiddenRes.body.message, /do not own/i);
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
