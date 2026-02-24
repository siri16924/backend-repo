// Fix inactive organizers - Set isActive to true
use('evm'); // Change to your database name if different

console.log('=== Fixing Inactive Organizers ===\n');

// Find all inactive organizers
const inactiveOrganizers = db.users.find({ 
  role: 'ORGANIZER', 
  isActive: false 
}).toArray();

console.log(`Found ${inactiveOrganizers.length} inactive organizers:`);
inactiveOrganizers.forEach(org => {
  console.log(`- ${org.organizerName} (${org.email})`);
});

// Update all organizers to be active
const result = db.users.updateMany(
  { role: 'ORGANIZER', isActive: false },
  { $set: { isActive: true } }
);

console.log(`\n✅ Updated ${result.modifiedCount} organizers to active status`);

// Verify the fix
const activeCount = db.users.countDocuments({ role: 'ORGANIZER', isActive: true });
const inactiveCount = db.users.countDocuments({ role: 'ORGANIZER', isActive: false });

console.log('\n=== Verification ===');
console.log(`Active organizers: ${activeCount}`);
console.log(`Inactive organizers: ${inactiveCount}`);

if (inactiveCount === 0) {
  console.log('\n🎉 All organizers are now active!');
  console.log('👉 Refresh the Browse Organizers page to see them.');
} else {
  console.log('\n⚠️ Some organizers are still inactive.');
}
