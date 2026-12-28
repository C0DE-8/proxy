import { Router } from 'express';

export function createHealthRouter(db) {
  const router = Router();

  router.get('/health', async (_req, res, next) => {
    try {
      await db.query('SELECT 1');
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
