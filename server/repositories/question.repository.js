import { queryAll, queryRun } from "../infrastructure/database/database.connection.js";

export class QuestionRepository {
  async findByQuizId(quizId) {
    return queryAll(
      "SELECT id, prompt, option_a, option_b, option_c, option_d, correct_option FROM questions WHERE quiz_id = ?",
      [quizId]
    );
  }

  async findEditableByQuizId(quizId) {
    return queryAll(
      "SELECT id, prompt, option_a, option_b, option_c, option_d FROM questions WHERE quiz_id = ?",
      [quizId]
    );
  }

  async findForStudentAttempt(quizId) {
    return queryAll(
      "SELECT id, prompt, option_a, option_b, option_c, option_d FROM questions WHERE quiz_id = ?",
      [quizId]
    );
  }

  async findScoringByQuizId(quizId) {
    return queryAll("SELECT id, correct_option FROM questions WHERE quiz_id = ?", [quizId]);
  }

  async insert(tx, quizId, question) {
    return tx.run(
      "INSERT INTO questions (quiz_id, prompt, option_a, option_b, option_c, option_d, correct_option) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [quizId, question.prompt, question.options.A, question.options.B, question.options.C, question.options.D, question.correctOption]
    );
  }

  async update(tx, quizId, question) {
    return tx.run(
      `UPDATE questions
       SET prompt = ?, option_a = ?, option_b = ?, option_c = ?, option_d = ?, correct_option = ?
       WHERE id = ? AND quiz_id = ?`,
      [
        question.prompt,
        question.options.A,
        question.options.B,
        question.options.C,
        question.options.D,
        question.correctOption,
        question.id,
        quizId,
      ]
    );
  }

  async deleteById(tx, id, quizId) {
    return tx.run("DELETE FROM questions WHERE id = ? AND quiz_id = ?", [id, quizId]);
  }
}

export const questionRepository = new QuestionRepository();
