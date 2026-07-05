import { attemptRepository } from "../../repositories/attempt.repository.js";
import { attemptAnswerRepository } from "../../repositories/attempt-answer.repository.js";
import { questionRepository } from "../../repositories/question.repository.js";
import { withTransaction } from "../../infrastructure/database/database.connection.js";

export class QuizScoringService {
  async recompute(quizId) {
    const questions = await questionRepository.findScoringByQuizId(quizId);
    const questionMap = new Map(questions.map((q) => [Number(q.id), q.correct_option]));
    const attempts = await attemptRepository.findSubmittedIdsByQuiz(quizId);

    await withTransaction(async (tx) => {
      for (const attempt of attempts) {
        const rows = await attemptAnswerRepository.findByAttemptId(attempt.id);
        let score = 0;
        for (const row of rows) {
          const correct = questionMap.get(Number(row.question_id));
          const isCorrect = correct && row.selected_option === correct ? 1 : 0;
          score += isCorrect;
          await tx.run("UPDATE attempt_answers SET is_correct = ? WHERE id = ?", [isCorrect, row.id]);
        }
        await attemptRepository.updateScore(tx, attempt.id, score, questions.length);
      }
    });
  }
}

export const quizScoringService = new QuizScoringService();
