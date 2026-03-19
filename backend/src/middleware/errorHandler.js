function errorHandler(err, _req, res, _next) {
  // eslint-disable-next-line no-console
  console.error(err);
  const status = err.statusCode || err.status || 500;

  const payload = {
    error: {
      message: err.message || 'Internal Server Error',
    },
  };

  if (err.details) {
    payload.error.details = err.details;
  }

  res.status(status).json(payload);
}

module.exports = { errorHandler };

