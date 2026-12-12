import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import User from '../src/models/User.js';
import StudentOperation from '../src/models/StudentOperation.js';
import Property from '../src/models/Property.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const demoUsers = [
  { name: 'Demo Student', email: 'student.demo@pgfinder.local', role: 'student', roomNumber: 'A-101' },
  { name: 'Demo Owner', email: 'owner.demo@pgfinder.local', role: 'owner', roomNumber: '' },
  { name: 'Demo Admin', email: 'admin.demo@pgfinder.local', role: 'admin', roomNumber: '' },
];

const demoOperations = [
  ['lease', { propertyName: 'Sunshine PG', roomNumber: 'A-101', bedLabel: 'Bed 1', monthlyRent: 12500, securityDeposit: 25000, lockInMonths: 3, startDate: '2026-01-01', endDate: '2026-12-31', status: 'active' }],
  ['invoice', { month: 'December 2026', rent: 12500, utilities: 850, addOns: 0, discounts: 0, total: 13350, dueDate: '2026-12-20', status: 'pending' }],
  ['invoice', { month: 'November 2026', rent: 12500, utilities: 920, addOns: 150, discounts: 0, total: 13570, dueDate: '2026-11-20', status: 'paid', paymentMethod: 'upi' }],
  ['wifiUsage', { usedGb: 34.5, totalAllocatedGb: 100, remainingGb: 65.5, throttled: false }],
  ['parcel', { carrier: 'India Post', trackingId: 'IPF-20481', status: 'pending', coldStorage: false, receivedAt: new Date().toISOString() }],
  ['parcel', { carrier: 'Blue Dart', trackingId: 'BD-91820', status: 'picked_up', coldStorage: true, receivedAt: new Date(Date.now() - 86400000).toISOString() }],
  ['outpass', { reason: 'home_visit', departureTime: new Date(Date.now() + 86400000).toISOString(), expectedReturnTime: new Date(Date.now() + 3 * 86400000).toISOString(), guardianApproved: true, status: 'approved' }],
  ['wifiDevice', { macAddress: 'A4:5E:60:12:34:56', deviceType: 'laptop', status: 'active' }],
  ['announcement', { title: 'Water tank cleaning', message: 'Water supply will pause from 10 AM to noon on Saturday.', priority: 'normal', createdAt: new Date().toISOString() }],
  ['announcement', { title: 'Visitor hours reminder', message: 'Please register all visitors at reception.', priority: 'low', createdAt: new Date(Date.now() - 86400000).toISOString() }],
  ['transfer', { fromRoom: 'A-101', toRoom: 'B-204', reason: 'Need a quieter room for exam preparation.', effectiveDate: '2026-12-20', status: 'pending', monthlyRentDelta: 1500, depositDelta: 2000 }],
  ['maintenance', { category: 'plumbing', priority: 'normal', description: 'Wash basin tap is leaking.', status: 'open' }],
  ['housekeeping', { roomNumber: 'A-101', scheduledDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10), slot: 'morning', cleaningType: 'regular', status: 'scheduled' }],
  ['parkingPermit', { vehicleType: 'two_wheeler', registrationNumber: 'KA-03-AB-1234', status: 'active' }],
  ['applianceRental', { applianceType: 'study_desk', monthlyFee: 250, deposit: 500, status: 'active' }],
  ['sos', { category: 'security', roomNumber: 'A-101', description: 'Demo alert for command bar preview.', status: 'active', severity: 'high', notifiedContacts: ['warden'] }],
  ['inspection', { roomId: 'A-101', tenantId: 'demo-student', inspectionType: 'move_in', inspectedAt: new Date().toISOString(), items: [{ name: 'Bed', condition: 'good', replacementCost: 8000 }, { name: 'Study Table', condition: 'good', replacementCost: 4000 }] }],
];

const seed = async () => {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) throw new Error('Set MONGO_URI in server/.env before seeding demo accounts.');

  await mongoose.connect(uri);
  for (const demoUser of demoUsers) {
    const existing = await User.findOne({ email: demoUser.email });
    if (existing) {
      existing.name = demoUser.name;
      existing.role = demoUser.role;
      existing.roomNumber = demoUser.roomNumber;
      await existing.save();
      console.log(`Updated ${demoUser.email}`);
    } else {
      await User.create({
        ...demoUser,
        password: 'DemoPass123!',
        phone: '+91 0000000000',
      });
      console.log(`Created ${demoUser.email}`);
    }
  }

  const student = await User.findOne({ email: 'student.demo@pgfinder.local' });
  const owner = await User.findOne({ email: 'owner.demo@pgfinder.local' });
  const property = await Property.findOneAndUpdate(
    { ownerId: owner._id, name: 'Sunshine PG' },
    { $setOnInsert: {
      ownerId: owner._id, status: 'active', name: 'Sunshine PG', description: 'A comfortable, managed PG for students near the city transit corridor.',
      genderType: 'co-ed', location: { address: '12 Lake View Road', city: 'Bengaluru', locality: 'Koramangala', pincode: '560034', coordinates: { lat: 12.9352, lng: 77.6245 } },
      rooms: [{ sharingType: '2-sharing', monthlyRent: 12500, securityDeposit: 25000, totalBeds: 2, availableBeds: 1 }],
      amenities: ['wifi', 'laundry'], houseRules: ['Visitors must register at reception'], isApproved: true,
    } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  const leasePayload = demoOperations.find(([type]) => type === 'lease')?.[1];
  if (leasePayload) leasePayload.propertyId = property._id;
  for (const [type, payload] of demoOperations) {
    const identity = type === 'invoice' ? { 'payload.month': payload.month } : type === 'announcement' ? { 'payload.title': payload.title } : {};
    const existing = await StudentOperation.findOne({ tenantId: student._id, type, ...identity });
    if (!existing) await StudentOperation.create({ tenantId: student._id, ownerId: owner._id, type, payload });
    else if (!existing.ownerId) { existing.ownerId = owner._id; await existing.save(); }
  }
};

try {
  await seed();
} catch (error) {
  console.error(`Demo seed failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
