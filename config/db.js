import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  maxIdle: 5,
  idleTimeout: 300000,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  connectTimeout: 20000
});

const TRANSIENT_DB_ERRORS = new Set([
  "ETIMEDOUT",
  "ECONNRESET",
  "PROTOCOL_CONNECTION_LOST",
  "EPIPE"
]);

for (const method of ["execute", "query"]) {
  const original = pool[method].bind(pool);
  pool[method] = async (...args) => {
    try {
      return await original(...args);
    } catch (err) {
      if (TRANSIENT_DB_ERRORS.has(err?.code)) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        return await original(...args);
      }
      throw err;
    }
  };
}

export default pool;
