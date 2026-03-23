/* global process */
import "dotenv/config";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";

const MYSQL_HOST = process.env.MYSQL_HOST || "127.0.0.1";
const MYSQL_PORT = Number(process.env.MYSQL_PORT || 3306);
const MYSQL_USER = process.env.MYSQL_USER || "root";
const MYSQL_PASSWORD = process.env.MYSQL_PASSWORD || "";
const MYSQL_DATABASE = process.env.MYSQL_DATABASE || "online_quiz_system";

let pool;

async function initDatabase() {
  const conn = await mysql.createConnection({
    host: MYSQL_HOST,
    port: MYSQL_PORT,
    user: MYSQL_USER,
    password: MYSQL_PASSWORD,
    multipleStatements: true,
  });
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${MYSQL_DATABASE}\``);
  await conn.end();

  pool = mysql.createPool({
    host: MYSQL_HOST,
    port: MYSQL_PORT,
    user: MYSQL_USER,
    password: MYSQL_PASSWORD,
    database: MYSQL_DATABASE,
    waitForConnections: true,
    connectionLimit: 10,
  });

  await run(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role ENUM('admin','instructor','student') NOT NULL,
      created_by BIGINT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS quizzes (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      quiz_id VARCHAR(64) NOT NULL UNIQUE,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      instructor_id BIGINT NOT NULL,
      duration_minutes INT NOT NULL,
      published TINYINT(1) NOT NULL DEFAULT 0,
      show_marks_to_students TINYINT(1) NOT NULL DEFAULT 1,
      restrict_tab_switch TINYINT(1) NOT NULL DEFAULT 1,
      max_submissions INT NULL DEFAULT 1,
      opens_at DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS questions (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      quiz_id VARCHAR(64) NOT NULL,
      prompt TEXT NOT NULL,
      option_a TEXT NOT NULL,
      option_b TEXT NOT NULL,
      option_c TEXT NOT NULL,
      option_d TEXT NOT NULL,
      correct_option ENUM('A','B','C','D') NOT NULL
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS attempts (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      quiz_id VARCHAR(64) NOT NULL,
      student_id BIGINT NOT NULL,
      warning_count INT NOT NULL DEFAULT 0,
      started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      submitted_at TIMESTAMP NULL,
      score INT NULL,
      total INT NULL,
      auto_submitted TINYINT(1) NOT NULL DEFAULT 0
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS attempt_answers (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      attempt_id BIGINT NOT NULL,
      question_id BIGINT NOT NULL,
      selected_option ENUM('A','B','C','D') NULL,
      is_correct TINYINT(1) NULL
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      actor_id BIGINT NOT NULL,
      actor_role VARCHAR(32) NOT NULL,
      action VARCHAR(128) NOT NULL,
      target_id VARCHAR(128) NULL,
      details TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const defaultAdminEmail = "admin@quiz.com";
  const defaultAdminPasswordHash = bcrypt.hashSync("admin123", 10);
  const defaultAdmin = await get(
    "SELECT id FROM users WHERE email = ? AND role = 'admin' LIMIT 1",
    [defaultAdminEmail]
  );
  if (!defaultAdmin) {
    await run(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')",
      ["System Admin", defaultAdminEmail, defaultAdminPasswordHash]
    );
  } else {
    await run("UPDATE users SET password_hash = ? WHERE id = ?", [
      defaultAdminPasswordHash,
      defaultAdmin.id,
    ]);
  }
}

export async function all(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

export async function get(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows[0] || null;
}

export async function run(sql, params = []) {
  const [result] = await pool.query(sql, params);
  return result;
}

export async function transaction(callback) {
  const conn = await pool.getConnection();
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
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

await initDatabase();

export { pool };
