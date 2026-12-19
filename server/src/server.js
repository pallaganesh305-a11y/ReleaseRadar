const env = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/db');
const app = require('./app');

async function startServer() {
  try {
    await connectDatabase();

    if (process.env.SEED_ON_BOOT === 'true' && env.nodeEnv !== 'production') {
      const { seedDatabase } = require('./scripts/seed');
      await seedDatabase({ silent: false });
    }

    const server = app.listen(env.port, () => {
      console.log(`[SERVER] ReleaseRadar API listening on port ${env.port} (${env.nodeEnv})`);
    });

    const shutdown = async (signal) => {
      console.log(`[SERVER] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[SERVER] Failed to start:', error);
    process.exit(1);
  }
}

startServer();
