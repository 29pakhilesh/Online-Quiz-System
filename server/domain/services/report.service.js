import { quizRepository } from "../../repositories/quiz.repository.js";
import { attemptRepository } from "../../repositories/attempt.repository.js";
import { attemptAnswerRepository } from "../../repositories/attempt-answer.repository.js";
import { quizScoringService } from "./quiz-scoring.service.js";

export class ReportService {
  async getReport(requestUser, quizId, studentId) {
    await quizScoringService.recompute(quizId);

    const attempt = await attemptRepository.findLatestSubmittedAttempt(quizId, studentId);
    if (!attempt) throw Object.assign(new Error("Result not found."), { status: 404 });

    if (requestUser.role === "student" && Number(studentId) !== Number(requestUser.id)) {
      throw Object.assign(new Error("Forbidden"), { status: 403 });
    }

    if (requestUser.role === "instructor") {
      const quiz = await quizRepository.findInstructorId(quizId);
      if (!quiz || Number(quiz.instructor_id) !== Number(requestUser.id)) {
        throw Object.assign(new Error("Forbidden"), { status: 403 });
      }
    }

    const detailed = await attemptAnswerRepository.findDetailedByAttemptId(attempt.id);
    return { attempt, detailed };
  }
}

export class PublicService {
  async getRankings(quizId) {
    await quizScoringService.recompute(quizId);
    const quiz = await quizRepository.findPublicMeta(quizId);
    if (!quiz) throw Object.assign(new Error("Quiz not found."), { status: 404 });

    const rows = await attemptRepository.findRankings(quizId);
    const rankings = rows.map((row, idx) => ({
      rank: idx + 1,
      studentId: row.student_id,
      name: row.name,
      score: row.best_score,
      total: row.total,
    }));
    return { quiz, rankings };
  }
}

export const reportService = new ReportService();
export const publicService = new PublicService();
