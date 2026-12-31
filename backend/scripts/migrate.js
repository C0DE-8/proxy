import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';
import { createServerConnection, getDatabaseConfig } from '../config/database.js';

const databaseName = process.env.DB_NAME;

if (!databaseName) {
  console.error('DB_NAME is missing.');
  process.exit(1);
}

let serverConnection;
let databaseConnection;

try {
  serverConnection = await createServerConnection();
  await serverConnection.query('CREATE DATABASE IF NOT EXISTS ??', [databaseName]);

  databaseConnection = await mysql.createConnection(getDatabaseConfig());
  await databaseConnection.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      username VARCHAR(255) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role ENUM('admin', 'worker') NOT NULL DEFAULT 'worker',
      disabled TINYINT(1) NOT NULL DEFAULT 0,
      last_login_at DATETIME NULL,
      last_seen_at DATETIME NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY users_username_unique (username)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [columnRows] = await databaseConnection.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users'`,
    [databaseName],
  );
  const existingColumns = new Set(columnRows.map((row) => row.COLUMN_NAME));

  if (!existingColumns.has('last_login_at')) {
    await databaseConnection.query('ALTER TABLE users ADD COLUMN last_login_at DATETIME NULL');
  }

  if (!existingColumns.has('last_seen_at')) {
    await databaseConnection.query('ALTER TABLE users ADD COLUMN last_seen_at DATETIME NULL');
  }

  const releases = await readFile(new URL('../sql/releases.sql', import.meta.url), 'utf8');
  for (const sql of releases.split(';').filter(statement => statement.trim())) {
    await databaseConnection.query(sql);
  }
  console.log('Migration complete.');
} catch (error) {
  console.error('Migration failed:', error.code || error.message);
  process.exitCode = 1;
} finally {
  await serverConnection?.end();
  await databaseConnection?.end();
}
