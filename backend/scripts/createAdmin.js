const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

/**
 * Ensures the admin user exists with the configured credentials.
 * Uses ADMIN_EMAIL (trimmed + lowercased) as the unique key.
 * Updates name, password (re-hashed), phone, role=admin, isActive=true if found.
 * Creates new admin if not found.
 * Returns { created: boolean, email: string }
 */
async function ensureAdmin() {
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || "");
  const name = String(process.env.ADMIN_NAME || "ReWear Admin").trim();
  const phone = String(process.env.ADMIN_PHONE || "0000000000").trim();

  if (!email || !password) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required in environment variables.");
  }

  if (password.length < 8) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters long.");
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  let user = await User.findOne({ email });

  if (user) {
    user.name = name || user.name;
    user.phone = phone || user.phone;
    user.password = hashedPassword;
    user.role = "admin";
    user.isActive = true;
    await user.save();
    console.log(`[admin-seed] Admin account updated: ${email}`);
    return { created: false, email };
  } else {
    user = new User({
      name,
      email,
      phone,
      password: hashedPassword,
      role: "admin",
      isActive: true
    });
    await user.save();
    console.log(`[admin-seed] Admin account created: ${email}`);
    return { created: true, email };
  }
}

// CLI entry point
if (require.main === module) {
  require("dotenv").config();

  async function run() {
    try {
      await mongoose.connect(process.env.MONGO_URI);
      await ensureAdmin();
      await mongoose.disconnect();
      process.exit(0);
    } catch (error) {
      console.error("[admin-seed] Failed:", error.message);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    }
  }

  run();
}

module.exports = { ensureAdmin };
