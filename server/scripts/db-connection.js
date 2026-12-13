import { createInterface } from 'node:readline/promises';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

// Shared by backup.js and restore.js. The database is the one in server/.env (MONGODB_URI), or,
// with --ask, a connection string pasted when asked (for production), which is never saved.
export async function connectFromArgs(args) {
  let uri;
  if (args.includes('--ask')) {
    const prompt = createInterface({ input: process.stdin, output: process.stdout });
    uri = (await prompt.question('Paste the MongoDB connection string: ')).trim();
    prompt.close();
  } else {
    dotenv.config({ quiet: true });
    uri = process.env.MONGODB_URI;
  }
  if (!uri || !/^mongodb(\+srv)?:\/\//.test(uri)) {
    console.error('No MongoDB connection string. Set MONGODB_URI in server/.env, or use --ask.');
    process.exit(1);
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  return mongoose.connection.db;
}

export const { EJSON } = mongoose.mongo.BSON;
export const disconnect = () => mongoose.disconnect();
