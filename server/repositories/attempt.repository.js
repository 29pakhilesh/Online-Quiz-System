import { queryAll, queryOne, queryRun } from "../infrastructure/database/database.connection.js";

export class AttemptRepository {
  async findSubmittedIdsByQuiz(quizId) {
    return queryAll("SELECT id FROM attempts WHERE quiz_id = ? AND submitted_at IS NOT NULL", [quizId]);
  }

  async countSubmittedByQuiz(quizId) {
    return queryOne(
      "SELECT COUNT(*) AS total FROM attempts WHERE quiz_id = ? AND submitted_at IS NOT NULL",
      [quizId]
    );
  }

  async countSubmittedByStudent(quizId, studentId) {
    return queryOne(
      "SELECT COUNT(*) AS total FROM attempts WHERE quiz_id = ? AND student_id = ? AND submitted_at IS NOT NULL",
      [quizId, studentId]
    );
  }

  async findActiveAttempt(quizId, studentId) {
    return queryOne(
      "SELECT id FROM attempts WHERE quiz_id = ? AND student_id = ? AND submitted_at IS NULL ORDER BY started_at DESC LIMIT 1",
      [quizId, studentId]
    );
  }

  async findActiveAttemptFull(quizId, studentId) {
    return queryOne(
      "SELECT * FROM attempts WHERE quiz_id = ? AND student_id = ? AND submitted_at IS NULL ORDER BY started_at DESC LIMIT 1",
      [quizId, studentId]
    );
  }

  async createAttempt(quizId, studentId) {
    return queryRun("INSERT INTO attempts (quiz_id, student_id) VALUES (?, ?)", [quizId, studentId]);
  }

  async updateWarningCount(attemptId, warningCount) {
    return queryRun("UPDATE attempts SET warning_count = ? WHERE id = ?", [warningCount, attemptId]);
  }

  async findInstructorResults(quizId) {
    return queryAll(
      `SELECT a.*, u.name, u.email
       FROM attempts a
       JOIN users u ON u.id = a.student_id
       WHERE a.quiz_id = ? AND a.submitted_at IS NOT NULL
       ORDER BY a.score DESC`,
      [quizId]
    );
  }

  async findDistinctSubmittedQuizIds(studentId) {
    return queryAll(
      `SELECT DISTINCT a.quiz_id
       FROM attempts a
       WHERE a.student_id = ? AND a.submitted_at IS NOT NULL`,
      [studentId]
    );
  }

  async findStudentResults(studentId) {
    return queryAll(
      `SELECT a.*, q.title, q.show_marks_to_students
       FROM attempts a JOIN quizzes q ON q.quiz_id = a.quiz_id
       WHERE a.student_id = ? AND a.submitted_at IS NOT NULL
       ORDER BY a.submitted_at DESC`,
      [studentId]
    );
  }

  async findLatestSubmittedAttempt(quizId, studentId) {
    return queryOne(
      `SELECT a.*, q.title, u.name AS student_name
       FROM attempts a
       JOIN quizzes q ON q.quiz_id = a.quiz_id
       JOIN users u ON u.id = a.student_id
       WHERE a.quiz_id = ? AND a.student_id = ? AND a.submitted_at IS NOT NULL
       ORDER BY a.submitted_at DESC
       LIMIT 1`,
      [quizId, studentId]
    );
  }

  async findRankings(quizId) {
    return queryAll(
      `SELECT u.id AS student_id, u.name, MAX(a.score) AS best_score, MAX(a.total) AS total
       FROM attempts a
       JOIN users u ON u.id = a.student_id
       WHERE a.quiz_id = ? AND a.submitted_at IS NOT NULL
       GROUP BY u.id, u.name
       ORDER BY best_score DESC, u.name ASC`,
      [quizId]
    );
  }

  async submitAttempt(tx, attemptId, score, total, autoSubmitted) {
    return tx.run(
      "UPDATE attempts SET submitted_at = NOW(), score = ?, total = ?, auto_submitted = ? WHERE id = ?",
      [score, total, autoSubmitted ? 1 : 0, attemptId]
    );
  }

  async updateScore(tx, attemptId, score, total) {
    return tx.run("UPDATE attempts SET score = ?, total = ? WHERE id = ?", [score, total, attemptId]);
  }
}

export const attemptRepository = new AttemptRepository();
