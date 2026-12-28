import mysql from 'mysql2/promise';

export function getDatabaseConfig() {
  return {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  };
}

export function createDatabasePool() {
  return mysql.createPool({
    ...getDatabaseConfig(),
    waitForConnections: true,
    connectionLimit: 10,
  });
}

export function createServerConnection() {
  const { database: _database, ...serverConfig } = getDatabaseConfig();
  return mysql.createConnection(serverConfig);
}
