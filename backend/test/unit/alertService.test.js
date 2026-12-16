const { runExpiryAlerts } = require('../../src/services/alertService');
const { createMemoryNotifier } = require('../../src/services/notifier');

const today = '2026-12-15';

function fakeRepos(items, recipients) {
  return {
    itemRepo: {
      listDueBy: jest.fn(async (userIds, date) =>
        items.filter((item) => userIds.includes(item.userId) && item.expiryDate <= date),
      ),
    },
    settingsRepo: { listEnabled: jest.fn(async () => recipients) },
  };
}

const items = [
  { userId: 'alice', id: 1, name: 'Milk', quantity: 2, location: 'fridge', expiryDate: '2026-12-16' },
  { userId: 'alice', id: 2, name: 'Bread', quantity: 1, location: 'counter', expiryDate: '2026-12-13' },
  { userId: 'alice', id: 3, name: 'Rice', quantity: 1, location: 'cupboard', expiryDate: '2027-05-01' },
  { userId: 'bob', id: 4, name: 'Ham', quantity: 1, location: 'fridge', expiryDate: '2026-12-15' },
  { userId: 'carol', id: 5, name: 'Peas', quantity: 1, location: 'freezer', expiryDate: '2027-03-01' },
];

describe('runExpiryAlerts', () => {
  test('emails each user only their own expired and expiring items', async () => {
    const notifier = createMemoryNotifier();
    const repos = fakeRepos(items, [
      { userId: 'alice', email: 'a@example.com' },
      { userId: 'bob', email: 'b@example.com' },
      { userId: 'carol', email: 'c@example.com' },
    ]);
    const result = await runExpiryAlerts({ ...repos, notifier, today, soonDays: 3 });

    expect(repos.itemRepo.listDueBy).toHaveBeenCalledWith(['alice', 'bob', 'carol'], '2026-12-18');
    expect(result).toEqual({ date: today, usersChecked: 3, usersNotified: 2, itemsIncluded: 3 });
    expect(notifier.sent.map((m) => m.userId)).toEqual(['alice', 'bob']);
    expect(notifier.sent[0].subject).toBe('Expiration Check: 1 expired, 1 expiring soon');
    expect(notifier.sent[0].message).toContain('- Milk x2 (fridge): Expires tomorrow');
    expect(notifier.sent[0].message).toContain('- Bread (counter): Expired 2 days ago');
    expect(notifier.sent[0].message).not.toContain('Rice');
    expect(notifier.sent[1].message).not.toContain('Milk');
  });
});
