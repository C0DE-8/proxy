import 'dotenv/config';
import bcrypt from 'bcrypt';
import mysql from 'mysql2/promise';

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

function promptHidden(question) {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
    throw new Error('Run this script in an interactive terminal.');
  }

  return new Promise((resolve, reject) => {
    process.stdout.write(question);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.setEncoding('utf8');

    let value = '';

    const cleanup = () => {
      process.stdin.removeListener('data', onData);
      process.stdin.setRawMode(false);
      process.stdin.pause();
    };

    const onData = (chunk) => {
      for (const character of chunk) {
        if (character === '\r' || character === '\n') {
          cleanup();
          process.stdout.write('\n');
          resolve(value);
          return;
        }

        if (character === '\u0003') {
          cleanup();
          process.stdout.write('\n');
          reject(new Error('Cancelled.'));
          return;
        }

        if (character === '\u007f' || character === '\b') {
          value = value.slice(0, -1);
        } else if (character >= ' ') {
          value += character;
        }
      }
    };

    process.stdin.on('data', onData);
  });
}

function prompt(question) {
  return new Promise((resolve) => {
    process.stdout.write(question);
    process.stdin.once('data', (data) => resolve(data.toString().trim()));
  });
}

function findColumn(columns, candidates) {
  return candidates.find((candidate) => columns.has(candidate));
}

function quoteIdentifier(identifier) {
  return `\`${identifier.replaceAll('`', '``')}\``;
}

async function getUsersSchema() {
  const [rows] = await db.query('SHOW COLUMNS FROM users');
  const columns = new Set(rows.map((row) => row.Field));
  const schema = {
    username: findColumn(columns, ['username', 'email']),
    passwordHash: findColumn(columns, ['password_hash', 'password']),
    role: findColumn(columns, ['role', 'is_admin']),
    disabled: findColumn(columns, ['disabled', 'is_disabled', 'active']),
  };

  for (const [key, column] of Object.entries(schema)) {
    if (!column) {
      throw new Error(`Missing required users column: ${key}`);
    }
  }

  return schema;
}

try {
  const username = (await prompt('Admin username: ')).trim();
  const password = await promptHidden('Admin password (hidden): ');
  const confirmation = await promptHidden('Repeat admin password (hidden): ');

  if (!username || password.length < 8 || password !== confirmation) {
    throw new Error('Enter a username and matching password of at least 8 characters.');
  }

  const schema = await getUsersSchema();
  const [existing] = await db.query(
    `SELECT 1 FROM users WHERE ${quoteIdentifier(schema.username)} = ? LIMIT 1`,
    [username],
  );

  if (existing.length > 0) {
    throw new Error('That username already exists.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const roleValue = schema.role === 'is_admin' ? 1 : 'admin';
  const disabledValue = schema.disabled === 'active' ? 1 : 0;
  const insertColumns = [schema.username, schema.passwordHash, schema.role, schema.disabled]
    .map(quoteIdentifier)
    .join(', ');

  await db.query(
    `INSERT INTO users (${insertColumns}) VALUES (?, ?, ?, ?)`,
    [username, passwordHash, roleValue, disabledValue],
  );

  console.log('Admin created.');
} catch (error) {
  console.error('Could not create admin:', error.code || error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
