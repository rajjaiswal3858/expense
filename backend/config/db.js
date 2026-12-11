// config/db.js
// Connects our app to MongoDB using Mongoose.

const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    console.error('   Is MongoDB running? Check MONGO_URI in backend/.env');
    process.exit(1); // Stop the app - it cannot work without a database
  }
};

module.exports = connectDB;
