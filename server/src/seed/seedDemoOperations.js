import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Lease from '../models/Lease.js';
import RentInvoice from '../models/RentInvoice.js';
import MaintenanceTicket from '../models/MaintenanceTicket.js';
import Housekeeping from '../models/Housekeeping.js';
import MessAttendance from '../models/MessAttendance.js';
import LaundrySlot from '../models/LaundrySlot.js';
import Parcel from '../models/Parcel.js';
import RoomTransfer from '../models/RoomTransfer.js';
import MoveOutSettlement from '../models/MoveOutSettlement.js';
import RoomInspection from '../models/RoomInspection.js';
import EmergencyContact from '../models/EmergencyContact.js';
import SosAlert from '../models/SosAlert.js';
import Outpass from '../models/Outpass.js';
import ParkingPermit from '../models/ParkingPermit.js';
import ApplianceRental from '../models/ApplianceRental.js';
import WifiDevice from '../models/WifiDevice.js';
import Announcement from '../models/Announcement.js';
import VisitorPass from '../models/VisitorPass.js';

const PROPERTY_ID = new mongoose.Types.ObjectId('665f1a2b3c4d5e6f7890abcd');
const TENANT_1 = new mongoose.Types.ObjectId('665f1a2b3c4d5e6f7890abce');
const TENANT_2 = new mongoose.Types.ObjectId('665f1a2b3c4d5e6f7890abcf');
const TENANT_3 = new mongoose.Types.ObjectId('665f1a2b3c4d5e6f7890abd0');
const OWNER_ID = new mongoose.Types.ObjectId('665f1a2b3c4d5e6f7890abd1');
const STAFF_ID = new mongoose.Types.ObjectId('665f1a2b3c4d5e6f7890abd2');

const ROOM_101 = 'room-101';
const ROOM_102 = 'room-102';
const ROOM_201 = 'room-201';

function getFutureDate(daysOffset) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  date.setHours(0, 0, 0, 0);
  return date;
}

function getPastDate(daysOffset) {
  const date = new Date();
  date.setDate(date.getDate() - daysOffset);
  date.setHours(0, 0, 0, 0);
  return date;
}

function formatDateString(date) {
  return date.toISOString().split('T')[0];
}

async function seed() {
  console.log('🌱 Starting demo operations seed...');

  const mongo = await MongoMemoryServer.create();
  const uri = mongo.getUri();

  await mongoose.connect(uri);
  console.log('✅ Connected to MongoDB');

  await Promise.all([
    Lease.deleteMany({}),
    RentInvoice.deleteMany({}),
    MaintenanceTicket.deleteMany({}),
    Housekeeping.deleteMany({}),
    MessAttendance.deleteMany({}),
    LaundrySlot.deleteMany({}),
    Parcel.deleteMany({}),
    RoomTransfer.deleteMany({}),
    MoveOutSettlement.deleteMany({}),
    RoomInspection.deleteMany({}),
    EmergencyContact.deleteMany({}),
    SosAlert.deleteMany({}),
    Outpass.deleteMany({}),
    ParkingPermit.deleteMany({}),
    ApplianceRental.deleteMany({}),
    WifiDevice.deleteMany({}),
    Announcement.deleteMany({}),
    VisitorPass.deleteMany({}),
  ]);
  console.log('🧹 Cleared existing collections');

  // ==================== LEASES ====================
  await Lease.insertMany([
    {
      tenantId: TENANT_1,
      propertyId: PROPERTY_ID,
      roomId: ROOM_101,
      bedNumber: 'A',
      sharingType: '2-sharing',
      monthlyRent: 12000,
      securityDeposit: 24000,
      moveInDate: getPastDate(60),
      lockInMonths: 6,
      noticePeriodDays: 30,
      status: 'active',
      rentDueDay: 1,
      utilitiesIncluded: { electricity: false, water: true, wifi: true },
    },
    {
      tenantId: TENANT_2,
      propertyId: PROPERTY_ID,
      roomId: ROOM_101,
      bedNumber: 'B',
      sharingType: '2-sharing',
      monthlyRent: 12000,
      securityDeposit: 24000,
      moveInDate: getPastDate(45),
      lockInMonths: 6,
      noticePeriodDays: 30,
      status: 'active',
      rentDueDay: 1,
      utilitiesIncluded: { electricity: false, water: true, wifi: true },
    },
    {
      tenantId: TENANT_3,
      propertyId: PROPERTY_ID,
      roomId: ROOM_201,
      bedNumber: 'A',
      sharingType: '3-sharing',
      monthlyRent: 9000,
      securityDeposit: 18000,
      moveInDate: getPastDate(30),
      lockInMonths: 3,
      noticePeriodDays: 30,
      status: 'active',
      rentDueDay: 1,
      utilitiesIncluded: { electricity: false, water: true, wifi: true },
    },
  ]);
  console.log('📋 Created 3 leases');

  // ==================== RENT INVOICES ====================
  const currentMonth = new Date().toISOString().slice(0, 7);
  const lastMonth = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 7);

  await RentInvoice.insertMany([
    {
      tenantId: TENANT_1,
      propertyId: PROPERTY_ID,
      leaseId: (await Lease.findOne({ tenantId: TENANT_1 }))._id,
      billingMonth: lastMonth,
      baseRent: 12000,
      foodCharges: 3000,
      electricityCharges: 800,
      totalAmount: 15800,
      amountPaid: 15800,
      status: 'paid',
      dueDate: new Date(`${lastMonth}-05`),
      payments: [{ amount: 15800, method: 'upi', reference: 'TXN123', paidAt: new Date(`${lastMonth}-03`) }],
    },
    {
      tenantId: TENANT_1,
      propertyId: PROPERTY_ID,
      leaseId: (await Lease.findOne({ tenantId: TENANT_1 }))._id,
      billingMonth: currentMonth,
      baseRent: 12000,
      foodCharges: 3000,
      electricityCharges: 900,
      totalAmount: 15900,
      amountPaid: 0,
      status: 'pending',
      dueDate: new Date(`${currentMonth}-05`),
      payments: [],
    },
    {
      tenantId: TENANT_2,
      propertyId: PROPERTY_ID,
      leaseId: (await Lease.findOne({ tenantId: TENANT_2 }))._id,
      billingMonth: lastMonth,
      baseRent: 12000,
      foodCharges: 3000,
      electricityCharges: 700,
      totalAmount: 15700,
      amountPaid: 15700,
      status: 'paid',
      dueDate: new Date(`${lastMonth}-05`),
      payments: [{ amount: 15700, method: 'card', reference: 'TXN456', paidAt: new Date(`${lastMonth}-02`) }],
    },
    {
      tenantId: TENANT_2,
      propertyId: PROPERTY_ID,
      leaseId: (await Lease.findOne({ tenantId: TENANT_2 }))._id,
      billingMonth: currentMonth,
      baseRent: 12000,
      foodCharges: 3000,
      electricityCharges: 850,
      totalAmount: 15850,
      amountPaid: 10000,
      status: 'partially_paid',
      dueDate: new Date(`${currentMonth}-05`),
      payments: [{ amount: 10000, method: 'cash', reference: 'TXN789', paidAt: new Date(`${currentMonth}-01`) }],
    },
    {
      tenantId: TENANT_3,
      propertyId: PROPERTY_ID,
      leaseId: (await Lease.findOne({ tenantId: TENANT_3 }))._id,
      billingMonth: currentMonth,
      baseRent: 9000,
      foodCharges: 2500,
      electricityCharges: 600,
      totalAmount: 12100,
      amountPaid: 0,
      status: 'overdue',
      dueDate: new Date(`${currentMonth}-05`),
      payments: [],
    },
  ]);
  console.log('💰 Created 5 rent invoices');

  // ==================== MAINTENANCE TICKETS ====================
  await MaintenanceTicket.insertMany([
    {
      tenantId: TENANT_1,
      propertyId: PROPERTY_ID,
      roomId: ROOM_101,
      title: 'AC not cooling',
      category: 'appliance',
      priority: 'high',
      status: 'in_progress',
      description: 'AC unit in room 101 not cooling properly since yesterday',
      assignedTo: STAFF_ID,
      slaDeadline: getFutureDate(1),
    },
    {
      tenantId: TENANT_2,
      propertyId: PROPERTY_ID,
      roomId: ROOM_101,
      title: 'Leaking tap in bathroom',
      category: 'plumbing',
      priority: 'medium',
      status: 'open',
      description: 'Bathroom tap dripping continuously',
    },
    {
      tenantId: TENANT_3,
      propertyId: PROPERTY_ID,
      roomId: ROOM_201,
      title: 'WiFi not working',
      category: 'wifi',
      priority: 'urgent',
      status: 'resolved',
      description: 'No internet connectivity in room 201 since morning',
      assignedTo: STAFF_ID,
      resolvedAt: new Date(),
      resolutionNotes: 'Router restarted, issue resolved',
    },
  ]);
  console.log('🔧 Created 3 maintenance tickets');

  // ==================== HOUSEKEEPING ====================
  await Housekeeping.insertMany([
    {
      tenantId: TENANT_1,
      propertyId: PROPERTY_ID,
      roomId: ROOM_101,
      scheduledDate: formatDateString(getFutureDate(0)),
      slot: 'morning',
      type: 'regular',
      status: 'scheduled',
    },
    {
      tenantId: TENANT_2,
      propertyId: PROPERTY_ID,
      roomId: ROOM_101,
      scheduledDate: formatDateString(getFutureDate(0)),
      slot: 'evening',
      type: 'deep_clean',
      status: 'scheduled',
    },
    {
      tenantId: TENANT_3,
      propertyId: PROPERTY_ID,
      roomId: ROOM_201,
      scheduledDate: formatDateString(getFutureDate(1)),
      slot: 'morning',
      type: 'regular',
      status: 'scheduled',
    },
  ]);
  console.log('🧹 Created 3 housekeeping requests');

  // ==================== MESS ATTENDANCE ====================
  await MessAttendance.insertMany([
    { tenantId: TENANT_1, propertyId: PROPERTY_ID, mealDate: formatDateString(getFutureDate(0)), mealSlot: 'breakfast', optedOut: false },
    { tenantId: TENANT_1, propertyId: PROPERTY_ID, mealDate: formatDateString(getFutureDate(0)), mealSlot: 'lunch', optedOut: false },
    { tenantId: TENANT_1, propertyId: PROPERTY_ID, mealDate: formatDateString(getFutureDate(0)), mealSlot: 'dinner', optedOut: true },
    { tenantId: TENANT_2, propertyId: PROPERTY_ID, mealDate: formatDateString(getFutureDate(0)), mealSlot: 'breakfast', optedOut: false },
    { tenantId: TENANT_2, propertyId: PROPERTY_ID, mealDate: formatDateString(getFutureDate(0)), mealSlot: 'lunch', optedOut: false },
    { tenantId: TENANT_2, propertyId: PROPERTY_ID, mealDate: formatDateString(getFutureDate(0)), mealSlot: 'dinner', optedOut: false },
    { tenantId: TENANT_3, propertyId: PROPERTY_ID, mealDate: formatDateString(getFutureDate(0)), mealSlot: 'breakfast', optedOut: true },
    { tenantId: TENANT_3, propertyId: PROPERTY_ID, mealDate: formatDateString(getFutureDate(0)), mealSlot: 'lunch', optedOut: false },
    { tenantId: TENANT_3, propertyId: PROPERTY_ID, mealDate: formatDateString(getFutureDate(0)), mealSlot: 'dinner', optedOut: false },
  ]);
  console.log('🍽️ Created 9 mess attendance records');

  // ==================== LAUNDRY SLOTS ====================
  await LaundrySlot.insertMany([
    {
      tenantId: TENANT_1,
      propertyId: PROPERTY_ID,
      machineId: 'washer-1',
      bookingDate: formatDateString(getFutureDate(0)),
      slot: 'morning',
      status: 'booked',
    },
    {
      tenantId: TENANT_2,
      propertyId: PROPERTY_ID,
      machineId: 'dryer-1',
      bookingDate: formatDateString(getFutureDate(0)),
      slot: 'afternoon',
      status: 'booked',
    },
    {
      tenantId: TENANT_3,
      propertyId: PROPERTY_ID,
      machineId: 'washer-2',
      bookingDate: formatDateString(getFutureDate(1)),
      slot: 'morning',
      status: 'booked',
    },
  ]);
  console.log('👕 Created 3 laundry slots');

  // ==================== PARCELS ====================
  await Parcel.insertMany([
    {
      tenantId: TENANT_1,
      propertyId: PROPERTY_ID,
      roomNumber: '101',
      recipientId: TENANT_1.toString(),
      carrier: 'delhivery',
      trackingId: 'TRK123456789',
      status: 'picked_up',
      receivedAt: getPastDate(2),
      pickedUpAt: getPastDate(1),
      pickedUpBy: TENANT_1.toString(),
    },
    {
      tenantId: TENANT_2,
      propertyId: PROPERTY_ID,
      roomNumber: '101',
      recipientId: TENANT_2.toString(),
      carrier: 'bluedart',
      trackingId: 'TRK987654321',
      status: 'received',
      receivedAt: getPastDate(0),
    },
    {
      tenantId: TENANT_3,
      propertyId: PROPERTY_ID,
      roomNumber: '201',
      recipientId: TENANT_3.toString(),
      carrier: 'amazon',
      trackingId: 'TRK555666777',
      status: 'notified',
      receivedAt: getPastDate(0),
    },
  ]);
  console.log('📦 Created 3 parcels');

  // ==================== ROOM TRANSFERS ====================
  const lease1 = await Lease.findOne({ tenantId: TENANT_1 });
  const lease3 = await Lease.findOne({ tenantId: TENANT_3 });

  await RoomTransfer.insertMany([
    {
      tenantId: TENANT_3,
      propertyId: PROPERTY_ID,
      currentLeaseId: lease3._id,
      currentRoomId: ROOM_201,
      currentBedNumber: 'A',
      targetRoomId: ROOM_101,
      targetBedNumber: 'B',
      targetSharingType: '2-sharing',
      targetMonthlyRent: 12000,
      targetSecurityDeposit: 24000,
      reason: 'Want to move to ground floor',
      status: 'pending',
      effectiveDate: getFutureDate(15),
    },
  ]);
  console.log('🔄 Created 1 room transfer request');

  // ==================== MOVE-OUT SETTLEMENTS ====================
  await MoveOutSettlement.insertMany([
    {
      tenantId: TENANT_1,
      propertyId: PROPERTY_ID,
      leaseId: lease1._id,
      moveInDate: getPastDate(60),
      noticeDate: getPastDate(45),
      intendedMoveOutDate: getFutureDate(15),
      minNoticeDays: 30,
      lockInMonths: 6,
      status: 'evaluated',
      noticeCompliance: { stayDurationDays: 75, noticeDaysGiven: 45, shortfallNoticeDays: 0, isNoticeCompliant: true, isLockInViolated: false, lockInEndDate: formatDateString(getPastDate(60)) },
    },
  ]);
  console.log('📤 Created 1 move-out settlement');

  // ==================== ROOM INSPECTIONS ====================
  await RoomInspection.insertMany([
    {
      tenantId: TENANT_1,
      propertyId: PROPERTY_ID,
      leaseId: lease1._id,
      roomId: ROOM_101,
      inspectionType: 'move_in',
      items: [
        { name: 'walls', condition: 'good', notes: 'Fresh paint' },
        { name: 'floor', condition: 'good', notes: 'Clean tiles' },
        { name: 'furniture', condition: 'good', notes: 'Bed, desk, chair intact' },
        { name: 'fixtures', condition: 'good', notes: 'All lights working' },
      ],
      totalDamageCharge: 0,
      inspectedBy: STAFF_ID,
      inspectedAt: getPastDate(60),
      acknowledgedByTenant: true,
      acknowledgedAt: getPastDate(60),
    },
    {
      tenantId: TENANT_3,
      propertyId: PROPERTY_ID,
      leaseId: lease3._id,
      roomId: ROOM_201,
      inspectionType: 'move_in',
      items: [
        { name: 'walls', condition: 'fair', notes: 'Minor scuff marks' },
        { name: 'floor', condition: 'good', notes: 'Clean' },
        { name: 'furniture', condition: 'good', notes: 'All items present' },
        { name: 'fixtures', condition: 'good', notes: 'Working' },
      ],
      totalDamageCharge: 0,
      inspectedBy: STAFF_ID,
      inspectedAt: getPastDate(30),
      acknowledgedByTenant: true,
      acknowledgedAt: getPastDate(30),
    },
  ]);
  console.log('📝 Created 2 room inspections');

  // ==================== EMERGENCY CONTACTS ====================
  await EmergencyContact.insertMany([
    {
      tenantId: TENANT_1,
      propertyId: PROPERTY_ID,
      contactName: 'Rajesh Kumar',
      relation: 'father',
      phone: '9876543210',
      bloodGroup: 'O+',
      medicalNotes: 'No known allergies',
    },
    {
      tenantId: TENANT_2,
      propertyId: PROPERTY_ID,
      contactName: 'Amit Sharma',
      relation: 'brother',
      phone: '8765432109',
      bloodGroup: 'B+',
      medicalNotes: 'Asthma - carries inhaler',
    },
  ]);
  console.log('🚨 Created 2 emergency contacts');

  // ==================== SOS ALERTS ====================
  await SosAlert.insertMany([
    {
      tenantId: TENANT_1,
      propertyId: PROPERTY_ID,
      roomNumber: '101',
      category: 'medical',
      severity: 'high',
      status: 'resolved',
      triggeredAt: getPastDate(5),
      description: 'Feeling unwell, need medical assistance',
      acknowledgedBy: STAFF_ID,
      acknowledgedAt: getPastDate(5),
      resolvedBy: STAFF_ID,
      resolvedAt: getPastDate(5),
      resolutionNotes: 'First aid provided, doctor consulted',
    },
    {
      tenantId: TENANT_2,
      propertyId: PROPERTY_ID,
      roomNumber: '101',
      category: 'security',
      severity: 'medium',
      status: 'acknowledged',
      triggeredAt: getPastDate(1),
      description: 'Suspicious activity near main gate',
      acknowledgedBy: STAFF_ID,
      acknowledgedAt: getPastDate(1),
    },
  ]);
  console.log('🆘 Created 2 SOS alerts');

  // ==================== OUTPASSES ====================
  await Outpass.insertMany([
    {
      tenantId: TENANT_1,
      propertyId: PROPERTY_ID,
      roomNumber: '101',
      reason: 'home_visit',
      departureTime: getFutureDate(2),
      expectedReturnTime: getFutureDate(4),
      status: 'approved',
      reviewedBy: OWNER_ID,
      reviewedAt: getPastDate(1),
    },
    {
      tenantId: TENANT_2,
      propertyId: PROPERTY_ID,
      roomNumber: '101',
      reason: 'medical',
      departureTime: getFutureDate(0),
      expectedReturnTime: getFutureDate(0),
      status: 'checked_out',
      reviewedBy: OWNER_ID,
      reviewedAt: getPastDate(0),
      checkedOutAt: getFutureDate(0),
      checkedOutBy: STAFF_ID,
    },
    {
      tenantId: TENANT_3,
      propertyId: PROPERTY_ID,
      roomNumber: '201',
      reason: 'academic',
      departureTime: getFutureDate(1),
      expectedReturnTime: getFutureDate(1),
      status: 'pending',
    },
  ]);
  console.log('🚪 Created 3 outpasses');

  // ==================== PARKING PERMITS ====================
  await ParkingPermit.insertMany([
    {
      tenantId: TENANT_1,
      propertyId: PROPERTY_ID,
      roomNumber: '101',
      vehicleType: 'two_wheeler',
      registrationNumber: 'KA01AB1234',
      status: 'active',
      issuedAt: getPastDate(60),
      expiresAt: getFutureDate(305),
    },
    {
      tenantId: TENANT_2,
      propertyId: PROPERTY_ID,
      roomNumber: '101',
      vehicleType: 'car',
      registrationNumber: 'KA02CD5678',
      status: 'active',
      issuedAt: getPastDate(45),
      expiresAt: getFutureDate(320),
    },
    {
      tenantId: TENANT_3,
      propertyId: PROPERTY_ID,
      roomNumber: '201',
      vehicleType: 'two_wheeler',
      registrationNumber: 'KA03EF9012',
      status: 'active',
      issuedAt: getPastDate(30),
      expiresAt: getFutureDate(335),
    },
  ]);
  console.log('🅿️ Created 3 parking permits');

  // ==================== APPLIANCE RENTALS ====================
  await ApplianceRental.insertMany([
    {
      tenantId: TENANT_1,
      propertyId: PROPERTY_ID,
      roomNumber: 'A-101',
      applianceType: 'air_cooler',
      monthlyFee: 600,
      deposit: 1000,
      status: 'active',
      rentedAt: getPastDate(60),
    },
    {
      tenantId: TENANT_2,
      propertyId: PROPERTY_ID,
      roomNumber: 'B-201',
      applianceType: 'mini_fridge',
      monthlyFee: 800,
      deposit: 1500,
      status: 'active',
      rentedAt: getPastDate(45),
    },
    {
      tenantId: TENANT_3,
      propertyId: PROPERTY_ID,
      roomNumber: 'C-301',
      applianceType: 'study_desk',
      monthlyFee: 300,
      deposit: 500,
      status: 'active',
      rentedAt: getPastDate(30),
    },
  ]);
  console.log('🧊 Created 3 appliance rentals');

  // ==================== WIFI DEVICES ====================
  await WifiDevice.insertMany([
    {
      tenantId: TENANT_1,
      propertyId: PROPERTY_ID,
      roomNumber: 'A-101',
      deviceType: 'smartphone',
      macAddress: 'AA:BB:CC:DD:EE:FF',
      status: 'active',
      registeredAt: getPastDate(60),
    },
    {
      tenantId: TENANT_1,
      propertyId: PROPERTY_ID,
      roomNumber: 'A-101',
      deviceType: 'laptop',
      macAddress: '11:22:33:44:55:66',
      status: 'active',
      registeredAt: getPastDate(60),
    },
    {
      tenantId: TENANT_2,
      propertyId: PROPERTY_ID,
      roomNumber: 'B-201',
      deviceType: 'smartphone',
      macAddress: 'AA:BB:CC:DD:EE:00',
      status: 'active',
      registeredAt: getPastDate(45),
    },
  ]);
  console.log('📶 Created 3 WiFi devices');

  // ==================== ANNOUNCEMENTS ====================
  await Announcement.insertMany([
    {
      propertyId: PROPERTY_ID,
      title: 'Water Supply Maintenance',
      content: 'Water supply will be shut down on Sunday 10 AM - 2 PM for scheduled maintenance. Please store water in advance.',
      priority: 'high',
      category: 'maintenance',
      targetAudience: 'all',
      publishedBy: OWNER_ID,
      publishedAt: getPastDate(1),
      expiresAt: getFutureDate(2),
      isPinned: true,
      isActive: true,
      acknowledgmentRequired: true,
    },
    {
      propertyId: PROPERTY_ID,
      title: 'Monthly Rent Due Reminder',
      content: 'This is a friendly reminder that rent for the current month is due by the 5th. Late fees apply after the due date.',
      priority: 'medium',
      category: 'billing',
      targetAudience: 'tenants',
      publishedBy: OWNER_ID,
      publishedAt: getPastDate(0),
      expiresAt: getFutureDate(10),
      isPinned: true,
      isActive: true,
    },
    {
      propertyId: PROPERTY_ID,
      title: 'New Year Celebration Event',
      content: 'Join us for the New Year celebration on Dec 31st at 8 PM in the common area. Snacks and drinks will be provided.',
      priority: 'low',
      category: 'event',
      targetAudience: 'all',
      publishedBy: STAFF_ID,
      publishedAt: getPastDate(5),
      expiresAt: getFutureDate(30),
      isPinned: false,
      isActive: true,
    },
    {
      propertyId: PROPERTY_ID,
      title: 'Updated Guest Policy',
      content: 'Please note that overnight guests now require prior approval 24 hours in advance. Day visitors are allowed until 10 PM.',
      priority: 'medium',
      category: 'policy',
      targetAudience: 'tenants',
      publishedBy: OWNER_ID,
      publishedAt: getPastDate(10),
      expiresAt: getFutureDate(60),
      isPinned: true,
      isActive: true,
      acknowledgmentRequired: true,
    },
  ]);
  console.log('📢 Created 4 announcements');

  // ==================== VISITOR PASSES ====================
  await VisitorPass.insertMany([
    {
      tenantId: TENANT_1,
      propertyId: PROPERTY_ID,
      visitorName: 'Rajesh Kumar',
      relation: 'parent',
      phone: '9876543210',
      visitDate: getFutureDate(2),
      expectedDurationHours: 4,
      isOvernight: false,
      status: 'approved',
      reviewedBy: OWNER_ID,
      reviewedAt: getPastDate(1),
      approvedAt: getPastDate(1),
      idProofType: 'Aadhar',
      idProofNumber: 'XXXX-XXXX-1234',
    },
    {
      tenantId: TENANT_2,
      propertyId: PROPERTY_ID,
      visitorName: 'Anita Sharma',
      relation: 'sibling',
      phone: '8765432109',
      visitDate: getFutureDate(1),
      expectedDurationHours: 8,
      isOvernight: false,
      status: 'pending',
      idProofType: 'PAN',
      idProofNumber: 'XXXXXX1234',
    },
    {
      tenantId: TENANT_3,
      propertyId: PROPERTY_ID,
      visitorName: 'Vikram Singh',
      relation: 'friend',
      phone: '7654321098',
      visitDate: getFutureDate(3),
      expectedDurationHours: 12,
      isOvernight: true,
      status: 'pending',
    },
  ]);
  console.log('👥 Created 3 visitor passes');

  console.log('\n✅ Demo seed completed successfully!');
  console.log('📊 Summary:');
  console.log('   - 3 Leases');
  console.log('   - 5 Rent Invoices');
  console.log('   - 3 Maintenance Tickets');
  console.log('   - 3 Housekeeping Requests');
  console.log('   - 9 Mess Attendance Records');
  console.log('   - 3 Laundry Slots');
  console.log('   - 3 Parcels');
  console.log('   - 1 Room Transfer');
  console.log('   - 1 Move-Out Settlement');
  console.log('   - 2 Room Inspections');
  console.log('   - 2 Emergency Contacts');
  console.log('   - 2 SOS Alerts');
  console.log('   - 3 Outpasses');
  console.log('   - 3 Parking Permits');
  console.log('   - 3 Appliance Rentals');
  console.log('   - 3 WiFi Devices');
  console.log('   - 4 Announcements');
  console.log('   - 3 Visitor Passes');

  await mongoose.disconnect();
  await mongo.stop();
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});