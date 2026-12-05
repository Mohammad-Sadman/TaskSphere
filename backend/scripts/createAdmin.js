/**
 * One-time helper to create the first Admin account.
 * Admins are intentionally NOT self-registrable from the app for security reasons.
 *
 * Usage:
 *   node backend/scripts/createAdmin.js "Admin Name" admin@example.com "StrongPassword123"
 *
 * Reads MONGODB_URI / JWT_SECRET from backend/.env (same file the server already uses).
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const Admin = require('../models/Admin');

const [name, email, password] = process.argv.slice(2);

if (!name || !email || !password) {
  console.error('Usage: node backend/scripts/createAdmin.js "Admin Name" admin@example.com "Password123"');
  process.exit(1);
}

(async () => {
  try {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      console.error('MONGODB_URI is not set in backend/.env');
      process.exit(1);
    }
    await mongoose.connect(uri);

    const existing = await Admin.findOne({ email });
    if (existing) {
      console.log(`An admin with email ${email} already exists.`);
      process.exit(0);
    }

    const admin = await Admin.create({ name, email, password });
    console.log(`Admin account created: ${admin.email}`);
    process.exit(0);
  } catch (error) {
    console.error('Failed to create admin:', error.message);
    process.exit(1);
  }
})();
