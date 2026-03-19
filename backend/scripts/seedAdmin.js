require('dotenv').config();

const { connectDb } = require('../src/config/db');
const AdminUser = require('../src/models/AdminUser');

async function seed() {
  const email = process.env.ADMIN_SEED_EMAIL;
  const password = process.env.ADMIN_SEED_PASSWORD;

  if (!email || !password) {
    throw new Error('Missing ADMIN_SEED_EMAIL or ADMIN_SEED_PASSWORD in environment');
  }

  await connectDb();

  const normalizedEmail = String(email).trim().toLowerCase();

  const existing = await AdminUser.findOne({ email: normalizedEmail }).exec();
  if (existing) {
    // eslint-disable-next-line no-console
    console.log('Admin already exists, skipping seed.');
    process.exit(0);
  }

  const passwordHash = await AdminUser.hashPassword(password);

  await AdminUser.create({
    email: normalizedEmail,
    passwordHash,
    role: 'admin',
  });

  // eslint-disable-next-line no-console
  console.log('Seed admin created successfully.');
  process.exit(0);
}

seed().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Seed admin failed:', err.message || err);
  process.exit(1);
});

