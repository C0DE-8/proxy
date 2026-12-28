export function createActivityMiddleware(db) {
  return async (req, res, next) => {
    const user = req.session?.user;
    if (!user || req.path === '/api/login' || req.path === '/api/logout') return next();

    const [rows] = await db.query(
      'SELECT id, username, role FROM users WHERE id = ? AND disabled = 0',
      [user.id],
    );
    if (!rows.length || rows[0].role !== user.role) {
      return req.session.destroy(() => {
        res.clearCookie('siteproxy_session');
        res.status(401).json({ error: 'Please sign in again.' });
      });
    }
    req.session.user = rows[0];
    await db.query('UPDATE users SET last_seen_at = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);
    return next();
  };
}
