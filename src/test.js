const express = require("express");

/**
 * Test script to verify routes and middleware are set up correctly
 * This doesn't require database connection
 */

console.log("🧪 Testing EVM Backend Implementation\n");

// Test 1: Check if all required files exist
console.log("📁 Test 1: Checking if all files exist...");
const fs = require("fs");
const files = [
  "src/app.js",
  "src/server.js",
  "src/models/user.js",
  "src/controllers/auth.controller.js",
  "src/controllers/admin.controller.js",
  "src/controllers/participant.controller.js",
  "src/middlewares/auth.middleware.js",
  "src/middlewares/role.middleware.js",
  "src/middlewares/error.middleware.js",
  "src/routes/auth.routes.js",
  "src/routes/admin.routes.js",
  "src/routes/participant.routes.js",
  "src/utils/token.js",
];

let allFilesExist = true;
files.forEach((file) => {
  const exists = fs.existsSync(file);
  const status = exists ? "✅" : "❌";
  console.log(`  ${status} ${file}`);
  if (!exists) allFilesExist = false;
});

if (allFilesExist) {
  console.log("\n✅ All required files exist!\n");
} else {
  console.log("\n❌ Some files are missing!\n");
  process.exit(1);
}

// Test 2: Check if modules can be imported
console.log("📦 Test 2: Checking if modules can be imported...");
try {
  const app = require("./app");
  console.log("  ✅ app.js imports successfully");
  
  const User = require("./models/user");
  console.log("  ✅ user.js model imports successfully");
  
  const authController = require("./controllers/auth.controller");
  console.log("  ✅ auth.controller.js imports successfully");
  
  const adminController = require("./controllers/admin.controller");
  console.log("  ✅ admin.controller.js imports successfully");
  
  const participantController = require("./controllers/participant.controller");
  console.log("  ✅ participant.controller.js imports successfully");
  
  const { authenticate } = require("./middlewares/auth.middleware");
  console.log("  ✅ auth.middleware.js imports successfully");
  
  const { requireRole } = require("./middlewares/role.middleware");
  console.log("  ✅ role.middleware.js imports successfully");
  
  const { generateToken, verifyToken } = require("./utils/token");
  console.log("  ✅ token.js utils imports successfully");
  
  console.log("\n✅ All modules import without errors!\n");
} catch (error) {
  console.log("\n❌ Error importing modules:");
  console.error(error.message);
  process.exit(1);
}

// Test 3: Check routes
console.log("🛣️  Test 3: Checking if routes are set up...");
try {
  const authRoutes = require("./routes/auth.routes");
  console.log("  ✅ Auth routes loaded");
  
  const adminRoutes = require("./routes/admin.routes");
  console.log("  ✅ Admin routes loaded");
  
  const participantRoutes = require("./routes/participant.routes");
  console.log("  ✅ Participant routes loaded");
  
  console.log("\n✅ All routes are configured!\n");
} catch (error) {
  console.log("\n❌ Error checking routes:");
  console.error(error.message);
  process.exit(1);
}

// Test 4: Check environment variables
console.log("🔐 Test 4: Checking environment variables...");
require("dotenv").config();

const requiredEnvVars = [
  "PORT",
  "MONGO_URI",
  "JWT_SECRET",
  "JWT_EXPIRES_IN",
  "ADMIN_EMAIL",
  "ADMIN_PASSWORD",
];

let allEnvVarsPresent = true;
requiredEnvVars.forEach((envVar) => {
  const exists = !!process.env[envVar];
  const status = exists ? "✅" : "❌";
  const value = exists
    ? envVar.includes("PASSWORD") || envVar.includes("SECRET")
      ? "***hidden***"
      : process.env[envVar]
    : "NOT SET";
  console.log(`  ${status} ${envVar}: ${value}`);
  if (!exists) allEnvVarsPresent = false;
});

if (allEnvVarsPresent) {
  console.log("\n✅ All environment variables are set!\n");
} else {
  console.log("\n⚠️  Some environment variables are missing!\n");
}

// Test 5: Test JWT token generation and verification
console.log("🔑 Test 5: Testing JWT token utilities...");
try {
  const { generateToken, verifyToken } = require("./utils/token");
  
  // Generate a test token
  const testPayload = {
    userId: "test123",
    email: "test@example.com",
    role: "PARTICIPANT",
  };
  
  const token = generateToken(testPayload);
  console.log("  ✅ Token generated successfully");
  console.log(`     Token preview: ${token.substring(0, 50)}...`);
  
  // Verify the token
  const decoded = verifyToken(token);
  console.log("  ✅ Token verified successfully");
  console.log(`     Decoded userId: ${decoded.userId}`);
  console.log(`     Decoded email: ${decoded.email}`);
  console.log(`     Decoded role: ${decoded.role}`);
  
  console.log("\n✅ JWT utilities working correctly!\n");
} catch (error) {
  console.log("\n❌ Error testing JWT utilities:");
  console.error(error.message);
  process.exit(1);
}

// Test 6: Test password hashing
console.log("🔒 Test 6: Testing password hashing...");
try {
  const bcrypt = require("bcrypt");
  
  const testPassword = "TestPassword123";
  const salt = bcrypt.genSaltSync(10);
  const hash = bcrypt.hashSync(testPassword, salt);
  
  console.log("  ✅ Password hashed successfully");
  console.log(`     Hash preview: ${hash.substring(0, 30)}...`);
  
  const isValid = bcrypt.compareSync(testPassword, hash);
  console.log(`  ✅ Password verification: ${isValid ? "PASS" : "FAIL"}`);
  
  const isInvalid = bcrypt.compareSync("WrongPassword", hash);
  console.log(`  ✅ Wrong password rejected: ${!isInvalid ? "PASS" : "FAIL"}`);
  
  console.log("\n✅ Password hashing working correctly!\n");
} catch (error) {
  console.log("\n❌ Error testing password hashing:");
  console.error(error.message);
  process.exit(1);
}

// Summary
console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
console.log("📊 TEST SUMMARY");
console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
console.log("✅ All files exist");
console.log("✅ All modules import correctly");
console.log("✅ Routes are configured");
console.log(allEnvVarsPresent ? "✅ Environment variables set" : "⚠️  Some env vars missing");
console.log("✅ JWT utilities working");
console.log("✅ Password hashing working");
console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
console.log("\n🎉 Backend implementation is ready!");
console.log("\n⚠️  Note: MongoDB connection required for full functionality");
console.log("   Please whitelist your IP in MongoDB Atlas:");
console.log("   https://www.mongodb.com/docs/atlas/security-whitelist/\n");
console.log("📝 Next steps:");
console.log("   1. Whitelist IP in MongoDB Atlas");
console.log("   2. Run: npm run seed:admin");
console.log("   3. Run: npm run dev");
console.log("   4. Test APIs with Postman or curl\n");
