import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  // Do not throw at import time in Next.js; throw when connecting if needed.
}

declare global {
  // eslint-disable-next-line no-var
  var _mongooseConnPromise: Promise<typeof mongoose> | undefined;
}

export async function connectMongoose() {
  if (!global._mongooseConnPromise) {
    if (!MONGODB_URI) throw new Error("MONGODB_URI not set");
    global._mongooseConnPromise = mongoose.connect(MONGODB_URI, {
      // options can be added here if needed
    });
  }
  return global._mongooseConnPromise;
}


