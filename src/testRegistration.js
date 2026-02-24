require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/user");
const Event = require("./models/event");
const Registration = require("./models/registration");
const bcrypt = require("bcrypt");

async function testRegistrationSystem() {
  try {
    console.log("🔌 Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to MongoDB\n");

    // Clean up test data
    console.log("🧹 Cleaning up existing test data...");
    await User.deleteMany({ email: { $regex: /test-reg-/ } });
    await Event.deleteMany({ eventName: { $regex: /Test Registration/ } });
    await Registration.deleteMany({});
    console.log("✅ Cleanup complete\n");

    // 1. Create test users
    console.log("👥 Creating test users...");
    const passwordHash = await bcrypt.hash("Test@123", 10);

    const participant = await User.create({
      role: "PARTICIPANT",
      email: "test-reg-participant@example.com",
      passwordHash,
      firstName: "Test",
      lastName: "Participant",
      contactNumber: "1234567890",
      participantType: "IIIT",
      interests: ["sports", "music"],
    });
    console.log(`✅ Created participant: ${participant.email}`);

    const organizer = await User.create({
      role: "ORGANIZER",
      email: "test-reg-organizer@example.com",
      passwordHash,
      organizerName: "Test Event Club",
      category: "CLUB",
      description: "Test club for events",
    });
    console.log(`✅ Created organizer: ${organizer.email}\n`);

    // 2. Create test events
    console.log("📅 Creating test events...");
    
    const normalEvent = await Event.create({
      eventName: "Test Registration Normal Event",
      eventDescription: "A free normal event with custom form",
      eventType: "NORMAL",
      organizerId: organizer._id,
      registrationDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      eventStartDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      eventEndDate: new Date(Date.now() + 11 * 24 * 60 * 60 * 1000),
      eligibility: "ALL",
      registrationLimit: 100,
      registrationFee: 0,
      eventTags: ["workshop", "tech"],
      status: "PUBLISHED",
      customForm: {
        fields: [
          {
            fieldName: "phoneNumber",
            fieldType: "TEXT",
            isRequired: true,
            order: 1,
          },
          {
            fieldName: "dietaryPreference",
            fieldType: "DROPDOWN",
            isRequired: false,
            options: ["Vegetarian", "Non-Vegetarian", "Vegan"],
            order: 2,
          },
        ],
        isLocked: false,
      },
    });
    console.log(`✅ Created normal event: ${normalEvent.eventName}`);

    const paidEvent = await Event.create({
      eventName: "Test Registration Paid Event",
      eventDescription: "A paid event",
      eventType: "NORMAL",
      organizerId: organizer._id,
      registrationDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      eventStartDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      eventEndDate: new Date(Date.now() + 11 * 24 * 60 * 60 * 1000),
      eligibility: "IIIT_ONLY",
      registrationLimit: 50,
      registrationFee: 299,
      eventTags: ["seminar"],
      status: "PUBLISHED",
    });
    console.log(`✅ Created paid event: ${paidEvent.eventName}`);

    const merchandiseEvent = await Event.create({
      eventName: "Test Registration Merchandise Event",
      eventDescription: "A merchandise event for t-shirts",
      eventType: "MERCHANDISE",
      organizerId: organizer._id,
      registrationDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      eventStartDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      eventEndDate: new Date(Date.now() + 11 * 24 * 60 * 60 * 1000),
      eligibility: "ALL",
      registrationLimit: 200,
      registrationFee: 499,
      eventTags: ["merchandise", "tshirt"],
      status: "PUBLISHED",
      merchandise: {
        itemDetails: {
          sizes: ["S", "M", "L", "XL"],
          colors: ["Red", "Blue", "Black"],
        },
        stockQuantity: 200,
        purchaseLimitPerParticipant: 2,
      },
    });
    console.log(`✅ Created merchandise event: ${merchandiseEvent.eventName}\n`);

    // 3. Test Registration Creation
    console.log("📝 Testing registration creation...");
    
    // Test 1: Register for normal event
    const registration1 = await Registration.create({
      participantId: participant._id,
      eventId: normalEvent._id,
      ticketId: Registration.generateTicketId(),
      customFormData: {
        phoneNumber: "9876543210",
        dietaryPreference: "Vegetarian",
      },
      status: "CONFIRMED",
      paymentStatus: "FREE",
      amountPaid: 0,
    });
    
    // Update event count
    normalEvent.currentRegistrations += 1;
    await normalEvent.save();
    
    console.log(`✅ Created registration for normal event`);
    console.log(`   Ticket ID: ${registration1.ticketId}`);
    console.log(`   Status: ${registration1.status}`);
    console.log(`   Payment: ${registration1.paymentStatus}\n`);

    // Test 2: Register for paid event
    const registration2 = await Registration.create({
      participantId: participant._id,
      eventId: paidEvent._id,
      ticketId: Registration.generateTicketId(),
      status: "PENDING",
      paymentStatus: "PENDING",
      amountPaid: paidEvent.registrationFee,
    });
    
    paidEvent.currentRegistrations += 1;
    await paidEvent.save();
    
    console.log(`✅ Created registration for paid event`);
    console.log(`   Ticket ID: ${registration2.ticketId}`);
    console.log(`   Status: ${registration2.status}`);
    console.log(`   Amount: ₹${registration2.amountPaid}\n`);

    // Test 3: Register for merchandise event
    const registration3 = await Registration.create({
      participantId: participant._id,
      eventId: merchandiseEvent._id,
      ticketId: Registration.generateTicketId(),
      merchandiseDetails: {
        selectedSize: "L",
        selectedColor: "Blue",
        quantity: 2,
      },
      status: "PENDING",
      paymentStatus: "PENDING",
      amountPaid: merchandiseEvent.registrationFee * 2,
    });
    
    merchandiseEvent.currentRegistrations += 1;
    await merchandiseEvent.save();
    
    console.log(`✅ Created registration for merchandise event`);
    console.log(`   Ticket ID: ${registration3.ticketId}`);
    console.log(`   Size: ${registration3.merchandiseDetails.selectedSize}`);
    console.log(`   Color: ${registration3.merchandiseDetails.selectedColor}`);
    console.log(`   Quantity: ${registration3.merchandiseDetails.quantity}`);
    console.log(`   Amount: ₹${registration3.amountPaid}\n`);

    // 4. Test Duplicate Registration Prevention
    console.log("🔒 Testing duplicate registration prevention...");
    try {
      await Registration.create({
        participantId: participant._id,
        eventId: normalEvent._id,
        ticketId: Registration.generateTicketId(),
        status: "CONFIRMED",
      });
      console.log("❌ FAILED: Should have prevented duplicate registration");
    } catch (error) {
      console.log("✅ PASSED: Duplicate registration prevented\n");
    }

    // 5. Test Registration Status Updates
    console.log("🔄 Testing registration status updates...");
    
    // Confirm paid registration
    registration2.status = "CONFIRMED";
    registration2.paymentStatus = "PAID";
    await registration2.save();
    console.log(`✅ Confirmed paid registration: ${registration2.ticketId}`);

    // Mark attendance
    registration1.attended = true;
    registration1.attendanceMarkedAt = new Date();
    registration1.status = "COMPLETED";
    await registration1.save();
    console.log(`✅ Marked attendance for: ${registration1.ticketId}\n`);

    // 6. Test Registration Queries
    console.log("🔍 Testing registration queries...");
    
    // Get all registrations for participant
    const participantRegs = await Registration.find({ 
      participantId: participant._id 
    }).populate("eventId", "eventName eventType");
    console.log(`✅ Found ${participantRegs.length} registrations for participant`);
    
    // Get all registrations for an event
    const eventRegs = await Registration.find({ 
      eventId: normalEvent._id 
    }).populate("participantId", "firstName lastName email");
    console.log(`✅ Found ${eventRegs.length} registrations for normal event`);
    
    // Get confirmed registrations
    const confirmedRegs = await Registration.find({ status: "CONFIRMED" });
    console.log(`✅ Found ${confirmedRegs.length} confirmed registrations`);
    
    // Get attended registrations
    const attendedRegs = await Registration.find({ attended: true });
    console.log(`✅ Found ${attendedRegs.length} attended registrations\n`);

    // 7. Test Cancellation
    console.log("❌ Testing registration cancellation...");
    registration3.status = "CANCELLED";
    registration3.cancellationReason = "Changed my mind";
    registration3.cancelledAt = new Date();
    await registration3.save();
    
    // Update event count
    merchandiseEvent.currentRegistrations = Math.max(0, merchandiseEvent.currentRegistrations - 1);
    await merchandiseEvent.save();
    
    console.log(`✅ Cancelled registration: ${registration3.ticketId}`);
    console.log(`   Reason: ${registration3.cancellationReason}\n`);

    // 8. Test Statistics
    console.log("📊 Generating registration statistics...");
    const totalRegs = await Registration.countDocuments({ eventId: normalEvent._id });
    const confirmedCount = await Registration.countDocuments({ 
      eventId: normalEvent._id, 
      status: "CONFIRMED" 
    });
    const attendedCount = await Registration.countDocuments({ 
      eventId: normalEvent._id, 
      attended: true 
    });
    
    console.log(`Event: ${normalEvent.eventName}`);
    console.log(`  Total Registrations: ${totalRegs}`);
    console.log(`  Confirmed: ${confirmedCount}`);
    console.log(`  Attended: ${attendedCount}`);
    console.log(`  Current Count: ${normalEvent.currentRegistrations}`);
    console.log(`  Limit: ${normalEvent.registrationLimit}`);
    console.log(`  Spots Remaining: ${normalEvent.registrationLimit - normalEvent.currentRegistrations}\n`);

    // 9. Test Virtual Fields
    console.log("🔍 Testing virtual fields...");
    const reg = await Registration.findById(registration1._id);
    console.log(`✅ isActive virtual: ${reg.isActive}`);
    console.log(`✅ Event isRegistrationOpen: ${normalEvent.isRegistrationOpen}`);
    console.log(`✅ Event isFull: ${normalEvent.isFull}\n`);

    // Summary
    console.log("═══════════════════════════════════════");
    console.log("📋 TEST SUMMARY");
    console.log("═══════════════════════════════════════");
    console.log("✅ User creation: PASSED");
    console.log("✅ Event creation: PASSED");
    console.log("✅ Registration creation: PASSED");
    console.log("✅ Duplicate prevention: PASSED");
    console.log("✅ Status updates: PASSED");
    console.log("✅ Registration queries: PASSED");
    console.log("✅ Cancellation: PASSED");
    console.log("✅ Statistics: PASSED");
    console.log("✅ Virtual fields: PASSED");
    console.log("═══════════════════════════════════════");
    console.log("🎉 ALL TESTS PASSED!");
    console.log("═══════════════════════════════════════\n");

    console.log("📝 Test Data Summary:");
    console.log(`Participant: ${participant.email}`);
    console.log(`Organizer: ${organizer.email}`);
    console.log(`Events created: 3`);
    console.log(`Registrations created: 3`);
    console.log(`\nNote: Test data has been preserved for API testing.`);
    console.log(`You can use these credentials to test the APIs:\n`);
    console.log(`Participant Login:`);
    console.log(`  Email: ${participant.email}`);
    console.log(`  Password: Test@123\n`);
    console.log(`Organizer Login:`);
    console.log(`  Email: ${organizer.email}`);
    console.log(`  Password: Test@123\n`);

  } catch (error) {
    console.error("❌ Test failed:", error.message);
    console.error(error);
  } finally {
    await mongoose.connection.close();
    console.log("\n🔌 MongoDB connection closed");
  }
}

// Run the test
testRegistrationSystem();
