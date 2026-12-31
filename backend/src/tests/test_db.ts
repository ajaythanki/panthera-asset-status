import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";

let mongoServer: MongoMemoryReplSet;

// Tests use their own database in memory, so real data is never touched
const connectTestDb = async () => {
  // Transactions work only with a replica set, one server is enough for it
  mongoServer = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongoServer.getUri());
};

const closeTestDb = async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
};

export { closeTestDb, connectTestDb };
