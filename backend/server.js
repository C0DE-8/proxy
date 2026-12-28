import 'dotenv/config';
import express from 'express';
import { createDatabasePool } from './config/database.js';
import { createSessionMiddleware, createSessionStore } from './config/session.js';
import { createActivityMiddleware } from './middleware/activity.middleware.js';
import { errorHandler } from './middleware/error-handler.middleware.js';
import { createAdminRouter } from './routes/admin.routes.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createHealthRouter } from './routes/health.routes.js';
import { createProfileRouter } from './routes/profile.routes.js';

const app = express();
const db = createDatabasePool();
const sessionStore = createSessionStore(db);

app.use(express.json({ limit: '10kb' }));
app.use(createSessionMiddleware(sessionStore));
app.use(createActivityMiddleware(db));

app.use('/api/health', createHealthRouter(db));
app.use('/api', createAuthRouter(db));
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