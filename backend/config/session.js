import session from 'express-session';
import MySQLSession from 'express-mysql-session';

export function createSessionStore(db) {
  const MySQLStore = MySQLSession(session);
  return new MySQLStore(
    {
      clearExpired: true,
      checkExpirationInterval: 15 * 60 * 1000,
      expiration: 24 * 60 * 60 * 1000,
      createDatabaseTable: true,
    },
    db,
  );
}

export function createSessionMiddleware(store) {
  return session({
    name: 'siteproxy_session',
    secret: process.env.SESSION_SECRET,
    store,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000,
    },
  });
}
