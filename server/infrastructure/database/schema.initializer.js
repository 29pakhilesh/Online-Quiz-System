import bcrypt from "bcryptjs";
import { queryOne, queryRun } from "./database.connection.js";

export async function initializeSchema() {
  await queryRun(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGSERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(32) NOT NULL CHECK (role IN ('admin', 'instructor', 'student')),
      created_by BIGINT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await queryRun(`
    CREATE TABLE IF NOT EXISTS quizzes (
      id BIGSERIAL PRIMARY KEY,
      quiz_id VARCHAR(64) NOT NULL UNIQUE,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      instructor_id BIGINT NOT NULL,
      duration_minutes INT NOT NULL,
      published SMALLINT NOT NULL DEFAULT 0,
      show_marks_to_students SMALLINT NOT NULL DEFAULT 1,
      restrict_tab_switch SMALLINT NOT NULL DEFAULT 1,
      max_submissions INT NULL DEFAULT 1,
      opens_at TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await queryRun(`
    CREATE TABLE IF NOT EXISTS questions (
      id BIGSERIAL PRIMARY KEY,
      quiz_id VARCHAR(64) NOT NULL,
      prompt TEXT NOT NULL,
      option_a TEXT NOT NULL,
      option_b TEXT NOT NULL,
      option_c TEXT NOT NULL,
      option_d TEXT NOT NULL,
      correct_option CHAR(1) NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D'))
    )
  `);

  await queryRun(`
    CREATE TABLE IF NOT EXISTS attempts (
      id BIGSERIAL PRIMARY KEY,
      quiz_id VARCHAR(64) NOT NULL,
      student_id BIGINT NOT NULL,
      warning_count INT NOT NULL DEFAULT 0,
      started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      submitted_at TIMESTAMP NULL,
      score INT NULL,
      total INT NULL,
      auto_submitted SMALLINT NOT NULL DEFAULT 0
    )
  `);

  await queryRun(`
    CREATE TABLE IF NOT EXISTS attempt_answers (
      id BIGSERIAL PRIMARY KEY,
      attempt_id BIGINT NOT NULL,
      question_id BIGINT NOT NULL,
      selected_option CHAR(1) NULL CHECK (selected_option IN ('A', 'B', 'C', 'D')),
      is_correct SMALLINT NULL
    )
  `);

  await queryRun(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id BIGSERIAL PRIMARY KEY,
      actor_id BIGINT NOT NULL,
      actor_role VARCHAR(32) NOT NULL,
      action VARCHAR(128) NOT NULL,
      target_id VARCHAR(128) NULL,
      details TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await seedDefaultAdmin();
}

async function seedDefaultAdmin() {
  const defaultAdminEmail = "admin@quiz.com";
  const defaultAdminPasswordHash = bcrypt.hashSync("admin123", 10);
  const defaultAdmin = await queryOne(
    "SELECT id FROM users WHERE email = ? AND role = 'admin' LIMIT 1",
    [defaultAdminEmail]
  );

  if (!defaultAdmin) {
    await queryRun(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')",
      ["System Admin", defaultAdminEmail, defaultAdminPasswordHash]
    );
  } else {
    await queryRun("UPDATE users SET password_hash = ? WHERE id = ?", [
      defaultAdminPasswordHash,
      defaultAdmin.id,
    ]);
  }
}
