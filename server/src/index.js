import 'dotenv/config';
import path from 'node:path';
import app from './app.js';
import { connectDatabase } from './config/db.js';
import { MongoMemoryServer } from 'mongodb-memory-server';

const port = process.env.PORT || 5000;
const persistentDbPath = path.resolve(process.cwd(), 'data', 'mongo-db');

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function createPersistentFallbackServer() {
  return MongoMemoryServer.create({
    instance: {
      dbPath: persistentDbPath,
    },
  });
}

async function startServer() {
  let memoryServer = null;
  let mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    memoryServer = await createPersistentFallbackServer();
    mongoUri = memoryServer.getUri('task-tracker');
    console.log(`No MONGODB_URI detected. Using a persistent local MongoDB data directory at ${persistentDbPath}.`);
  }

  const maxAttempts = process.env.MONGODB_URI ? 10 : 1;
  let attempt = 0;
  let lastError = null;

  while (attempt < maxAttempts) {
    try {
      await connectDatabase(mongoUri);
      lastError = null;
      break;
    } catch (error) {
      lastError = error;
      attempt += 1;

      if (attempt >= maxAttempts) {
        break;
      }

      await delay(1000);
    }
  }

  if (lastError) {
    if (process.env.MONGODB_URI) {
      console.warn(`MongoDB connection failed for ${mongoUri}. Falling back to persistent local storage.`);
      console.warn(lastError.message);

      if (memoryServer) {
        await memoryServer.stop();
      }

      memoryServer = await createPersistentFallbackServer();
      mongoUri = memoryServer.getUri('task-tracker');
      await connectDatabase(mongoUri);
    } else {
      throw lastError;
    }
  }

  app.listen(port, () => {
    console.log(`Task Tracker API running on port ${port}`);
  });

  if (memoryServer) {
    process.on('SIGINT', async () => {
      await memoryServer.stop();
      process.exit(0);
    });
  }
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
