import "dotenv/config";
import pg from "pg";

const { Pool } = pg;

let pool;

function toPgParams(sql, params = []) {
  let index = 0;
  const text = sql.replace(/\?/g, () => `$${++index}`);
  return { text, values: params };
}

function normalizeConnectionString(url) {
  if (!url) return url;
  return url
    .replace(/([?&])channel_binding=require&?/g, "$1")
    .replace(/[?&]$/, "");
}

function getPoolConfig() {
  if (process.env.DATABASE_URL) {
    return {
      connectionString: normalizeConnectionString(process.env.DATABASE_URL),
      ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false },
    };
  }

  return {
    host: process.env.PGHOST || "127.0.0.1",
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER || "postgres",
    password: process.env.PGPASSWORD || "",
    database: process.env.PGDATABASE || "online_quiz_system",
  };
}

export function getPool() {
  if (!pool) throw new Error("Database pool is not initialized.");
  return pool;
}

export async function initializePool() {
  pool = new Pool({
    ...getPoolConfig(),
    max: 10,
    connectionTimeoutMillis: 15000,
  });

  let lastError;
  for (let attempt = 1; attempt <= 6; attempt++) {
    try {
      await pool.query("SELECT 1");
      return;
    } catch (error) {
      lastError = error;
      console.warn(`Database connection attempt ${attempt}/6 failed: ${error.message}`);
      if (attempt < 6) {
        await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
      }
    }
  }
  throw lastError;
}

export async function queryAll(sql, params = []) {
  const { text, values } = toPgParams(sql, params);
  const result = await getPool().query(text, values);
  return result.rows;
}

export async function queryOne(sql, params = []) {
  const rows = await queryAll(sql, params);
  return rows[0] || null;
}

export async function queryRun(sql, params = []) {
  const { text, values } = toPgParams(sql, params);
  const result = await getPool().query(text, values);
  return {
    rowCount: result.rowCount,
    insertId: result.rows[0]?.id ?? null,
  };
}

export async function withTransaction(callback) {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const tx = {
      all: async (sql, params = []) => {
        const { text, values } = toPgParams(sql, params);
        const result = await client.query(text, values);
        return result.rows;
      },
      get: async (sql, params = []) => {
        const rows = await tx.all(sql, params);
        return rows[0] || null;
      },
      run: async (sql, params = []) => {
        const { text, values } = toPgParams(sql, params);
        const result = await client.query(text, values);
        return {
          rowCount: result.rowCount,
          insertId: result.rows[0]?.id ?? null,
        };
      },
    };
    const output = await callback(tx);
    await client.query("COMMIT");
    return output;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
