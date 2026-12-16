// builds the Express app. everything it needs is passed in (dependency
// injection), so tests can give it a test database, a fake token verifier,
// an in-memory notifier and a fixed "today"
const fs = require('node:fs');
const path = require('node:path');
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

function createApp({ config, pool, verifyToken, notifier, now = () => new Date(), staticDir = null }) {
  const itemRepo = createItemRepository(pool);
  const settingsRepo = createSettingsRepository(pool);
  const today = () => todayIn(config.timeZone, now());
  const { soonDays } = config;
  const jobContext = () => ({ itemRepo, settingsRepo, notifier, today: today(), soonDays, appUrl: config.appUrl });

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true); // behind CloudFront and the Elastic Beanstalk nginx proxy
  // the browser talks to cognito directly, so it's allowed as well as our own address.
  // no https upgrade: without cloudfront the app is served over plain http from elastic beanstalk
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'connect-src': ["'self'", 'https://*.amazonaws.com'],
          'upgrade-insecure-requests': null,
        },
      },
    }),
  );
  app.use(express.json({ limit: '20kb' }));
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  // in the deployed bundle the react build sits in public/ next to server.js
  if (staticDir && fs.existsSync(path.join(staticDir, 'index.html'))) {
    app.use(
      '/assets',
      express.static(path.join(staticDir, 'assets'), { immutable: true, maxAge: '365d' }),
    );
    app.use(express.static(staticDir, { index: 'index.html', maxAge: 0 }));
  } else {
    app.get('/', (req, res) => res.json({ name: 'Expiration Check API', docs: '/api' }));
  }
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
