const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");
const User = require("../models/User");

dotenv.config();

async function main() {
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || "");
  const name = String(process.env.ADMIN_NAME || "ReWear Admin").trim();
  const phone = String(process.env.ADMIN_PHONE || "0000000000").trim();

  if (!email || !password) {
    console.error("ADMIN_EMAIL and ADMIN_PASSWORD are required.");
    process.exit(1);
  }

  if (password.length < 8) {
    console.error("ADMIN_PASSWORD must be at least 8 characters long.");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);

  let user = await User.findOne({ email });
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  if (user) {
    user.name = name || user.name;
    user.phone = phone || user.phone;
    user.password = hashedPassword;
    user.role = "admin";
    user.isActive = true;
    await user.save();
    console.log(`Admin account updated: ${email}`);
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
    console.log(`Admin account created: ${email}`);
  }

  await mongoose.disconnect();
}

main().catch((error) => {
  console.error("Failed to create/update admin account.");
  console.error(error.message);
  process.exit(1);
});
