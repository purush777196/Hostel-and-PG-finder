import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import User from '../src/models/User.js';
import StudentOperation from '../src/models/StudentOperation.js';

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
  for (const [type, payload] of demoOperations) {
    const key = type === 'invoice' ? payload.month : payload.title || type;
    const existing = await StudentOperation.findOne({ tenantId: student._id, type, 'payload.month': type === 'invoice' ? key : undefined, 'payload.title': type === 'announcement' ? key : undefined });
    if (!existing) await StudentOperation.create({ tenantId: student._id, type, payload });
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
