import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
import { createReleaseRouter } from './routes/releases.routes.js';
import { createStationReader, createDevicesRouter } from './routes/devices.routes.js';
import express from 'express';
import { createDatabasePool } from './config/database.js';
import { createSessionMiddleware, createSessionStore } from './config/session.js';
import { createApiCors } from './middleware/cors.middleware.js';
import { createActivityMiddleware } from './middleware/activity.middleware.js';
import { errorHandler } from './middleware/error-handler.middleware.js';
import { createAdminRouter } from './routes/admin.routes.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createHealthRouter } from './routes/health.routes.js';
import { createProfileRouter } from './routes/profile.routes.js';

// LiteSpeed may start in a different directory. Hosting variables take precedence.
config({ path: fileURLToPath(new URL('./.env', import.meta.url)), quiet: true });

const missing = ['DB_HOST', 'DB_USER', 'DB_NAME', 'SESSION_SECRET'].filter(key => !process.env[key]);
if (missing.length) {
  console.error('Missing backend settings:', missing.join(', '));
  process.exit(1);
}

const app = express();
const db = createDatabasePool();
const sessionStore = createSessionStore(db);

if (process.env.TRUST_PROXY_HOPS === '1') app.set('trust proxy', 1);
const statusPage = fileURLToPath(new URL('./status.html', import.meta.url));
app.get('/', (_req, res) => {
  res.set('Cache-Control', 'no-store').sendFile(statusPage);
});

app.use('/api', createApiCors(process.env.FRONTEND_URL));
app.use(express.json({ limit: '10kb' }));
app.use(createSessionMiddleware(sessionStore));
app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use(createActivityMiddleware(db));

app.use('/api/health', createHealthRouter(db));
app.use('/api', createAuthRouter(db));
const stations = createStationReader();
app.use('/api', createDevicesRouter(stations));
app.use('/api', createReleaseRouter(db, stations));
app.use('/api', createProfileRouter(db));
app.use('/api', createAdminRouter(db));
app.use(errorHandler);

// LiteSpeed loads this ES module synchronously with require().
async function startServer() {
  await sessionStore.onReady();
  app.listen(process.env.PORT || 3000, () => {
    console.log('Backend running');
  });
}

startServer().catch((error) => {
  console.error('Backend could not start:', error.code || error.message);
  if (error.code === 'ER_ACCESS_DENIED_ERROR') {
    console.error('MySQL rejected the login. Check DB_HOST, DB_USER and DB_PASSWORD in the hosting environment and backend .env.');
    if (!process.env.DB_PASSWORD) console.error('DB_PASSWORD is empty or missing.');
  } else if (error.code === 'ER_DBACCESS_DENIED_ERROR') {
    console.error('Check DB_NAME and the database privileges assigned to DB_USER.');
  }
  process.exit(1);
});
