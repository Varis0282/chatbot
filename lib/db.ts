import { MongoClient, ServerApiVersion } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri) {
  // In server runtimes, we can throw; API will handle
}

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

if (!global._mongoClientPromise) {
  client = new MongoClient(uri || "", {
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    },
  });
  global._mongoClientPromise = client.connect();
}

clientPromise = global._mongoClientPromise!;

export async function getDb() {
  const cli = await clientPromise;
  // default DB name if not present in URI, fall back
  const dbName = process.env.MONGODB_DB || (new URL(process.env.MONGODB_URI || "mongodb://localhost:27017/ai_chatbot").pathname.replace("/", "") || "ai_chatbot");
  return cli.db(dbName);
}


