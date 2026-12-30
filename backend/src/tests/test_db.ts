import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

let mongoServer: MongoMemoryServer;

// Tests use their own database in memory, so real data is never touched
const connectTestDb = async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
};

const closeTestDb = async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
};

export { closeTestDb, connectTestDb };
