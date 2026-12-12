import { test, describe, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import { protect, authorize } from '../src/middleware/authMiddleware.js';

let mongoServer;

describe('Authentication & Authorization API', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'test_jwt_secret_key_for_auth_suite';
    process.env.JWT_EXPIRES_IN = '1d';

    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  const sampleStudent = {
    name: 'Aarav Sharma',
    email: 'aarav@example.com',
    password: 'Password123',
    phone: '+91 9876543210',
    role: 'student',
  };

  test('POST /api/auth/register should register a new student, hash password, and return JWT', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(sampleStudent)
      .expect('Content-Type', /json/)
      .expect(201);

    assert.equal(res.body.success, true);
    assert.ok(res.body.token, 'JWT token should be returned');
    assert.equal(res.body.user.email, sampleStudent.email);
    assert.equal(res.body.user.role, 'student');
    assert.equal(res.body.user.password, undefined, 'Password must not be returned');

    const dbUser = await User.findOne({ email: sampleStudent.email }).select('+password');
    assert.ok(dbUser);
    assert.notEqual(dbUser.password, sampleStudent.password, 'Password must be hashed in DB');
  });

  test('POST /api/auth/register should prevent self-assigning admin role', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...sampleStudent, email: 'wannabe-admin@example.com', role: 'admin' })
      .expect('Content-Type', /json/)
      .expect(403);

    assert.equal(res.body.success, false);
    assert.match(res.body.message, /admin/i);

    const dbUser = await User.findOne({ email: 'wannabe-admin@example.com' });
    assert.equal(dbUser, null);
  });

  test('POST /api/auth/register should reject duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(sampleStudent).expect(201);

    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...sampleStudent, email: 'AARAV@EXAMPLE.COM' })
      .expect('Content-Type', /json/)
      .expect(409);

    assert.equal(res.body.success, false);
    assert.match(res.body.message, /already exists/i);
  });

  test('POST /api/auth/login should authenticate valid credentials and return JWT', async () => {
    await request(app).post('/api/auth/register').send(sampleStudent).expect(201);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: sampleStudent.email, password: sampleStudent.password })
      .expect('Content-Type', /json/)
      .expect(200);

    assert.equal(res.body.success, true);
    assert.ok(res.body.token);
    assert.equal(res.body.user.email, sampleStudent.email);
    assert.equal(res.body.user.password, undefined);
  });

  test('POST /api/auth/login should reject invalid credentials with 401', async () => {
    await request(app).post('/api/auth/register').send(sampleStudent).expect(201);

    const wrongPasswordRes = await request(app)
      .post('/api/auth/login')
      .send({ email: sampleStudent.email, password: 'WrongPassword123' })
      .expect(401);

    assert.equal(wrongPasswordRes.body.success, false);

    const unknownEmailRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'missing@example.com', password: sampleStudent.password })
      .expect(401);

    assert.equal(unknownEmailRes.body.success, false);
  });

  test('GET /api/auth/me should deny unauthenticated requests and allow valid Bearer token', async () => {
    await request(app).get('/api/auth/me').expect(401);

    await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token')
      .expect(401);

    const registerRes = await request(app)
      .post('/api/auth/register')
      .send(sampleStudent)
      .expect(201);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${registerRes.body.token}`)
      .expect(200);

    assert.equal(meRes.body.success, true);
    assert.equal(meRes.body.user.email, sampleStudent.email);
    assert.equal(meRes.body.user.password, undefined);
  });

  test('PUT /api/auth/profile should update allowed fields and change password after verifying current password', async () => {
    const registerRes = await request(app)
      .post('/api/auth/register')
      .send(sampleStudent)
      .expect(201);
    const { token } = registerRes.body;

    // Reject wrong currentPassword
    await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'WrongPassword', newPassword: 'NewPassword123' })
      .expect(401);

    // Update name, phone, and password
    const updateRes = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Aarav Updated',
        phone: '+91 9000011111',
        currentPassword: sampleStudent.password,
        newPassword: 'NewPassword123',
      })
      .expect(200);

    assert.equal(updateRes.body.success, true);
    assert.equal(updateRes.body.user.name, 'Aarav Updated');
    assert.equal(updateRes.body.user.phone, '+91 9000011111');

    // Verify new password works on login
    await request(app)
      .post('/api/auth/login')
      .send({ email: sampleStudent.email, password: 'NewPassword123' })
      .expect(200);
  });

  test('POST /api/auth/logout should succeed for authenticated user', async () => {
    const registerRes = await request(app)
      .post('/api/auth/register')
      .send(sampleStudent)
      .expect(201);

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${registerRes.body.token}`)
      .expect(200);

    assert.equal(logoutRes.body.success, true);
  });

  test('authorize(...roles) should allow matching roles and reject unauthorized roles with 403', async () => {
    const testApp = express();
    testApp.get('/owner-only', protect, authorize('owner', 'admin'), (req, res) => {
      res.status(200).json({ success: true, role: req.user.role });
    });

    const studentRes = await request(app)
      .post('/api/auth/register')
      .send(sampleStudent)
      .expect(201);

    await request(testApp)
      .get('/owner-only')
      .set('Authorization', `Bearer ${studentRes.body.token}`)
      .expect(403);

    const ownerRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Owner User',
        email: 'owner@example.com',
        password: 'Password123',
        phone: '+91 9111122222',
        role: 'owner',
      })
      .expect(201);

    const allowedRes = await request(testApp)
      .get('/owner-only')
      .set('Authorization', `Bearer ${ownerRes.body.token}`)
      .expect(200);

    assert.equal(allowedRes.body.role, 'owner');
  });
});
