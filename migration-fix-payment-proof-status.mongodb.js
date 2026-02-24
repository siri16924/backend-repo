// MongoDB Migration Script: Fix Payment Proof Status for Existing Registrations
// Run this in MongoDB Compass, MongoDB Shell, or through the playground

// This script updates all paid registrations that have:
// - paymentStatus = "PENDING" (meaning it's a paid event)
// - paymentProofStatus = "NOT_REQUIRED" (incorrect default value)
// 
// It changes paymentProofStatus to "PENDING" so they appear in the organizer's payment review page

use('evm'); // Change to your database name if different

// Preview the registrations that will be updated
print("=== Registrations to be updated ===");
const toUpdate = db.registrations.find({
  paymentStatus: "PENDING",
  paymentProofStatus: "NOT_REQUIRED"
}).toArray();

print(`Found ${toUpdate.length} registrations to update`);

if (toUpdate.length > 0) {
  print("\nSample records:");
  toUpdate.slice(0, 5).forEach(reg => {
    print(`- Ticket: ${reg.ticketId}, Event: ${reg.eventId}, PaymentStatus: ${reg.paymentStatus}, PaymentProofStatus: ${reg.paymentProofStatus}`);
  });

  print("\n=== Running migration ===");
  const result = db.registrations.updateMany(
    { 
      paymentStatus: "PENDING",
      paymentProofStatus: "NOT_REQUIRED"
    },
    { 
      $set: { paymentProofStatus: "PENDING" }
    }
  );

  print(`\n✅ Migration complete!`);
  print(`Matched: ${result.matchedCount}`);
  print(`Modified: ${result.modifiedCount}`);

  // Verify the update
  print("\n=== Verification ===");
  const verifyCount = db.registrations.countDocuments({
    paymentStatus: "PENDING",
    paymentProofStatus: "NOT_REQUIRED"
  });
  print(`Remaining incorrect registrations: ${verifyCount}`);
  
  if (verifyCount === 0) {
    print("✅ All paid registrations now have correct paymentProofStatus");
  } else {
    print("⚠️ Some registrations still need fixing");
  }
} else {
  print("\n✅ No registrations need updating. All good!");
}

// Optional: Show statistics
print("\n=== Current Status Statistics ===");
const stats = db.registrations.aggregate([
  {
    $group: {
      _id: {
        paymentStatus: "$paymentStatus",
        paymentProofStatus: "$paymentProofStatus"
      },
      count: { $sum: 1 }
    }
  },
  { $sort: { "_id.paymentStatus": 1, "_id.paymentProofStatus": 1 } }
]).toArray();

print("Payment Status Distribution:");
stats.forEach(stat => {
  print(`  ${stat._id.paymentStatus} / ${stat._id.paymentProofStatus}: ${stat.count}`);
});
