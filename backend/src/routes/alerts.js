// email alert settings for the signed-in user, plus the endpoint the daily
// scheduled job calls
const crypto = require('node:crypto');
const express = require('express');
const { HttpError } = require('../errors');
const { validate } = require('../middleware/validate');
const { runExpiryAlerts } = require('../services/alertService');
const { alertSettingsSchema } = require('../validation/schemas');

function requireNotifier(notifier) {
  if (!notifier.configured) {
    throw new HttpError(503, 'alerts_unavailable', 'Email alerts aren’t set up on this server.');
  }
}

function alertsRouter({ settingsRepo, notifier, jobContext }) {
  const router = express.Router();

  async function describe(user) {
    const settings = await settingsRepo.get(user.id);
    if (!settings?.enabled || !notifier.configured) {
      return { enabled: false, status: 'off', email: settings?.email ?? user.email, available: notifier.configured };
    }
    const status = await notifier.status(settings.subscriptionArn);
    return { enabled: true, status, email: settings.email, available: true };
  }

  router.get('/settings', async (req, res) => {
    res.json(await describe(req.user));
  });

  router.put('/settings', validate(alertSettingsSchema), async (req, res) => {
    requireNotifier(notifier);
    const current = await settingsRepo.get(req.user.id);
    if (req.valid.body.enabled) {
      let subscriptionArn = current?.subscriptionArn;
      const stillValid = current?.enabled && (await notifier.status(subscriptionArn)) !== 'none';
      if (!stillValid) subscriptionArn = await notifier.subscribe(req.user.id, req.user.email);
      await settingsRepo.save(req.user.id, { email: req.user.email, enabled: true, subscriptionArn });
    } else {
      if (current?.subscriptionArn) await notifier.unsubscribe(current.subscriptionArn);
      await settingsRepo.save(req.user.id, { email: req.user.email, enabled: false, subscriptionArn: null });
    }
    res.json(await describe(req.user));
  });

  // "Send my alert now", handy for testing and for the demo
  router.post('/send-now', async (req, res) => {
    requireNotifier(notifier);
    const settings = await settingsRepo.get(req.user.id);
    if (!settings?.enabled) {
      throw new HttpError(409, 'alerts_off', 'Turn on email alerts first.');
    }
    res.json(await runExpiryAlerts({ ...jobContext(), userId: req.user.id }));
  });

  return router;
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

// POST /api/jobs/expiry-alerts, called once a day by the scheduled Lambda function
function jobsRouter({ jobSecret, notifier, jobContext }) {
  const router = express.Router();

  router.post('/expiry-alerts', async (req, res) => {
    if (!jobSecret) throw new HttpError(404, 'not_found', 'Scheduled jobs are not enabled.');
    if (!safeEqual(req.get('x-job-secret') ?? '', jobSecret)) {
      throw new HttpError(401, 'unauthorized', 'Invalid job secret.');
    }
    requireNotifier(notifier);
    res.json(await runExpiryAlerts(jobContext()));
  });

  return router;
}

module.exports = { alertsRouter, jobsRouter };
