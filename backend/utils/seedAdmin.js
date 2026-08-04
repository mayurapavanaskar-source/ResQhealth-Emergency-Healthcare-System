// utils/seedAdmin.js
// Run with: npm run seed:admin
// Creates a default admin account using credentials from .env (ADMIN_EMAIL / ADMIN_PASSWORD)

require("dotenv").config();
const connectDB = require("../config/db");
const User = require("../models/User");
const mongoose = require("mongoose");

const run = async () => {
  await connectDB();

  const email = (process.env.ADMIN_EMAIL || "admin@ehrs.com").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "Admin@12345";
  const name = process.env.ADMIN_NAME || "System Admin";

  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`Admin already exists: ${email}`);
  } else {
    await User.create({ name, email, password, role: "admin" });
    console.log(`Admin created: ${email} / ${password}`);
  }

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
