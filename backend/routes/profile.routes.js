import bcrypt from 'bcrypt';
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => (error ? reject(error) : resolve()));
  });
}

export function createProfileRouter(db) {
  const router = Router();

  router.get('/profile', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  router.put('/profile', requireAuth, async (req, res, next) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const currentPassword = typeof req.body?.currentPassword === 'string'
      ? req.body.currentPassword
      : '';
    const newPassword = typeof req.body?.newPassword === 'string'
      ? req.body.newPassword
      : '';

    if (!currentPassword) {
      return res.status(400).json({ error: 'Current password is required.' });
    }

    if (username && username.length > 255) {
      return res.status(400).json({ error: 'Email is too long.' });
    }

    if (newPassword && newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const usernameChanged = username && username !== req.user.username;
    const passwordChanged = Boolean(newPassword);

    if (!usernameChanged && !passwordChanged) {
      return res.status(400).json({ error: 'Enter a new email or password.' });
    }

    let connection;

    try {
      connection = await db.getConnection();
      await connection.beginTransaction();

      const [rows] = await connection.query(
        'SELECT password_hash, disabled FROM users WHERE id = ? LIMIT 1 FOR UPDATE',
        [req.user.id],
      );
      const user = rows[0];

      if (!user || user.disabled || !(await bcrypt.compare(currentPassword, user.password_hash))) {
        await connection.rollback();
        return res.status(401).json({ error: 'Current password is incorrect.' });
      }

      const updates = [];
      const values = [];

      if (usernameChanged) {
        updates.push('username = ?');
        values.push(username);
      }

      if (passwordChanged) {
        updates.push('password_hash = ?');
        values.push(await bcrypt.hash(newPassword, 12));
      }

      values.push(req.user.id);
      await connection.query(
        `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
        values,
      );
      await connection.commit();

      if (usernameChanged) {
        req.session.user.username = username;
      }
      await saveSession(req);

      return res.json({
        ok: true,
        user: req.session.user,
      });
    } catch (error) {
      await connection?.rollback().catch(() => {});

      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'That email is already in use.' });
      }

      return next(error);
    } finally {
      connection?.release();
    }
  });

  return router;
}
