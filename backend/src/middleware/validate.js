const { HttpError } = require('../errors');
const { toFieldErrors } = require('../validation/schemas');

// validate(schema, 'body' | 'query' | 'params') checks part of the request and
// stores the cleaned value in req.valid[part]. Express 5 makes req.query
// read-only, so the cleaned values live in their own object
function validate(schema, part = 'body') {
  return (req, res, next) => {
    const { value, error } = schema.validate(req[part] ?? {});
    if (error) {
      const status = part === 'params' ? 404 : 400;
      const message = part === 'params' ? 'Not found.' : 'Some fields are invalid.';
      return next(new HttpError(status, status === 404 ? 'not_found' : 'validation_error', message, toFieldErrors(error.details)));
    }
    req.valid = { ...req.valid, [part]: value };
    return next();
  };
}

module.exports = { validate };
