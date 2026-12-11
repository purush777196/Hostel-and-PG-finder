import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import express from 'express';
import pgOperationsRoutes from '../src/routes/pgOperationsRoutes.js';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Lease from '../src/models/Lease.js';
import RentInvoice from '../src/models/RentInvoice.js';
import MaintenanceTicket from '../src/models/MaintenanceTicket.js';
import Housekeeping from '../src/models/Housekeeping.js';
import MessAttendance from '../src/models/MessAttendance.js';
import LaundrySlot from '../src/models/LaundrySlot.js';
import Parcel from '../src/models/Parcel.js';
import Outpass from '../src/models/Outpass.js';
import NightRollCall from '../src/models/NightRollCall.js';
import ParkingPermit from '../src/models/ParkingPermit.js';
import ApplianceRental from '../src/models/ApplianceRental.js';
import WifiDevice from '../src/models/WifiDevice.js';
import EmergencyContact from '../src/models/EmergencyContact.js';
import SosAlert from '../src/models/SosAlert.js';
import RoomTransfer from '../src/models/RoomTransfer.js';
import Property from '../src/models/Property.js';

let mongoServer;
let app;
let testTenantId;
let testPropertyId;
let testRoomId;
let testLeaseId;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);

  app = express();
  app.use(express.json());
  app.use('/api/operations', pgOperationsRoutes);

  // Create test IDs
  testTenantId = new mongoose.Types.ObjectId().toString();
  testPropertyId = new mongoose.Types.ObjectId().toString();
  testRoomId = 'room-101';
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  await Promise.all([
    Lease.deleteMany({}),
    RentInvoice.deleteMany({}),
    MaintenanceTicket.deleteMany({}),
    Housekeeping.deleteMany({}),
    MessAttendance.deleteMany({}),
    LaundrySlot.deleteMany({}),
    Parcel.deleteMany({}),
    Outpass.deleteMany({}),
    NightRollCall.deleteMany({}),
    ParkingPermit.deleteMany({}),
    ApplianceRental.deleteMany({}),
    WifiDevice.deleteMany({}),
    EmergencyContact.deleteMany({}),
    SosAlert.deleteMany({}),
    RoomTransfer.deleteMany({}),
  ]);
  testLeaseId = null;
});

describe('PG Operations Routes', () => {
  describe('Leases', () => {
    it('GET /leases - should return empty array initially', async () => {
      const res = await request(app)
        .get('/api/operations/leases')
        .query({ tenantId: testTenantId, propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(Array.isArray(res.body.data));
      assert.equal(res.body.data.length, 0);
    });

    it('POST /leases - should create a new lease', async () => {
      const leaseData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        roomId: testRoomId,
        bedNumber: '1',
        sharingType: '2-sharing',
        monthlyRent: 15000,
        securityDeposit: 30000,
        moveInDate: '2024-01-01',
        lockInMonths: 6,
        noticePeriodDays: 30,
        utilitiesIncluded: { electricity: false, water: true, wifi: true },
      };

      const res = await request(app)
        .post('/api/operations/leases')
        .send(leaseData);

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.tenantId.toString(), testTenantId);
      assert.equal(res.body.data.propertyId.toString(), testPropertyId);
      assert.equal(res.body.data.roomId, testRoomId);
      assert.equal(res.body.data.bedNumber, '1');
      assert.equal(res.body.data.sharingType, '2-sharing');
      assert.equal(res.body.data.monthlyRent, 15000);
      assert.equal(res.body.data.securityDeposit, 30000);
      assert.equal(res.body.data.lockInMonths, 6);
      assert.equal(res.body.data.status, 'active');
      testLeaseId = res.body.data._id;
    });

    it('GET /leases - should return created lease', async () => {
      const leaseData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        roomId: 'room-201',
        bedNumber: '1',
        sharingType: '2-sharing',
        monthlyRent: 15000,
        securityDeposit: 30000,
        moveInDate: '2024-01-01',
        lockInMonths: 6,
      };
      await request(app).post('/api/operations/leases').send(leaseData);

      const res = await request(app)
        .get('/api/operations/leases')
        .query({ tenantId: testTenantId, propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.length, 1);
      assert.equal(res.body.data[0].monthlyRent, 15000);
    });
  });

  describe('Rent Invoices', () => {
    it('GET /invoices - should return empty array initially', async () => {
      const res = await request(app)
        .get('/api/operations/invoices')
        .query({ tenantId: testTenantId, propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.length, 0);
    });

    it('POST /invoices - should create a new invoice', async () => {
      // First create a lease
      const leaseRes = await request(app)
        .post('/api/operations/leases')
        .send({
          tenantId: testTenantId,
          propertyId: testPropertyId,
          roomId: testRoomId,
          bedNumber: '1',
          sharingType: '2-sharing',
          monthlyRent: 15000,
          securityDeposit: 30000,
          moveInDate: '2024-01-01',
        });
      const leaseId = leaseRes.body.data._id;

      const invoiceData = {
        leaseId,
        tenantId: testTenantId,
        propertyId: testPropertyId,
        billingMonth: '2024-01',
        baseRent: 15000,
        foodCharges: 3000,
        electricityCharges: 1500,
        waterCharges: 500,
        wifiCharges: 0,
        lateFee: 0,
        discount: 0,
        dueDate: '2024-01-10',
      };

      const res = await request(app)
        .post('/api/operations/invoices')
        .send(invoiceData);

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.tenantId.toString(), testTenantId);
      assert.equal(res.body.data.propertyId.toString(), testPropertyId);
      assert.equal(res.body.data.baseRent, 15000);
      assert.equal(res.body.data.foodCharges, 3000);
      assert.equal(res.body.data.status, 'pending');
    });
  });

  describe('Maintenance Tickets', () => {
    it('GET /maintenance - should return empty array initially', async () => {
      const res = await request(app)
        .get('/api/operations/maintenance')
        .query({ tenantId: testTenantId, propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.length, 0);
    });

    it('POST /maintenance - should create a new maintenance ticket', async () => {
      const ticketData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        roomId: testRoomId,
        title: 'Leaking faucet',
        category: 'plumbing',
        priority: 'medium',
        description: 'Kitchen faucet is dripping',
      };

      const res = await request(app)
        .post('/api/operations/maintenance')
        .send(ticketData);

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.tenantId.toString(), testTenantId);
      assert.equal(res.body.data.propertyId.toString(), testPropertyId);
      assert.equal(res.body.data.title, 'Leaking faucet');
      assert.equal(res.body.data.category, 'plumbing');
      assert.equal(res.body.data.priority, 'medium');
      assert.equal(res.body.data.status, 'open');
    });

    it('PATCH /maintenance/:id/status - should update ticket status', async () => {
      const ticketData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        roomId: testRoomId,
        title: 'Leaking faucet',
        category: 'plumbing',
        priority: 'medium',
      };
      const createRes = await request(app).post('/api/operations/maintenance').send(ticketData);
      const ticketId = createRes.body.data._id;

      const res = await request(app)
        .patch(`/api/operations/maintenance/${ticketId}/status`)
        .send({ status: 'in_progress', assignedTo: new mongoose.Types.ObjectId().toString() });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.status, 'in_progress');
    });
  });

  describe('Housekeeping', () => {
    it('GET /housekeeping - should return empty array initially', async () => {
      const res = await request(app)
        .get('/api/operations/housekeeping')
        .query({ tenantId: testTenantId, propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.length, 0);
    });

    it('POST /housekeeping - should create a housekeeping request', async () => {
      const requestData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        roomId: testRoomId,
        scheduledDate: '2024-01-15',
        slot: 'morning',
        cleaningType: 'regular',
      };

      const res = await request(app)
        .post('/api/operations/housekeeping')
        .send(requestData);

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.tenantId.toString(), testTenantId);
      assert.equal(res.body.data.propertyId.toString(), testPropertyId);
      assert.equal(res.body.data.scheduledDate, '2024-01-15');
      assert.equal(res.body.data.slot, 'morning');
      assert.equal(res.body.data.cleaningType, 'regular');
      assert.equal(res.body.data.status, 'scheduled');
    });

    it('PATCH /housekeeping/:id/status - should update housekeeping status', async () => {
      const requestData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        roomId: testRoomId,
        scheduledDate: '2024-01-15',
        slot: 'morning',
      };
      const createRes = await request(app).post('/api/operations/housekeeping').send(requestData);
      const requestId = createRes.body.data._id;

      const res = await request(app)
        .patch(`/api/operations/housekeeping/${requestId}/status`)
        .send({ status: 'completed', completedBy: new mongoose.Types.ObjectId().toString(), notes: 'Done' });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.status, 'completed');
    });
  });

  describe('Mess Attendance', () => {
    it('GET /mess/attendance - should return empty array initially', async () => {
      const res = await request(app)
        .get('/api/operations/mess/attendance')
        .query({ tenantId: testTenantId, propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.length, 0);
    });

    it('POST /mess/attendance - should mark mess attendance', async () => {
      // Use a future date to pass cutoff check
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 2);
      const mealDate = futureDate.toISOString().split('T')[0];

      const attendanceData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        mealDate,
        mealSlot: 'lunch',
        optedOut: true,
      };

      const res = await request(app)
        .post('/api/operations/mess/attendance')
        .send(attendanceData);

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.tenantId.toString(), testTenantId);
      assert.equal(res.body.data.mealSlot, 'lunch');
      assert.equal(res.body.data.optedOut, true);
    });

    it('GET /mess/summary - should return mess summary', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 2);
      const targetDate = futureDate.toISOString().split('T')[0];

      const res = await request(app)
        .get('/api/operations/mess/summary')
        .query({ propertyId: testPropertyId, targetDate, mealSlot: 'lunch', totalActiveResidents: 50 });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.hasOwnProperty('expectedMeals'));
      assert.ok(res.body.data.hasOwnProperty('optedOutCount'));
    });
  });

  describe('Laundry Slots', () => {
    it('GET /laundry/slots - should return empty array initially', async () => {
      const res = await request(app)
        .get('/api/operations/laundry/slots')
        .query({ tenantId: testTenantId, propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.length, 0);
    });

    it('POST /laundry/slots - should book a laundry slot', async () => {
      const slotData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        machineId: 'washer-1',
        bookingDate: '2024-01-15',
        slot: 'morning',
      };

      const res = await request(app)
        .post('/api/operations/laundry/slots')
        .send(slotData);

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.tenantId.toString(), testTenantId);
      assert.equal(res.body.data.machineId, 'washer-1');
      assert.equal(res.body.data.bookingDate, '2024-01-15');
      assert.equal(res.body.data.slot, 'morning');
      assert.equal(res.body.data.status, 'booked');
    });

    it('should prevent double booking same machine/slot/date', async () => {
      const slotData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        machineId: 'washer-1',
        bookingDate: '2024-01-15',
        slot: 'morning',
      };
      const firstRes = await request(app).post('/api/operations/laundry/slots').send(slotData);
      assert.equal(firstRes.status, 201);

      const res = await request(app)
        .post('/api/operations/laundry/slots')
        .send({ ...slotData, tenantId: new mongoose.Types.ObjectId().toString() });

      assert.equal(res.status, 409);
      assert.equal(res.body.success, false);
    });
  });

  describe('Parcels', () => {
    it('GET /parcels - should return empty array initially', async () => {
      const res = await request(app)
        .get('/api/operations/parcels')
        .query({ tenantId: testTenantId, propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.length, 0);
    });

    it('POST /parcels - should log a new parcel', async () => {
      const parcelData = {
        recipientId: testTenantId,
        propertyId: testPropertyId,
        roomNumber: '101',
        carrier: 'bluedart',
        trackingId: 'BD123456',
        receivedAt: new Date().toISOString(),
        requiresColdStorage: false,
      };

      const res = await request(app)
        .post('/api/operations/parcels')
        .send(parcelData);

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.tenantId.toString(), testTenantId);
      assert.equal(res.body.data.carrier, 'bluedart');
      assert.equal(res.body.data.trackingId, 'BD123456');
      assert.equal(res.body.data.status, 'received');
    });

    it('PATCH /parcels/:id/pickup - should mark parcel as picked up', async () => {
      const parcelData = {
        recipientId: testTenantId,
        propertyId: testPropertyId,
        roomNumber: '101',
        carrier: 'bluedart',
        trackingId: 'BD123456',
      };
      const createRes = await request(app).post('/api/operations/parcels').send(parcelData);
      const parcelId = createRes.body.data._id;

      const res = await request(app)
        .patch(`/api/operations/parcels/${parcelId}/pickup`)
        .send({ claimedById: testTenantId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.status, 'picked_up');
    });

    it('GET /parcels/overdue - should return overdue parcels', async () => {
      const res = await request(app)
        .get('/api/operations/parcels/overdue')
        .query({ propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.hasOwnProperty('overdueParcels'));
      assert.ok(Array.isArray(res.body.data.overdueParcels));
    });
  });

  describe('Outpasses', () => {
    it('GET /outpasses - should return empty array initially', async () => {
      const res = await request(app)
        .get('/api/operations/outpasses')
        .query({ tenantId: testTenantId, propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.length, 0);
    });

    it('POST /outpasses - should create an outpass request', async () => {
      const outpassData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        roomNumber: '101',
        reason: 'home_visit',
        departureTime: '2024-01-15T10:00:00Z',
        expectedReturnTime: '2024-01-16T10:00:00Z',
        guardianApproved: true,
      };

      const res = await request(app)
        .post('/api/operations/outpasses')
        .send(outpassData);

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.tenantId.toString(), testTenantId);
      assert.equal(res.body.data.reason, 'home_visit');
      assert.equal(res.body.data.status, 'pending');
    });

    it('PATCH /outpasses/:id/status - should update outpass status', async () => {
      const outpassData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        roomNumber: '101',
        reason: 'home_visit',
        departureTime: '2024-01-15T10:00:00Z',
        expectedReturnTime: '2024-01-16T10:00:00Z',
      };
      const createRes = await request(app).post('/api/operations/outpasses').send(outpassData);
      const outpassId = createRes.body.data._id;

      const res = await request(app)
        .patch(`/api/operations/outpasses/${outpassId}/status`)
        .send({ status: 'approved', reviewedBy: new mongoose.Types.ObjectId().toString() });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.status, 'approved');
    });

    it('GET /outpasses/roll-call - should return night roll call', async () => {
      const res = await request(app)
        .get('/api/operations/outpasses/roll-call')
        .query({ propertyId: testPropertyId, totalActiveResidents: 50 });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.hasOwnProperty('expectedInHostelCount'));
      assert.ok(res.body.data.hasOwnProperty('awayCount'));
      assert.ok(res.body.data.hasOwnProperty('overdueReturnCount'));
    });
  });

  describe('Parking Permits', () => {
    it('GET /parking - should return empty array initially', async () => {
      const res = await request(app)
        .get('/api/operations/parking')
        .query({ tenantId: testTenantId, propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.length, 0);
    });

    it('POST /parking - should create a parking permit', async () => {
      const permitData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        roomNumber: '101',
        vehicleType: 'two_wheeler',
        registrationNumber: 'KA01AB1234',
      };

      const res = await request(app)
        .post('/api/operations/parking')
        .send(permitData);

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.tenantId.toString(), testTenantId);
      assert.equal(res.body.data.vehicleType, 'two_wheeler');
      assert.equal(res.body.data.registrationNumber, 'KA01AB1234');
      assert.equal(res.body.data.status, 'active');
    });

    it('PATCH /parking/:id - should update parking permit', async () => {
      const permitData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        roomNumber: '101',
        vehicleType: 'two_wheeler',
        registrationNumber: 'KA01AB1234',
      };
      const createRes = await request(app).post('/api/operations/parking').send(permitData);
      const permitId = createRes.body.data._id;

      const res = await request(app)
        .patch(`/api/operations/parking/${permitId}`)
        .send({ status: 'revoked' });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.status, 'revoked');
    });

    it('GET /parking/occupancy - should return parking occupancy', async () => {
      const res = await request(app)
        .get('/api/operations/parking/occupancy')
        .query({ propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.hasOwnProperty('totalCapacity'));
      assert.ok(res.body.data.hasOwnProperty('totalOccupied'));
      assert.ok(res.body.data.hasOwnProperty('totalAvailable'));
    });
  });

  describe('Appliance Rentals', () => {
    it('GET /appliances - should return empty array initially', async () => {
      const res = await request(app)
        .get('/api/operations/appliances')
        .query({ tenantId: testTenantId, propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.length, 0);
    });

    it('POST /appliances - should create an appliance rental', async () => {
      const rentalData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        roomNumber: '101',
        applianceType: 'air_cooler',
        monthlyFee: 500,
        deposit: 2000,
        serialNumber: 'AC12345',
      };

      const res = await request(app)
        .post('/api/operations/appliances')
        .send(rentalData);

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.tenantId.toString(), testTenantId);
      assert.equal(res.body.data.applianceType, 'air_cooler');
      assert.equal(res.body.data.monthlyFee, 500);
      assert.equal(res.body.data.deposit, 2000);
      assert.equal(res.body.data.status, 'active');
    });

    it('GET /appliances/summary - should return appliance summary', async () => {
      const res = await request(app)
        .get('/api/operations/appliances/summary')
        .query({ propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.hasOwnProperty('activeCount'));
      assert.ok(res.body.data.hasOwnProperty('totalMonthlyFee'));
      assert.ok(res.body.data.hasOwnProperty('totalDepositHeld'));
    });
  });

  describe('Wi-Fi Devices', () => {
    it('GET /wifi/devices - should return empty array initially', async () => {
      const res = await request(app)
        .get('/api/operations/wifi/devices')
        .query({ tenantId: testTenantId, propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.length, 0);
    });

    it('POST /wifi/devices - should register a Wi-Fi device', async () => {
      const deviceData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        roomNumber: '101',
        macAddress: 'AA:BB:CC:DD:EE:FF',
        deviceType: 'smartphone',
      };

      const res = await request(app)
        .post('/api/operations/wifi/devices')
        .send(deviceData);

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.tenantId.toString(), testTenantId);
      assert.equal(res.body.data.macAddress, 'AA:BB:CC:DD:EE:FF');
      assert.equal(res.body.data.deviceType, 'smartphone');
      assert.equal(res.body.data.status, 'active');
    });

    it('should prevent duplicate MAC registration', async () => {
      const deviceData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        roomNumber: '101',
        macAddress: 'AA:BB:CC:DD:EE:FF',
      };
      const firstRes = await request(app).post('/api/operations/wifi/devices').send(deviceData);
      assert.equal(firstRes.status, 201);

      const res = await request(app)
        .post('/api/operations/wifi/devices')
        .send({ ...deviceData, tenantId: new mongoose.Types.ObjectId().toString() });

      assert.equal(res.status, 409);
      assert.equal(res.body.success, false);
    });

    it('GET /wifi/usage - should return Wi-Fi usage summary', async () => {
      const res = await request(app)
        .get('/api/operations/wifi/usage')
        .query({ tenantId: testTenantId, propertyId: testPropertyId, baseQuotaGb: 100, usedGb: 45 });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.hasOwnProperty('totalAllocatedGb'));
      assert.ok(res.body.data.hasOwnProperty('usedGb'));
      assert.ok(res.body.data.hasOwnProperty('remainingGb'));
      assert.ok(res.body.data.hasOwnProperty('usagePercent'));
    });
  });

  describe('Emergency Contact', () => {
    it('GET /emergency-contacts/:tenantId - should return 404 initially', async () => {
      const res = await request(app)
        .get(`/api/operations/emergency-contacts/${testTenantId}`);

      assert.equal(res.status, 404);
      assert.equal(res.body.success, undefined);
    });

    it('PUT /emergency-contacts/:tenantId - should create/update emergency contact', async () => {
      const contactData = {
        contactName: 'John Doe',
        relation: 'Father',
        phone: '9876543210',
        bloodGroup: 'O+',
        medicalNotes: 'Allergic to penicillin',
      };

      const res = await request(app)
        .put(`/api/operations/emergency-contacts/${testTenantId}`)
        .send(contactData);

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.tenantId, testTenantId);
      assert.equal(res.body.data.contactName, 'John Doe');
      assert.equal(res.body.data.relation, 'Father');
      assert.equal(res.body.data.phone, '9876543210');
      assert.equal(res.body.data.bloodGroup, 'O+');
    });
  });

  describe('SOS Alerts', () => {
    it('GET /sos - should return empty array initially', async () => {
      const res = await request(app)
        .get('/api/operations/sos')
        .query({ tenantId: testTenantId, propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.length, 0);
    });

    it('POST /sos - should create an SOS alert', async () => {
      const sosData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        roomNumber: '101',
        category: 'medical',
        description: 'Severe chest pain',
      };

      const res = await request(app)
        .post('/api/operations/sos')
        .send(sosData);

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.tenantId.toString(), testTenantId);
      assert.equal(res.body.data.category, 'medical');
      assert.equal(res.body.data.severity, 'critical');
      assert.equal(res.body.data.status, 'active');
    });

    it('PATCH /sos/:id/acknowledge - should acknowledge SOS', async () => {
      const sosData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        roomNumber: '101',
        category: 'medical',
      };
      const createRes = await request(app).post('/api/operations/sos').send(sosData);
      const sosId = createRes.body.data._id;

      const res = await request(app)
        .patch(`/api/operations/sos/${sosId}/acknowledge`)
        .send({ acknowledgedBy: new mongoose.Types.ObjectId().toString() });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.status, 'acknowledged');
    });

    it('PATCH /sos/:id/resolve - should resolve SOS', async () => {
      const sosData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        roomNumber: '101',
        category: 'medical',
      };
      const createRes = await request(app).post('/api/operations/sos').send(sosData);
      const sosId = createRes.body.data._id;
      await request(app).patch(`/api/operations/sos/${sosId}/acknowledge`).send({ acknowledgedBy: new mongoose.Types.ObjectId().toString() });

      const res = await request(app)
        .patch(`/api/operations/sos/${sosId}/resolve`)
        .send({ resolvedBy: new mongoose.Types.ObjectId().toString(), resolutionNotes: 'Taken to hospital' });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.status, 'resolved');
    });

    it('GET /sos/summary - should return SOS summary', async () => {
      const res = await request(app)
        .get('/api/operations/sos/summary')
        .query({ propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.hasOwnProperty('totalOpenCount'));
      assert.ok(res.body.data.hasOwnProperty('activeCount'));
      assert.ok(res.body.data.hasOwnProperty('byCategory'));
    });
  });

  describe('Room Transfers', () => {
    it('GET /transfers - should return empty array initially', async () => {
      const res = await request(app)
        .get('/api/operations/transfers')
        .query({ propertyId: testPropertyId });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.length, 0);
    });

    it('POST /transfers - should create a room transfer request', async () => {
      const transferData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        currentRoomId: 'room-101',
        currentBedNumber: '1',
        targetRoomId: 'room-102',
        targetBedNumber: '2',
        targetSharingType: '2-sharing',
        targetMonthlyRent: 16000,
        targetSecurityDeposit: 30000,
        targetAvailableBeds: 1,
        pendingDues: 0,
        currentLeaseId: new mongoose.Types.ObjectId().toString(),
        reason: 'Better ventilation',
        effectiveDate: '2024-02-01',
      };

      const res = await request(app)
        .post('/api/operations/transfers')
        .send(transferData);

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.tenantId.toString(), testTenantId);
      assert.equal(res.body.data.currentRoomId, 'room-101');
      assert.equal(res.body.data.targetRoomId, 'room-102');
      assert.equal(res.body.data.status, 'pending');
    });

    it('PATCH /transfers/:id/review - should approve transfer', async () => {
      const transferData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        currentRoomId: 'room-101',
        currentBedNumber: '1',
        targetRoomId: 'room-102',
        targetBedNumber: '2',
        targetSharingType: '2-sharing',
        targetMonthlyRent: 16000,
        targetSecurityDeposit: 30000,
        targetAvailableBeds: 1,
        pendingDues: 0,
        currentLeaseId: new mongoose.Types.ObjectId().toString(),
        reason: 'Better ventilation',
        effectiveDate: '2024-02-01',
      };
      const createRes = await request(app).post('/api/operations/transfers').send(transferData);
      assert.equal(createRes.status, 201);
      const transferId = createRes.body.data._id;

      const res = await request(app)
        .patch(`/api/operations/transfers/${transferId}/review`)
        .send({ status: 'approved', proratedRent: 1000, depositTransfer: 5000, reviewedBy: new mongoose.Types.ObjectId().toString() });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.status, 'approved');
    });

    it('PATCH /transfers/:id/review - should reject transfer', async () => {
      const transferData = {
        tenantId: testTenantId,
        propertyId: testPropertyId,
        currentRoomId: 'room-101',
        currentBedNumber: '1',
        targetRoomId: 'room-102',
        targetBedNumber: '2',
        targetSharingType: '2-sharing',
        targetMonthlyRent: 16000,
        targetSecurityDeposit: 30000,
        targetAvailableBeds: 1,
        pendingDues: 0,
        currentLeaseId: new mongoose.Types.ObjectId().toString(),
        reason: 'Better ventilation',
        effectiveDate: '2024-02-01',
      };
      const createRes = await request(app).post('/api/operations/transfers').send(transferData);
      assert.equal(createRes.status, 201);
      const transferId = createRes.body.data._id;

      const res = await request(app)
        .patch(`/api/operations/transfers/${transferId}/review`)
        .send({ status: 'rejected', reason: 'Room not available', reviewedBy: new mongoose.Types.ObjectId().toString() });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.status, 'rejected');
    });
  });
});