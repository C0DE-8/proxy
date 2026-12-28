export function createActivityMiddleware(db) {
  return (req, _res, next) => {
    const userId = req.session?.user?.id;

    if (userId) {
      db.query('UPDATE users SET last_seen_at = CURRENT_TIMESTAMP WHERE id = ?', [userId])
        .catch((error) => {
          console.error('Activity update failed:', error.code || error.message);
        });
    }

    next();
  };
}
