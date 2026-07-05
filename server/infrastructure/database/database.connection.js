import mysql from "mysql2/promise";
import { env } from "../../config/env.config.js";

let pool;

export function getPool() {
  if (!pool) throw new Error("Database pool is not initialized.");
  return pool;
}

function getSslOptions() {
  if (!env.mysql.ssl) return {};

  const caCert = process.env.MYSQL_CA_CERT?.trim();
  if (caCert) {
    return { ssl: { ca: caCert, rejectUnauthorized: true } };
  }

  // Aiven requires SSL; encrypted connection without local CA file on Render.
  return { ssl: { rejectUnauthorized: false } };
}

export async function initializePool() {
  const { host, port, user, password, database, skipDbCreate } = env.mysql;
  const sslOptions = getSslOptions();

  if (!skipDbCreate) {
    const conn = await mysql.createConnection({
      host,
      port,
      user,
      password,
      multipleStatements: true,
      ...sslOptions,
    });
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\``);
    await conn.end();
  }

  pool = mysql.createPool({
    host,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: 10,
    ...sslOptions,
  });

  await pool.query("SELECT 1");
}

export async function queryAll(sql, params = []) {
  const [rows] = await getPool().query(sql, params);
  return rows;
}

export async function queryOne(sql, params = []) {
  const [rows] = await getPool().query(sql, params);
  return rows[0] || null;
}

export async function queryRun(sql, params = []) {
  const [result] = await getPool().query(sql, params);
  return result;
}

export async function withTransaction(callback) {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const tx = {
      all: async (sql, params = []) => {
        const [rows] = await conn.query(sql, params);
        return rows;
      },
      get: async (sql, params = []) => {
        const [rows] = await conn.query(sql, params);
        return rows[0] || null;
      },
      run: async (sql, params = []) => {
        const [result] = await conn.query(sql, params);
        return result;
      },
    };
    const output = await callback(tx);
    await conn.commit();
    return output;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
