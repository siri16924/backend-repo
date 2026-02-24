// Check if organizers exist in database
// Run this in MongoDB Compass or playground

use('evm'); // Change to your database name

// Check total users count
const totalUsers = db.users.countDocuments();
console.log('Total users:', totalUsers);

// Check organizers
const organizers = db.users.find({ role: 'ORGANIZER' }).toArray();
console.log('\n=== ORGANIZERS ===');
console.log('Total organizers:', organizers.length);

if (organizers.length > 0) {
  console.log('\nOrganizer details:');
  organizers.forEach(org => {
    console.log(`- ID: ${org._id}`);
    console.log(`  Name: ${org.organizerName}`);
    console.log(`  Email: ${org.email}`);
    console.log(`  Category: ${org.category}`);
    console.log(`  isActive: ${org.isActive}`);
    console.log(`  Description: ${org.description || 'N/A'}`);
    console.log('');
  });
} else {
  console.log('❌ No organizers found in database!');
  console.log('\nTo create an organizer:');
  console.log('1. Login as admin');
  console.log('2. Go to Dashboard → Manage Users');
  console.log('3. Click "Create Organizer"');
  console.log('4. Fill in organizer details');
  console.log('5. Submit');
}

// Check all users by role
console.log('\n=== ALL USERS BY ROLE ===');
const usersByRole = db.users.aggregate([
  {
    $group: {
      _id: '$role',
      count: { $sum: 1 }
    }
  }
]).toArray();

usersByRole.forEach(role => {
  console.log(`${role._id}: ${role.count}`);
});

// Check active organizers specifically
const activeOrganizers = db.users.countDocuments({ 
  role: 'ORGANIZER', 
  isActive: true 
});
console.log(`\nActive organizers: ${activeOrganizers}`);
