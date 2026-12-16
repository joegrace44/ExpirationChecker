// starts the API. Elastic Beanstalk runs this with `node server.js` (bundled)
// and sets PORT; locally `npm run dev` uses port 3000
const path = require('node:path');
const { createApp } = require('./app');
const { loadConfig } = require('./config');
const { createPool, migrate } = require('./db');
const { createVerifier } = require('./middleware/auth');
const { createNotifier } = require('./services/notifier');

async function migrateWithRetry(pool, attempts = 10) {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      await migrate(pool);
      console.log('Database ready.');
      return;
    } catch (err) {
      console.error(`Database not ready (attempt ${attempt}/${attempts}): ${err.message}`);
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
  console.error('Giving up on database migrations; /api/health will report the database as unavailable.');
}

function main() {
  const config = loadConfig();
  const pool = createPool(config.db);
  const app = createApp({
    config,
    pool,
    verifyToken: createVerifier(config),
    notifier: createNotifier(config),
    staticDir: path.join(__dirname, 'public'),
  });

  const server = app.listen(config.port, () => {
    console.log(`Expiration Check API on port ${config.port} (auth: ${config.authMode}, commit: ${config.commit})`);
  });
  migrateWithRetry(pool);

  const shutdown = () => {
    server.close(() => pool.end().finally(() => process.exit(0)));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main();
