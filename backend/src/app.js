// builds the Express app. everything it needs is passed in (dependency
// injection), so tests can give it a test database, a fake token verifier,
// an in-memory notifier and a fixed "today"
const express = require('express');
const helmet = require('helmet');
const { todayIn } = require('@expiration-check/expiry-utils');
const { errorHandler, notFoundHandler } = require('./errors');
const { requireAuth } = require('./middleware/auth');
const { createItemRepository } = require('./repositories/itemRepository');
const { createSettingsRepository } = require('./repositories/settingsRepository');
const { alertsRouter, jobsRouter } = require('./routes/alerts');
const { dashboardRouter } = require('./routes/dashboard');
const { healthRouter } = require('./routes/health');
const { itemsRouter } = require('./routes/items');
const { suggestionsRouter } = require('./routes/suggestions');

function createApp({ config, pool, verifyToken, notifier, now = () => new Date() }) {
  const itemRepo = createItemRepository(pool);
  const settingsRepo = createSettingsRepository(pool);
  const today = () => todayIn(config.timeZone, now());
  const { soonDays } = config;
  const jobContext = () => ({ itemRepo, settingsRepo, notifier, today: today(), soonDays, appUrl: config.appUrl });

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true); // behind CloudFront and the Elastic Beanstalk nginx proxy
  app.use(helmet());
  app.use(express.json({ limit: '20kb' }));
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  app.get('/', (req, res) => res.json({ name: 'Expiration Check API', docs: '/api' }));
  app.use('/api', healthRouter({ pool, config }));
  app.use('/api/jobs', jobsRouter({ jobSecret: config.jobSecret, notifier, jobContext }));

  const auth = requireAuth(verifyToken);
  app.use('/api/items', auth, itemsRouter({ itemRepo, today, soonDays }));
  app.use('/api/dashboard', auth, dashboardRouter({ itemRepo, today, soonDays }));
  app.use('/api/suggestions', auth, suggestionsRouter({ today }));
  app.use('/api/alerts', auth, alertsRouter({ settingsRepo, notifier, jobContext }));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
