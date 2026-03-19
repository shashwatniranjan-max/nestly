function validateOrThrow(schema, data) {
  const result = schema.safeParse(data);
  if (result.success) return result.data;

  const err = new Error('Request validation failed');
  err.statusCode = 400;
  err.details = result.error.flatten();
  throw err;
}

module.exports = { validateOrThrow };

