import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';

function getMongoUri(): string {
  if (process.env.MONGODB_URI) {
    return process.env.MONGODB_URI;
  }
  try {
    for (const file of ['.env.local', '.env']) {
      const fullPath = path.resolve(process.cwd(), file);
      if (fs.existsSync(fullPath)) {
        const lines = fs.readFileSync(fullPath, 'utf8').split('\n');
        for (const line of lines) {
          const m = line.match(/^\s*MONGODB_URI\s*=\s*(.*)?\s*$/);
          if (m && m[1]) {
            let val = m[1].trim();
            if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
              val = val.slice(1, -1);
            }
            process.env.MONGODB_URI = val;
            return val;
          }
        }
      }
    }
  } catch { }
  return process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/electrapath';
}

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined;
}

let cached = global.mongooseCache;

if (!cached) {
  cached = global.mongooseCache = { conn: null, promise: null };
}

export async function connectToDatabase() {
  if (cached?.conn && cached.conn.connection.readyState === 1) {
    return cached.conn;
  }

  const uri = getMongoUri();

  if (!cached?.promise) {
    cached!.promise = mongoose.connect(uri, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      family: 4, // IPv6 timeout issues ko bypass karne ke liye
    }).then((mongooseInstance) => {
      console.log("✅ MongoDB Connected Successfully!");
      return mongooseInstance;
    }).catch((err) => {
      cached!.promise = null;
      console.error("❌ Exact Reason:", JSON.stringify(err.reason, null, 2));
      throw err;
    });
  }

  try {
    cached!.conn = await cached!.promise;
  } catch (e) {
    cached!.promise = null;
    throw e;
  }

  return cached!.conn;
}
