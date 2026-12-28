import 'dotenv/config';
import bcrypt from 'bcrypt';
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
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY users_username_unique (username)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const passwordHash = await bcrypt.hash('123456', 12);
  await databaseConnection.query(
    `
      INSERT INTO users (username, password_hash, role, disabled)
      VALUES (?, ?, 'admin', 0)
      ON DUPLICATE KEY UPDATE
        password_hash = VALUES(password_hash),
        role = 'admin',
        disabled = 0
    `,
    ['admin@admin.com', passwordHash],
  );

  console.log('Migration complete.');
} catch (error) {
  console.error('Migration failed:', error.code || error.message);
  process.exitCode = 1;
} finally {
  await serverConnection?.end();
  await databaseConnection?.end();
}
