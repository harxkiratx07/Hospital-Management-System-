class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function notFoundApi(req, res) {
  res.status(404).json({ message: 'API route not found.' });
}

// Central error handler: never leaks SQL or stack traces to the browser.
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message, fields: err.fields });
  }
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON body.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request too large.' });
  switch (err.code) {
    case 'ER_DUP_ENTRY':
      return res.status(409).json({ message: 'That record already exists (duplicate value).' });
    case 'ER_ROW_IS_REFERENCED_2':
    case 'ER_ROW_IS_REFERENCED':
      return res.status(409).json({ message: 'This record is in use by other records and cannot be deleted.' });
    case 'ER_NO_REFERENCED_ROW_2':
    case 'ER_NO_REFERENCED_ROW':
      return res.status(400).json({ message: 'A selected related record does not exist.' });
    default:
  }
  console.error('[server error]', err);
  res.status(500).json({ message: 'Something went wrong on the server.' });
}

module.exports = { HttpError, wrap, notFoundApi, errorHandler };
