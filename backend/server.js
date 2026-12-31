import 'dotenv/config';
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

const app = express();
const db = createDatabasePool();
const sessionStore = createSessionStore(db);

if (process.env.TRUST_PROXY_HOPS === '1') app.set('trust proxy', 1);
app.use('/api', createApiCors(process.env.FRONTEND_URL));
app.use(express.static(fileURLToPath(new URL('../frontend/dist/', import.meta.url))));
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

try {
  await sessionStore.onReady();
  app.listen(process.env.PORT || 3000, () => {
    console.log('Backend running');
  });
} catch (error) {
  console.error('Backend could not start:', error.code || error.message);
  process.exit(1);
}