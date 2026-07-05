import "dotenv/config";
import pg from "pg";

const { Pool } = pg;

let pool;

function toPgParams(sql, params = []) {
  let index = 0;
  const text = sql.replace(/\?/g, () => `$${++index}`);
  return { text, values: params };
}

function getPoolConfig() {
  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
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
  });

  await pool.query("SELECT 1");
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
