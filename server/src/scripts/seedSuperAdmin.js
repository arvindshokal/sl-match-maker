import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';

async function seed() {
  const email = process.env.SUPERADMIN_EMAIL || 'superadmin@example.com';
  const password = process.env.SUPERADMIN_PASSWORD || 'changeme123';
  const name = process.env.SUPERADMIN_NAME || 'Super Admin';

  await connectDB(process.env.MONGODB_URI);

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    console.log(`SuperAdmin already exists: ${email}`);
    await mongoose.disconnect();
    return;
  }

  const passwordHash = await User.hashPassword(password);
  await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: 'superadmin',
    companyId: null,
  });

  console.log(`Created SuperAdmin: ${email}`);
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
