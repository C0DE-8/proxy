export function createApiCors(frontendUrl) {
  const allowedOrigin = frontendUrl && new URL(frontendUrl).origin;
  return (req, res, next) => {
    res.vary('Origin');
    const origin = req.get('Origin');
    if (!origin || origin !== allowedOrigin) return next();

    res.set({
      'Access-Control-Allow-Origin': allowedOrigin,
      'Access-Control-Allow-Credentials': 'true',
    });
    if (req.method !== 'OPTIONS') return next();
    res.set({
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '600',
    });
    return res.sendStatus(204);
  };
}
