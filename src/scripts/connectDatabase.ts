import mongoose from 'mongoose';
import { databaseDriver } from '@/src/lib/database/driver';
import { sqlite } from '@/src/lib/database/sqlite';
import { watchStorage } from '@/models/Storage';

const clientOptions = { serverApi: { version: '1' as const, strict: true, deprecationErrors: true } };

async function connectDatabase() {
  try {
    if (databaseDriver === 'sqlite') {
      sqlite();
    } else {
      await mongoose.connect(process.env.MONGODB_URI, {
        ...clientOptions,
        dbName: process.env.MONGODB_NAME
      });
      watchStorage();
    }

    logger.log('database', `Connected to ${databaseDriver}.`);
  } catch (error) {
    logger.error('Failed to connect to database:');
    logger.error(error);

    process.exit(1);
  }
}

export default connectDatabase;
