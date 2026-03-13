const mongoose = require('mongoose');
require('dotenv').config();

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fitness-tracker');

// User schema (simplified for this script)
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  role: String,
  subscriptionStatus: String,
  subscriptionType: String,
  subscriptionEndDate: Date,
  createdAt: Date,
  updatedAt: Date
});

const User = mongoose.model('User', userSchema);

async function checkUsers() {
  try {
    console.log('🔍 Checking users in database...\n');
    
    const allUsers = await User.find({}).select('name email role subscriptionStatus subscriptionType subscriptionEndDate createdAt');
    
    console.log(`📊 Total users in database: ${allUsers.length}\n`);
    
    // Group by role
    const usersByRole = allUsers.reduce((acc, user) => {
      acc[user.role] = acc[user.role] || [];
      acc[user.role].push(user);
      return acc;
    }, {});
    
    Object.keys(usersByRole).forEach(role => {
      console.log(`👥 ${role.toUpperCase()} users (${usersByRole[role].length}):`);
      usersByRole[role].forEach((user, index) => {
        console.log(`   ${index + 1}. ${user.name} (${user.email})`);
        console.log(`      Subscription: ${user.subscriptionStatus || 'N/A'} (${user.subscriptionType || 'N/A'})`);
        console.log(`      End Date: ${user.subscriptionEndDate ? user.subscriptionEndDate.toLocaleDateString() : 'N/A'}`);
        console.log(`      Created: ${user.createdAt ? user.createdAt.toLocaleDateString() : 'N/A'}`);
        console.log('');
      });
    });
    
    // Check for recent additions
    const recentUsers = await User.find({
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Last 24 hours
    }).select('name email role createdAt');
    
    if (recentUsers.length > 0) {
      console.log('🕒 Users created in the last 24 hours:');
      recentUsers.forEach(user => {
        console.log(`   - ${user.name} (${user.email}) - ${user.role} - ${user.createdAt}`);
      });
    } else {
      console.log('🕒 No users created in the last 24 hours');
    }
    
  } catch (error) {
    console.error('❌ Error checking users:', error);
  } finally {
    mongoose.connection.close();
  }
}

checkUsers().catch(console.error); 