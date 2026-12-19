const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');

const downloadDir = path.resolve(__dirname, '../.mongodb-binaries');
const tmpRoot = path.resolve(__dirname, '../.mongodb-tmp');
process.env.MONGOMS_DOWNLOAD_DIR = downloadDir;

const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;
let dbPath;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  dbPath = path.join(tmpRoot, `jest-${process.pid}-${crypto.randomBytes(4).toString('hex')}`);
  fs.mkdirSync(dbPath, { recursive: true });

  mongoServer = await MongoMemoryServer.create({
    binary: {
      downloadDir,
    },
    instance: {
      dbPath,
    },
  });
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

afterEach(async () => {
  const { collections } = mongoose.connection;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
  if (dbPath && fs.existsSync(dbPath)) {
    fs.rmSync(dbPath, { recursive: true, force: true });
  }
});
