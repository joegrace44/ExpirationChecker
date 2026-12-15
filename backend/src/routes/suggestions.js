// suggested expiry dates from the library's shelf-life table
const express = require('express');
const { suggestExpiryDate } = require('@expiration-check/expiry-utils');
const { validate } = require('../middleware/validate');
const { suggestionQuerySchema } = require('../validation/schemas');

function suggestionsRouter({ today }) {
  const router = express.Router();

  router.get('/expiry', validate(suggestionQuerySchema, 'query'), (req, res) => {
    const { category, location, from } = req.valid.query;
    res.json(suggestExpiryDate({ category, location, from: from ?? today() }));
  });

  return router;
}

module.exports = { suggestionsRouter };
