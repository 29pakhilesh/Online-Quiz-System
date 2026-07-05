import { withTransaction } from "../../infrastructure/database/database.connection.js";
import { quizRepository } from "../../repositories/quiz.repository.js";
import { questionRepository } from "../../repositories/question.repository.js";
import { attemptRepository } from "../../repositories/attempt.repository.js";
import { attemptAnswerRepository } from "../../repositories/attempt-answer.repository.js";
import { quizScoringService } from "./quiz-scoring.service.js";

export class StudentService {
  async listQuizzes() {
    const quizzes = await quizRepository.findPublishedForStudents();
    return { quizzes };
  }

  async startQuiz(studentId, quizId) {
    const quiz = await quizRepository.findByQuizId(quizId);
    if (!quiz) throw Object.assign(new Error("Quiz not found."), { status: 404 });
    if (quiz.published !== 1) {
      throw Object.assign(new Error("Quiz is currently closed by instructor."), { status: 400 });
    }
    if (quiz.opens_at && new Date(quiz.opens_at).getTime() > Date.now()) {
      const error = Object.assign(new Error("Quiz is not open yet."), {
        status: 400,
        opensAt: quiz.opens_at,
      });
      throw error;
    }

    const activeAttempt = await attemptRepository.findActiveAttempt(quizId, studentId);
    if (!activeAttempt) {
      const submittedCount = Number((await attemptRepository.countSubmittedByStudent(quizId, studentId)).total);
      if (quiz.max_submissions !== null && submittedCount >= Number(quiz.max_submissions)) {
        throw Object.assign(new Error("Maximum submission attempts reached for this quiz."), { status: 400 });
      }
      await attemptRepository.createAttempt(quizId, studentId);
    }

    const questions = await questionRepository.findForStudentAttempt(quizId);
    return { quiz, questions };
  }

  async recordWarning(studentId, quizId) {
    const quiz = await quizRepository.findTabSwitchSetting(quizId);
    const attempt = await attemptRepository.findActiveAttemptFull(quizId, studentId);
    if (!attempt) throw Object.assign(new Error("Attempt is not active."), { status: 400 });

    if (!quiz || Number(quiz.restrict_tab_switch) === 0) {
      return { warningCount: attempt.warning_count, forceSubmit: false };
    }

    const warningCount = Math.min(3, Number(attempt.warning_count) + 1);
    await attemptRepository.updateWarningCount(attempt.id, warningCount);
    return { warningCount, forceSubmit: warningCount >= 3 };
  }

  async submitQuiz(studentId, quizId, { answers = {}, autoSubmitted = false }) {
    const attempt = await attemptRepository.findActiveAttemptFull(quizId, studentId);
    if (!attempt) throw Object.assign(new Error("Attempt not found."), { status: 404 });

    const questions = await questionRepository.findScoringByQuizId(quizId);
    let score = 0;

    await withTransaction(async (tx) => {
      for (const question of questions) {
        const selected = answers[question.id] || null;
        const isCorrect = selected && selected === question.correct_option ? 1 : 0;
        score += isCorrect;
        await attemptAnswerRepository.insert(tx, attempt.id, question.id, selected, isCorrect);
      }
      await attemptRepository.submitAttempt(tx, attempt.id, score, questions.length, autoSubmitted);
    });

    const quiz = await quizRepository.findMarksVisibility(quizId);
    return {
      submitted: true,
      attemptId: attempt.id,
      quizId,
      score,
      total: questions.length,
      visibleToStudent: Boolean(quiz.show_marks_to_students),
    };
  }

  async listResults(studentId) {
    const quizRows = await attemptRepository.findDistinctSubmittedQuizIds(studentId);
    for (const row of quizRows) await quizScoringService.recompute(row.quiz_id);
    const attempts = await attemptRepository.findStudentResults(studentId);
    return { attempts };
  }
}

export const studentService = new StudentService();
