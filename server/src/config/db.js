const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const env = require('./env');

let memoryServerInstance = null;
let memoryDbPath = null;

async function connectDatabase() {
  let uri = env.mongodbUri;

  if (env.useMemoryDb && env.nodeEnv !== 'production') {
    // Only used when explicitly opted in for local testing without external MongoDB
    const downloadDir = path.resolve(__dirname, '../../.mongodb-binaries');
    const tmpRoot = path.resolve(__dirname, '../../.mongodb-tmp');
    memoryDbPath = path.join(
      tmpRoot,
      `dev-${process.pid}-${crypto.randomBytes(4).toString('hex')}`
    );
    fs.mkdirSync(memoryDbPath, { recursive: true });
    process.env.MONGOMS_DOWNLOAD_DIR = downloadDir;

    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServerInstance = await MongoMemoryServer.create({
      binary: { downloadDir },
      instance: { dbPath: memoryDbPath },
    });
    uri = memoryServerInstance.getUri();
    console.log(`[DB] Started local MongoDB instance via mongodb-memory-server`);
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  if (env.nodeEnv !== 'test') {
    console.log(`[DB] Connected to MongoDB: ${mongoose.connection.host}/${mongoose.connection.name}`);
  }

  return mongoose.connection;
}

async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
  if (memoryDbPath && fs.existsSync(memoryDbPath)) {
    fs.rmSync(memoryDbPath, { recursive: true, force: true });
    memoryDbPath = null;
  }
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
};
