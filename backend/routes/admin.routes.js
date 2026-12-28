import bcrypt from 'bcrypt';
import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.middleware.js';

function validateUsername(username) {
  return typeof username === 'string' && username.trim().length > 0
    && username.trim().length <= 255;
}

function validatePassword(password) {
  return typeof password === 'string' && password.length >= 6;
}

export function createAdminRouter(db) {
  const router = Router();

  router.get('/admin/workers', requireAdmin, async (_req, res, next) => {
    try {
      const [workers] = await db.query(
        `SELECT id, username, role, disabled, last_login_at, last_seen_at, created_at
         FROM users WHERE role = 'worker' ORDER BY username`,
      );
      return res.json({ workers });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/admin/workers', requireAdmin, async (req, res, next) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!validateUsername(username) || !validatePassword(password)) {
      return res.status(400).json({ error: 'Enter a valid email and a password of at least 6 characters.' });
    }

    try {
      const passwordHash = await bcrypt.hash(password, 12);
      const [result] = await db.query(
        `INSERT INTO users (username, password_hash, role, disabled)
         VALUES (?, ?, 'worker', 0)`,
        [username, passwordHash],
      );
      return res.status(201).json({
        worker: {
          id: result.insertId,
          username,
          role: 'worker',
          disabled: 0,
          last_login_at: null,
          last_seen_at: null,
          created_at: null,
        },
      });
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'That email is already in use.' });
      }
      return next(error);
    }
  });

  router.put('/admin/workers/:id', requireAdmin, async (req, res, next) => {
    const workerId = Number(req.params.id);
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const disabled = req.body?.disabled;

    if (!Number.isInteger(workerId) || workerId < 1) {
      return res.status(400).json({ error: 'Invalid worker.' });
    }

    if (!validateUsername(username)) {
      return res.status(400).json({ error: 'Enter a valid email.' });
    }

    if (password && !validatePassword(password)) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    if (typeof disabled !== 'boolean') {
      return res.status(400).json({ error: 'Disabled status is required.' });
    }

    try {
      const updates = ['username = ?', 'disabled = ?'];
      const values = [username, disabled ? 1 : 0];

      if (password) {
        updates.push('password_hash = ?');
        values.push(await bcrypt.hash(password, 12));
      }

      values.push(workerId);
      const [result] = await db.query(
        `UPDATE users SET ${updates.join(', ')} WHERE id = ? AND role = 'worker'`,
        values,
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Worker not found.' });
      }

      return res.json({ ok: true });
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'That email is already in use.' });
      }
      return next(error);
    }
  });

  router.delete('/admin/workers/:id', requireAdmin, async (req, res, next) => {
    const workerId = Number(req.params.id);

    if (!Number.isInteger(workerId) || workerId < 1) {
      return res.status(400).json({ error: 'Invalid worker.' });
    }

    try {
      const [result] = await db.query(
        `DELETE FROM users WHERE id = ? AND role = 'worker'`,
        [workerId],
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Worker not found.' });
      }

      return res.json({ ok: true });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
