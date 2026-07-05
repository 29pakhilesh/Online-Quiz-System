import { queryAll, queryRun } from "../infrastructure/database/database.connection.js";

export class AttemptAnswerRepository {
  async findByAttemptId(attemptId) {
    return queryAll(
      "SELECT id, question_id, selected_option FROM attempt_answers WHERE attempt_id = ?",
      [attemptId]
    );
  }

  async findDetailedByAttemptId(attemptId) {
    return queryAll(
      `SELECT q.prompt, q.correct_option, q.option_a, q.option_b, q.option_c, q.option_d,
              aa.selected_option, aa.is_correct
       FROM attempt_answers aa
       JOIN questions q ON q.id = aa.question_id
       WHERE aa.attempt_id = ?`,
      [attemptId]
    );
  }

  async insert(tx, attemptId, questionId, selectedOption, isCorrect) {
    return tx.run(
      "INSERT INTO attempt_answers (attempt_id, question_id, selected_option, is_correct) VALUES (?, ?, ?, ?)",
      [attemptId, questionId, selectedOption, isCorrect]
    );
  }

  async updateCorrectness(tx, id, isCorrect) {
    return tx.run("UPDATE attempt_answers SET is_correct = ? WHERE id = ?", [isCorrect, id]);
  }
}

export const attemptAnswerRepository = new AttemptAnswerRepository();
