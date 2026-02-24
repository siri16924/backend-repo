require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/user");
const { generateToken } = require("./utils/token");

/**
 * Demo script to test authentication system
 * This creates sample users for testing
 */
const testAuth = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to MongoDB\n");
    
    // 1. Create Admin (if not exists)
    console.log("1️⃣  Creating Admin user...");
    let admin = await User.findOne({ role: "ADMIN" });
    
    if (!admin) {
      admin = new User({
        role: "ADMIN",
        email: process.env.ADMIN_EMAIL || "admin@evm.com",
        passwordHash: process.env.ADMIN_PASSWORD || "Admin@123",
      });
      await admin.save();
      console.log("✅ Admin created:", admin.email);
    } else {
      console.log("✅ Admin exists:", admin.email);
    }
    
    // 2. Create Test Organizer
    console.log("\n2️⃣  Creating Test Organizer...");
    let organizer = await User.findOne({ email: "techclub@example.com" });
    
    if (!organizer) {
      organizer = new User({
        role: "ORGANIZER",
        email: "techclub@example.com",
        passwordHash: "Organizer@123",
        organizerName: "Tech Club IIIT",
        category: "CLUB",
        description: "Technology and Innovation Club",
        contactEmail: "contact@techclub.com",
        contactPhone: "+919876543210",
      });
      await organizer.save();
      console.log("✅ Organizer created:", organizer.email);
    } else {
      console.log("✅ Organizer exists:", organizer.email);
    }
    
    // 3. Create Test IIIT Participant
    console.log("\n3️⃣  Creating Test IIIT Participant...");
    let iiitParticipant = await User.findOne({
      email: "student@iiit.ac.in",
    });
    
    if (!iiitParticipant) {
      iiitParticipant = new User({
        role: "PARTICIPANT",
        email: "student@iiit.ac.in",
        passwordHash: "Student@123",
        firstName: "Ramesh",
        lastName: "Kumar",
        contactNumber: "+919876543211",
        participantType: "IIIT",
        college: "IIIT Hyderabad",
        interests: ["Coding", "AI", "Web Development"],
      });
      await iiitParticipant.save();
      console.log("✅ IIIT Participant created:", iiitParticipant.email);
    } else {
      console.log("✅ IIIT Participant exists:", iiitParticipant.email);
    }
    
    // 4. Create Test Non-IIIT Participant
    console.log("\n4️⃣  Creating Test Non-IIIT Participant...");
    let externalParticipant = await User.findOne({
      email: "external@gmail.com",
    });
    
    if (!externalParticipant) {
      externalParticipant = new User({
        role: "PARTICIPANT",
        email: "external@gmail.com",
        passwordHash: "External@123",
        firstName: "Priya",
        lastName: "Sharma",
        contactNumber: "+919876543212",
        participantType: "NON_IIIT",
        college: "XYZ University",
        interests: ["Design", "Marketing"],
      });
      await externalParticipant.save();
      console.log("✅ Non-IIIT Participant created:", externalParticipant.email);
    } else {
      console.log("✅ Non-IIIT Participant exists:", externalParticipant.email);
    }
    
    // Generate sample tokens
    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("🔑 TEST CREDENTIALS & TOKENS");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    
    console.log("\n👑 ADMIN:");
    console.log("Email:", admin.email);
    console.log("Password: Admin@123");
    const adminToken = generateToken({
      userId: admin._id,
      email: admin.email,
      role: admin.role,
    });
    console.log("Token:", adminToken.substring(0, 50) + "...");
    
    console.log("\n🏢 ORGANIZER:");
    console.log("Email:", organizer.email);
    console.log("Password: Organizer@123");
    const organizerToken = generateToken({
      userId: organizer._id,
      email: organizer.email,
      role: organizer.role,
    });
    console.log("Token:", organizerToken.substring(0, 50) + "...");
    
    console.log("\n🎓 IIIT PARTICIPANT:");
    console.log("Email:", iiitParticipant.email);
    console.log("Password: Student@123");
    const iiitToken = generateToken({
      userId: iiitParticipant._id,
      email: iiitParticipant.email,
      role: iiitParticipant.role,
    });
    console.log("Token:", iiitToken.substring(0, 50) + "...");
    
    console.log("\n👤 NON-IIIT PARTICIPANT:");
    console.log("Email:", externalParticipant.email);
    console.log("Password: External@123");
    const externalToken = generateToken({
      userId: externalParticipant._id,
      email: externalParticipant.email,
      role: externalParticipant.role,
    });
    console.log("Token:", externalToken.substring(0, 50) + "...");
    
    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("✅ Test users created successfully!");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("\n📝 You can now test the API with these credentials");
    console.log("🚀 Use POST /api/auth/login to get fresh tokens\n");
    
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
};

testAuth();
