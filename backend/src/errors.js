// every error response has the same shape:
//   { "error": { "code": "validation_error", "message": "...", "fields": { "name": "..." } } }

class HttpError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

const notFound = (message = 'Not found.') => new HttpError(404, 'not_found', message);

function notFoundHandler(req, res, next) {
  next(new HttpError(404, 'not_found', `No route for ${req.method} ${req.path}.`));
}

// Express recognises error handlers by their four arguments.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    err = new HttpError(400, 'invalid_json', 'The request body is not valid JSON.');
  } else if (err.type === 'entity.too.large') {
    err = new HttpError(413, 'too_large', 'The request body is too large.');
  }
  if (!(err instanceof HttpError)) {
    console.error(err);
    err = new HttpError(500, 'server_error', 'Something went wrong on the server.');
  }
  const body = { code: err.code, message: err.message };
  if (err.fields) body.fields = err.fields;
  res.status(err.status).json({ error: body });
}

module.exports = { HttpError, notFound, notFoundHandler, errorHandler };
