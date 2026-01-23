const mongoose = require('mongoose');
const Organization = require('../models/Organization');
const User = require('../models/User');

// Connect to MongoDB
const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI environment variable is not defined');
    }

    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

// Recalculate member counts for all organizations
const recalculateMemberCounts = async () => {
  try {
    console.log('Starting member count recalculation...');
    
    // First, let's see what collections exist
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('Available collections:', collections.map(c => c.name));
    
    const organizations = await Organization.find({});
    console.log(`Found ${organizations.length} organizations`);
    
    if (organizations.length > 0) {
      console.log('Organization details:');
      organizations.forEach(org => {
        console.log(`- ${org.name} (ID: ${org._id})`);
      });
    }
    
    const totalUsers = await User.countDocuments({});
    console.log(`Total users in database: ${totalUsers}`);
    
    for (const org of organizations) {
      const memberCount = await User.countDocuments({
        'organizations.organization_id': org._id
      });
      
      console.log(`Organization ${org.name}: ${memberCount} members found`);
      
      await Organization.findByIdAndUpdate(org._id, { member_count: memberCount });
      console.log(`Updated ${org.name}: ${memberCount} members`);
    }
    
    console.log('Member count recalculation completed!');
  } catch (error) {
    console.error('Error recalculating member counts:', error);
  } finally {
    mongoose.connection.close();
  }
};

// Run the script
connectDB().then(() => {
  recalculateMemberCounts();
});
