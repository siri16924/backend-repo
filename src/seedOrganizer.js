require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/user');

async function createTestOrganizer() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    const email = 'test.organizer@club.com';
    const existing = await User.findOne({ email });
    
    if (existing) {
      console.log('⚠️  Organizer already exists');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('📧 Email:', email);
      console.log('🔑 Password: Organizer@123');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    } else {
      const organizer = new User({
        role: 'ORGANIZER',
        email: email,
        passwordHash: 'Organizer@123', // Will be hashed by pre-save hook
        organizerName: 'Tech Club IIIT',
        organizerType: 'CLUB',
        organizerDescription: 'Official Tech Club of IIIT',
        category: 'CLUB',
        isActive: true,
      });
      
      await organizer.save();
      console.log('✅ Test organizer created successfully!');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('📧 Email:', email);
      console.log('🔑 Password: Organizer@123');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

createTestOrganizer();
