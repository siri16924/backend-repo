require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/user");

/**
 * Seed script to create the admin user (first user in the system)
 */
const seedAdmin = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to MongoDB");
    
    // Check if admin already exists
    const existingAdmin = await User.findOne({ role: "ADMIN" });
    
    if (existingAdmin) {
      console.log("⚠️  Admin user already exists");
      console.log("Email:", existingAdmin.email);
      process.exit(0);
    }
    
    // Get admin credentials from env
    const adminEmail = process.env.ADMIN_EMAIL || "admin@evm.com";
    const adminPassword = process.env.ADMIN_PASSWORD || "Admin@123";
    
    // Create admin user
    const admin = new User({
      role: "ADMIN",
      email: adminEmail,
      passwordHash: adminPassword, // Will be hashed by pre-save hook
      isActive: true,
    });
    
    await admin.save();
    
    console.log("✅ Admin user created successfully!");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("📧 Email:", adminEmail);
    console.log("🔑 Password:", adminPassword);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("⚠️  Please change the password after first login!");
    
    process.exit(0);
  } catch (error) {
    console.error("❌ Error seeding admin:", error.message);
    process.exit(1);
  }
};

seedAdmin();
