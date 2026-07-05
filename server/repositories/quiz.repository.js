import { queryAll, queryOne, queryRun } from "../infrastructure/database/database.connection.js";

export class QuizRepository {
  async findByQuizId(quizId) {
    return queryOne("SELECT * FROM quizzes WHERE quiz_id = ?", [quizId]);
  }

  async findByQuizIdAndInstructor(quizId, instructorId) {
    return queryOne("SELECT * FROM quizzes WHERE quiz_id = ? AND instructor_id = ?", [quizId, instructorId]);
  }

  async findQuizIdByInstructor(quizId, instructorId) {
    return queryOne("SELECT quiz_id FROM quizzes WHERE quiz_id = ? AND instructor_id = ?", [quizId, instructorId]);
  }

  async findByInstructor(instructorId) {
    return queryAll("SELECT * FROM quizzes WHERE instructor_id = ? ORDER BY created_at DESC", [instructorId]);
  }

  async findPublishedForStudents() {
    return queryAll(
      `SELECT q.quiz_id, q.title, q.description, q.duration_minutes, q.show_marks_to_students,
              q.max_submissions, q.opens_at, u.name AS instructor_name
       FROM quizzes q JOIN users u ON u.id = q.instructor_id
       WHERE q.published = 1
       ORDER BY q.created_at DESC`
    );
  }

  async findAllWithInstructor() {
    return queryAll(
      "SELECT q.*, u.name AS instructor_name FROM quizzes q JOIN users u ON u.id = q.instructor_id ORDER BY q.created_at DESC"
    );
  }

  async findPublicMeta(quizId) {
    return queryOne("SELECT quiz_id, title FROM quizzes WHERE quiz_id = ?", [quizId]);
  }

  async findInstructorId(quizId) {
    return queryOne("SELECT instructor_id FROM quizzes WHERE quiz_id = ?", [quizId]);
  }

  async findMarksVisibility(quizId) {
    return queryOne("SELECT show_marks_to_students FROM quizzes WHERE quiz_id = ?", [quizId]);
  }

  async findTabSwitchSetting(quizId) {
    return queryOne("SELECT restrict_tab_switch FROM quizzes WHERE quiz_id = ?", [quizId]);
  }

  async insert(tx, quiz) {
    return tx.run(
      `INSERT INTO quizzes (quiz_id, title, description, instructor_id, duration_minutes,
        show_marks_to_students, restrict_tab_switch, max_submissions, opens_at, published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        quiz.quizId,
        quiz.title,
        quiz.description,
        quiz.instructorId,
        quiz.durationMinutes,
        quiz.showMarksToStudents ? 1 : 0,
        quiz.restrictTabSwitch ? 1 : 0,
        quiz.maxSubmissions,
        quiz.opensAt,
      ]
    );
  }

  async update(tx, quizId, instructorId, quiz) {
    return tx.run(
      `UPDATE quizzes
       SET title = ?, description = ?, duration_minutes = ?, show_marks_to_students = ?,
           restrict_tab_switch = ?, max_submissions = ?, opens_at = ?
       WHERE quiz_id = ? AND instructor_id = ?`,
      [
        quiz.title,
        quiz.description,
        quiz.durationMinutes,
        quiz.showMarksToStudents ? 1 : 0,
        quiz.restrictTabSwitch ? 1 : 0,
        quiz.maxSubmissions,
        quiz.opensAt,
        quizId,
        instructorId,
      ]
    );
  }

  async open(quizId, instructorId, opensAt) {
    return queryRun(
      "UPDATE quizzes SET published = 1, opens_at = ? WHERE quiz_id = ? AND instructor_id = ?",
      [opensAt, quizId, instructorId]
    );
  }

  async close(quizId, instructorId) {
    return queryRun("UPDATE quizzes SET published = 0 WHERE quiz_id = ? AND instructor_id = ?", [
      quizId,
      instructorId,
    ]);
  }
}

export const quizRepository = new QuizRepository();
