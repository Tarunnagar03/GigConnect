/**
 * Database Configuration
 * ─────────────────────────────────────────────────────────────────
 * To switch databases, change only the MONGO_URI in your .env file:
 *
 *  Local (MongoDB Compass):  mongodb://localhost:27017/gigconnect
 *  MongoDB Atlas (Cloud):    mongodb+srv://<user>:<pass>@cluster.mongodb.net/gigconnect
 *  Future (Supabase/other):  Update connection logic below only
 * ─────────────────────────────────────────────────────────────────
 */

import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      // These options ensure stability across all environments
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    console.log(`📦 Database: ${conn.connection.name}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    process.exit(1); // Exit process on DB failure
  }
};

// Graceful disconnect on app shutdown
process.on('SIGINT', async () => {
  await mongoose.connection.close();
  console.log('🔌 MongoDB disconnected on app termination');
  process.exit(0);
});

export default connectDB;
