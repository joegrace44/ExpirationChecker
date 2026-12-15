// the daily expiry alert (FR5). once a day (EventBridge -> Lambda -> POST
// /api/jobs/expiry-alerts) this finds every user with alerts turned on,
// picks out their expired and expiring-soon items using the expiry-utils
// library, and emails each person their own list through the notifier
const { addDays, itemsNeedingAttention, STATUS } = require('@expiration-check/expiry-utils');

const LOCATION_NAMES = { fridge: 'fridge', freezer: 'freezer', cupboard: 'cupboard', counter: 'counter' };

function formatLine(item) {
  const quantity = item.quantity > 1 ? ` x${item.quantity}` : '';
  return `- ${item.name}${quantity} (${LOCATION_NAMES[item.location] ?? item.location}): ${item.expiryText}`;
}

// build the email text for one user's items (already filtered and sorted)
function buildAlertEmail(items, { today, appUrl } = {}) {
  const expired = items.filter((item) => item.status === STATUS.EXPIRED);
  const soon = items.filter((item) => item.status === STATUS.EXPIRING_SOON);
  const parts = [];
  if (expired.length) parts.push(`${expired.length} expired`);
  if (soon.length) parts.push(`${soon.length} expiring soon`);
  const subject = `Expiration Check: ${parts.join(', ')}`;

  const lines = ['Hi,', '', `Here's what needs your attention today (${today}):`];
  if (soon.length) lines.push('', 'Use these soon:', ...soon.map(formatLine));
  if (expired.length) lines.push('', 'Already expired (check before eating, or throw out):', ...expired.map(formatLine));
  lines.push('', appUrl ? `Update your items: ${appUrl}` : 'Open Expiration Check to update your items.');
  lines.push('', 'You get this email because you turned on expiry alerts in Expiration Check.');
  return { subject, message: lines.join('\n') };
}

// send alerts. with userId, only that user is checked (the "Send me my
// alert now" button); otherwise everyone with alerts on
async function runExpiryAlerts({ itemRepo, settingsRepo, notifier, today, soonDays, appUrl, userId }) {
  let recipients = await settingsRepo.listEnabled();
  if (userId) recipients = recipients.filter((recipient) => recipient.userId === userId);
  const items = await itemRepo.listDueBy(
    recipients.map((recipient) => recipient.userId),
    addDays(today, soonDays),
  );

  let usersNotified = 0;
  let itemsIncluded = 0;
  for (const recipient of recipients) {
    const mine = items.filter((item) => item.userId === recipient.userId);
    const attention = itemsNeedingAttention(mine, { today, soonDays });
    if (attention.length === 0) continue;
    const { subject, message } = buildAlertEmail(attention, { today, appUrl });
    await notifier.publish(recipient.userId, subject, message);
    usersNotified += 1;
    itemsIncluded += attention.length;
  }
  return { date: today, usersChecked: recipients.length, usersNotified, itemsIncluded };
}

module.exports = { runExpiryAlerts, buildAlertEmail };
