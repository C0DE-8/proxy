import bcrypt from 'bcrypt';
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { loginLimiter } from '../middleware/login-limiter.middleware.js';

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => (error ? reject(error) : resolve()));
  });
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => (error ? reject(error) : resolve()));
  });
}

function destroySession(req) {
  return new Promise((resolve, reject) => {
    req.session.destroy((error) => (error ? reject(error) : resolve()));
  });
}

export function createAuthRouter(db) {
  const router = Router();

  router.post('/login', loginLimiter, async (req, res, next) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    try {
      const [rows] = await db.query(
        'SELECT id, username, password_hash, role, disabled FROM users WHERE username = ? LIMIT 1',
        [username],
      );
      const user = rows[0];

      if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        return res.status(401).json({ error: 'Login failed.' });
      }

      if (user.disabled) {
        return res.status(401).json({ error: 'Login failed.' });
      }

      await db.query(
        'UPDATE users SET last_login_at = CURRENT_TIMESTAMP, last_seen_at = CURRENT_TIMESTAMP WHERE id = ?',
        [user.id],
      );

      await regenerateSession(req);
      req.session.user = {
        id: user.id,
        username: user.username,
        role: user.role,
      };
      await saveSession(req);

      return res.json({ ok: true, user: req.session.user });
    } catch (error) {
      return next(error);
    }
  });

  router.get('/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  router.post('/logout', async (req, res, next) => {
    try {
      await destroySession(req);
      res.clearCookie('siteproxy_session');
      return res.json({ ok: true });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
