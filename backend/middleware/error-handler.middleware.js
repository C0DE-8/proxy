export function errorHandler(error, _req, res, _next) {
  console.error('Request failed:', error.code || error.message);
  res.status(500).json({ error: 'Request failed.' });
}
