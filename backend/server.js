import 'dotenv/config';
import express from 'express';
import { createDatabasePool } from './config/database.js';
import { createSessionMiddleware, createSessionStore } from './config/session.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createHealthRouter } from './routes/healthRoutes.js';
import { createProfileRouter } from './routes/profileRoutes.js';

const app = express();
const db = createDatabasePool();
const sessionStore = createSessionStore(db);

app.use(express.json({ limit: '10kb' }));
app.use(createSessionMiddleware(sessionStore));

app.use('/api', createHealthRouter(db));
app.use('/api', createAuthRouter(db));
app.use('/api', createProfileRouter(db));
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