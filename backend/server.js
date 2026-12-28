import 'dotenv/config';
import bcrypt from 'bcrypt';
import express from 'express';
import rateLimit from 'express-rate-limit';
import session from 'express-session';
import MySQLSession from 'express-mysql-session';
import mysql from 'mysql2/promise';

const app = express();
app.use(express.json({ limit: '10kb' }));

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

const MySQLStore = MySQLSession(session);
const sessionStore = new MySQLStore(
  {
    clearExpired: true,
    checkExpirationInterval: 15 * 60 * 1000,
    expiration: 24 * 60 * 60 * 1000,
    createDatabaseTable: true,
  },
  db,
);

app.use(
  session({
    name: 'siteproxy_session',
    secret: process.env.SESSION_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000,
    },
  }),
);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: (_req, res) => {
    res.status(429).json({ error: 'Too many login attempts. Try again later.' });
  },
});

const columnCandidates = {
  id: ['id'],
  username: ['username', 'email'],
  passwordHash: ['password_hash', 'password'],
  role: ['role', 'is_admin'],
  disabled: ['disabled', 'is_disabled', 'active'],
};

function findColumn(columns, candidates) {
  return candidates.find((candidate) => columns.has(candidate));
}

async function getUserSchema() {
  const [rows] = await db.query('SHOW COLUMNS FROM users');
  const columns = new Set(rows.map((row) => row.Field));
  const schema = {};

  for (const [key, candidates] of Object.entries(columnCandidates)) {
    schema[key] = findColumn(columns, candidates);
    if (!schema[key]) {
      throw new Error(`Missing required users column: ${key}`);
    }
  }

  return schema;
}

function quoteIdentifier(identifier) {
  return `\`${identifier.replaceAll('`', '``')}\``;
}

function isDisabled(row, disabledColumn) {
  if (disabledColumn === 'active') {
    return row[disabledColumn] === 0 || row[disabledColumn] === false;
  }
  return row[disabledColumn] === 1 || row[disabledColumn] === true;
}

function getRole(row, roleColumn) {
  if (roleColumn === 'is_admin') {
    return row[roleColumn] ? 'admin' : 'worker';
  }
  return row[roleColumn] === 'admin' ? 'admin' : 'worker';
}

app.get('/api/health', async (_req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ ok: true });
  } catch (error) {
    console.error('Database health check failed:', error.code || error.message);
    res.status(500).json({ ok: false });
  }
});

app.post('/api/login', loginLimiter, async (req, res) => {
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  try {
    const schema = await getUserSchema();
    const columns = [
      schema.id,
      schema.username,
      schema.passwordHash,
      schema.role,
      schema.disabled,
    ].map(quoteIdentifier);
    const [rows] = await db.query(
      `SELECT ${columns.join(', ')} FROM users WHERE ${quoteIdentifier(schema.username)} = ? LIMIT 1`,
      [username],
    );

    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user[schema.passwordHash]))) {
      return res.status(401).json({ error: 'Login failed.' });
    }

    if (isDisabled(user, schema.disabled)) {
      return res.status(401).json({ error: 'Login failed.' });
    }

    const sessionUser = {
      id: user[schema.id],
      username: user[schema.username],
      role: getRole(user, schema.role),
    };

    req.session.regenerate((regenerateError) => {
      if (regenerateError) {
        console.error('Session regeneration failed:', regenerateError.code || regenerateError.message);
        return res.status(500).json({ error: 'Login failed.' });
      }

      req.session.user = sessionUser;
      req.session.save((saveError) => {
        if (saveError) {
          console.error('Session save failed:', saveError.code || saveError.message);
          return res.status(500).json({ error: 'Login failed.' });
        }
        return res.json({ ok: true, user: sessionUser });
      });
    });
  } catch (error) {
    console.error('Login failed:', error.code || error.message);
    return res.status(500).json({ error: 'Login failed.' });
  }
});

app.get('/api/me', (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Not logged in.' });
  }
  return res.json({ user: req.session.user });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      console.error('Session destroy failed:', error.code || error.message);
      return res.status(500).json({ error: 'Logout failed.' });
    }
    res.clearCookie('siteproxy_session');
    return res.json({ ok: true });
  });
});

try {
  await sessionStore.onReady();
  app.listen(process.env.PORT || 3000, () => {
    console.log('Backend running');
  });
} catch (error) {
  console.error('Backend could not start:', error.code || error.message);
  process.exit(1);
}