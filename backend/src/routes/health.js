// health check (NFR2), used by the CI/CD smoke test, and an index of endpoints
const express = require('express');
const { VERSION: LIBRARY_VERSION } = require('@expiration-check/expiry-utils');
const { version } = require('../../package.json');

const ENDPOINTS = [
  'GET    /api/health',
  'GET    /api/items?location=&category=&status=&search=&sort=urgency|name|newest',
  'POST   /api/items',
  'GET    /api/items/:id',
  'PUT    /api/items/:id',
  'DELETE /api/items/:id',
  'GET    /api/dashboard',
  'GET    /api/suggestions/expiry?category=&location=&from=',
  'GET    /api/alerts/settings',
  'PUT    /api/alerts/settings',
  'POST   /api/alerts/send-now',
  'POST   /api/jobs/expiry-alerts   (x-job-secret header, used by the daily schedule)',
];

function healthRouter({ pool, config }) {
  const router = express.Router();

  router.get('/', (req, res) => {
    res.json({ name: 'Expiration Check API', version, endpoints: ENDPOINTS });
  });

  router.get('/health', async (req, res) => {
    let database = 'ok';
    try {
      await pool.query('SELECT 1');
    } catch {
      database = 'unavailable';
    }
    res.status(database === 'ok' ? 200 : 503).json({
      status: database === 'ok' ? 'ok' : 'degraded',
      database,
      version,
      libraryVersion: LIBRARY_VERSION,
      commit: config.commit,
      authMode: config.authMode,
    });
  });

  return router;
}

module.exports = { healthRouter };
