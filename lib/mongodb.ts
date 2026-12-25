import { MongoClient, Db } from 'mongodb';

const dbName = process.env.MONGODB_DB || 'resume_ai';

// Kept on `global` so hot reloads in development reuse the same connection.
const globalWithMongo = global as typeof globalThis & {
  _mongoClientPromise?: Promise<MongoClient>;
};

export function getClientPromise(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    return Promise.reject(new Error('MONGODB_URI environment variable is not defined.'));
  }

  if (!globalWithMongo._mongoClientPromise) {
    globalWithMongo._mongoClientPromise = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 }).connect().catch((error) => {
      // Forget a failed connection so the next request can try again.
      globalWithMongo._mongoClientPromise = undefined;
      throw error;
    });
  }

  return globalWithMongo._mongoClientPromise;
}

export async function getDatabase(): Promise<Db> {
  const connectedClient = await getClientPromise();
  return connectedClient.db(dbName);
}
