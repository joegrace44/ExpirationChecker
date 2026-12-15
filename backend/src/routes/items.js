// CRUD for tracked items (FR2), with expiry status from the library (FR4)
const express = require('express');
const { sortByUrgency, withExpiryInfo } = require('@expiration-check/expiry-utils');
const { notFound } = require('../errors');
const { validate } = require('../middleware/validate');
const { idParamSchema, itemSchema, listQuerySchema } = require('../validation/schemas');

function itemsRouter({ itemRepo, today, soonDays }) {
  const router = express.Router();
  const present = (item) => withExpiryInfo(item, { today: today(), soonDays });

  router.get('/', validate(listQuerySchema, 'query'), async (req, res) => {
    const { status, sort, ...filters } = req.valid.query;
    let items = (await itemRepo.list(req.user.id, filters)).map(present);
    if (status) items = items.filter((item) => item.status === status);
    if (sort === 'urgency') items = sortByUrgency(items);
    if (sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
    if (sort === 'newest') items.sort((a, b) => b.id - a.id);
    res.json({ items, count: items.length });
  });

  router.post('/', validate(itemSchema), async (req, res) => {
    const item = await itemRepo.create(req.user.id, req.valid.body);
    res.status(201).location(`${req.baseUrl}/${item.id}`).json(present(item));
  });

  router.get('/:id', validate(idParamSchema, 'params'), async (req, res) => {
    const item = await itemRepo.get(req.user.id, req.valid.params.id);
    if (!item) throw notFound('That item doesn’t exist.');
    res.json(present(item));
  });

  router.put('/:id', validate(idParamSchema, 'params'), validate(itemSchema), async (req, res) => {
    const item = await itemRepo.update(req.user.id, req.valid.params.id, req.valid.body);
    if (!item) throw notFound('That item doesn’t exist.');
    res.json(present(item));
  });

  router.delete('/:id', validate(idParamSchema, 'params'), async (req, res) => {
    const removed = await itemRepo.remove(req.user.id, req.valid.params.id);
    if (!removed) throw notFound('That item doesn’t exist.');
    res.status(204).end();
  });

  return router;
}

module.exports = { itemsRouter };
