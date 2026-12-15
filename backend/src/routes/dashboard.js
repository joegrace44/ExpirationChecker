// dashboard data: counts, the "use these first" list and a 14-day timeline
const express = require('express');
const { groupByExpiryDay, itemsNeedingAttention, summarise } = require('@expiration-check/expiry-utils');

const brief = ({ id, name, location, category, quantity, expiryDate }) => ({
  id,
  name,
  location,
  category,
  quantity,
  expiryDate,
});

function dashboardRouter({ itemRepo, today, soonDays }) {
  const router = express.Router();

  router.get('/', async (req, res) => {
    const date = today();
    const items = await itemRepo.list(req.user.id);
    const timeline = groupByExpiryDay(items, { today: date, days: 14 });
    res.json({
      today: date,
      soonDays,
      summary: summarise(items, { today: date, soonDays }),
      useFirst: itemsNeedingAttention(items, { today: date, soonDays }).slice(0, 8),
      timeline: {
        overdue: timeline.overdue.length,
        later: timeline.later,
        days: timeline.days.map((day) => ({ ...day, items: day.items.map(brief) })),
      },
    });
  });

  return router;
}

module.exports = { dashboardRouter };
