import mongoose from 'mongoose';

export async function connectDatabase(connectionString) {
  if (!connectionString) {
    throw new Error('MONGODB_URI is required');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(connectionString, {
    serverSelectionTimeoutMS: 2000,
    connectTimeoutMS: 2000,
  });
}
