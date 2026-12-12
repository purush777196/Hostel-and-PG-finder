import mongoose from 'mongoose';

let memoryServer = null;

/**
 * Reusable MongoDB Connection Module
 * Connects to MongoDB using MONGO_URI (or legacy MONGODB_URI).
 * In development, falls back to an in-memory MongoDB instance if the local DB is unreachable,
 * and handles connection failures gracefully without crashing the server.
 */
export const connectDB = async () => {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;

  if (!uri) {
    console.warn('[Database] WARNING: MONGO_URI environment variable is not defined.');
    console.warn('[Database] Database connection skipped. Health check remains operational.');
    return null;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });

    console.log(`[Database] MongoDB Connected: ${conn.connection.host}:${conn.connection.port}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error(`[Database] MongoDB Connection Failed: ${error.message}`);

    if (process.env.NODE_ENV === 'development') {
      try {
        const { MongoMemoryServer } = await import('mongodb-memory-server');
        memoryServer = await MongoMemoryServer.create();
        const memUri = memoryServer.getUri();
        const conn = await mongoose.connect(memUri);
        console.warn('[Database] Started in-memory MongoDB fallback for local development.');
        console.warn('[Database] Data is non-persistent. Start local MongoDB or set an Atlas URI in server/.env for persistence.');
        return conn;
      } catch (memError) {
        console.error(`[Database] In-memory MongoDB fallback failed: ${memError.message}`);
      }
    }

    console.warn('[Database] Application running in degraded database mode.');
    return null;
  }
};

/**
 * Disconnect MongoDB connection gracefully
 */
export const disconnectDB = async () => {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      console.log('[Database] MongoDB disconnected cleanly.');
    }
    if (memoryServer) {
      await memoryServer.stop();
      memoryServer = null;
    }
  } catch (error) {
    console.error(`[Database] Error during MongoDB disconnect: ${error.message}`);
  }
};

// Event listeners for connection monitoring
mongoose.connection.on('disconnected', () => {
  console.warn('[Database] MongoDB connection lost.');
});

mongoose.connection.on('error', (err) => {
  console.error(`[Database] MongoDB runtime error: ${err.message}`);
});

export default connectDB;
