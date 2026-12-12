import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import User from '../src/models/User.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const demoUsers = [
  { name: 'Demo Student', email: 'student.demo@pgfinder.local', role: 'student', roomNumber: 'A-101' },
  { name: 'Demo Owner', email: 'owner.demo@pgfinder.local', role: 'owner', roomNumber: '' },
  { name: 'Demo Admin', email: 'admin.demo@pgfinder.local', role: 'admin', roomNumber: '' },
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
};

try {
  await seed();
} catch (error) {
  console.error(`Demo seed failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
