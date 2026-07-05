import bcrypt from "bcryptjs";
import { queryOne, queryRun } from "./database.connection.js";

export async function initializeSchema() {
  await queryRun(`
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

  await queryRun(`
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

  await queryRun(`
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

  await queryRun(`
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

  await queryRun(`
    CREATE TABLE IF NOT EXISTS attempt_answers (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      attempt_id BIGINT NOT NULL,
      question_id BIGINT NOT NULL,
      selected_option ENUM('A','B','C','D') NULL,
      is_correct TINYINT(1) NULL
    )
  `);

  await queryRun(`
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
