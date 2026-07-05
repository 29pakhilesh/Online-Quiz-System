import { nanoid } from "nanoid";
import { withTransaction } from "../../infrastructure/database/database.connection.js";
import { quizRepository } from "../../repositories/quiz.repository.js";
import { questionRepository } from "../../repositories/question.repository.js";
import { attemptRepository } from "../../repositories/attempt.repository.js";
import { quizScoringService } from "./quiz-scoring.service.js";
import {
  parseMaxSubmissions,
  parseOpensAt,
  validateQuizPayload,
  validateQuizUpdateAfterSubmissions,
} from "../validators/quiz-payload.validator.js";

export class InstructorService {
  async createQuiz(instructorId, payload) {
    const { title, description, durationMinutes, showMarksToStudents, restrictTabSwitch, maxSubmissions, opensAt, questions } =
      payload;

    const payloadError = validateQuizPayload({ title, durationMinutes, questions });
    if (payloadError) throw Object.assign(new Error(payloadError), { status: 400 });

    const { value: parsedMaxSubmissions, error: maxError } = parseMaxSubmissions(maxSubmissions);
    if (maxError) throw Object.assign(new Error(maxError), { status: 400 });

    const { value: parsedOpensAt, error: opensError } = parseOpensAt(opensAt);
    if (opensError) throw Object.assign(new Error(opensError), { status: 400 });

    const quizId = `QZ-${nanoid(7).toUpperCase()}`;

    await withTransaction(async (tx) => {
      await quizRepository.insert(tx, {
        quizId,
        title,
        description: description || "",
        instructorId,
        durationMinutes: Number(durationMinutes),
        showMarksToStudents: Boolean(showMarksToStudents),
        restrictTabSwitch: restrictTabSwitch !== false,
        maxSubmissions: parsedMaxSubmissions,
        opensAt: parsedOpensAt,
      });
      for (const question of questions) {
        await questionRepository.insert(tx, quizId, question);
      }
    });

    return { message: "Quiz created.", quizId };
  }

  async listQuizzes(instructorId) {
    const quizzes = await quizRepository.findByInstructor(instructorId);
    return { quizzes };
  }

  async getQuiz(instructorId, quizId) {
    const quiz = await quizRepository.findByQuizIdAndInstructor(quizId, instructorId);
    if (!quiz) throw Object.assign(new Error("Quiz not found."), { status: 404 });
    const questions = await questionRepository.findByQuizId(quizId);
    return { quiz, questions };
  }

  async updateQuiz(instructorId, quizId, payload) {
    const existing = await quizRepository.findByQuizIdAndInstructor(quizId, instructorId);
    if (!existing) throw Object.assign(new Error("Quiz not found."), { status: 404 });

    const { title, description, durationMinutes, showMarksToStudents, restrictTabSwitch, maxSubmissions, opensAt, questions } =
      payload;

    const payloadError = validateQuizPayload({ title, durationMinutes, questions });
    if (payloadError) throw Object.assign(new Error(payloadError), { status: 400 });

    const { value: parsedMaxSubmissions, error: maxError } = parseMaxSubmissions(maxSubmissions);
    if (maxError) throw Object.assign(new Error(maxError), { status: 400 });

    const { value: parsedOpensAt, error: opensError } = parseOpensAt(opensAt);
    if (opensError) throw Object.assign(new Error(opensError), { status: 400 });

    const existingQuestions = await questionRepository.findEditableByQuizId(quizId);
    const hasSubmittedAttempts = Number((await attemptRepository.countSubmittedByQuiz(quizId)).total) > 0;
    const existingIds = new Set(existingQuestions.map((q) => Number(q.id)));
    const incomingIds = new Set(questions.filter((q) => q.id).map((q) => Number(q.id)));

    if (hasSubmittedAttempts) {
      const updateError = validateQuizUpdateAfterSubmissions(existingQuestions, questions);
      if (updateError) throw Object.assign(new Error(updateError), { status: 400 });
    }

    await withTransaction(async (tx) => {
      await quizRepository.update(tx, quizId, instructorId, {
        title,
        description: description || "",
        durationMinutes: Number(durationMinutes),
        showMarksToStudents: Boolean(showMarksToStudents),
        restrictTabSwitch: restrictTabSwitch !== false,
        maxSubmissions: parsedMaxSubmissions,
        opensAt: parsedOpensAt,
      });

      for (const question of questions) {
        if (question.id && existingIds.has(Number(question.id))) {
          await questionRepository.update(tx, quizId, { ...question, id: Number(question.id) });
        } else {
          await questionRepository.insert(tx, quizId, question);
        }
      }

      if (!hasSubmittedAttempts) {
        for (const id of existingIds) {
          if (!incomingIds.has(id)) await questionRepository.deleteById(tx, id, quizId);
        }
      }
    });

    await quizScoringService.recompute(quizId);
    return { message: "Quiz updated successfully." };
  }

  async openQuiz(instructorId, quizId, { skipTimer = false, opensAt = null } = {}) {
    const quiz = await quizRepository.findQuizIdByInstructor(quizId, instructorId);
    if (!quiz) throw Object.assign(new Error("Quiz not found."), { status: 404 });

    let parsedOpensAt = null;
    if (!skipTimer && opensAt) {
      const { value, error } = parseOpensAt(opensAt);
      if (error) throw Object.assign(new Error("Invalid open time."), { status: 400 });
      parsedOpensAt = value;
    }
    if (!skipTimer && !parsedOpensAt) {
      throw Object.assign(new Error("Select an open time or use Skip Timer."), { status: 400 });
    }
    if (skipTimer) parsedOpensAt = new Date().toISOString().slice(0, 19).replace("T", " ");

    await quizRepository.open(quizId, instructorId, parsedOpensAt);
    return {
      message: skipTimer ? "Quiz opened immediately." : "Quiz opened with configured timer.",
      opensAt: parsedOpensAt,
    };
  }

  async closeQuiz(instructorId, quizId) {
    const quiz = await quizRepository.findQuizIdByInstructor(quizId, instructorId);
    if (!quiz) throw Object.assign(new Error("Quiz not found."), { status: 404 });
    await quizRepository.close(quizId, instructorId);
    return { message: "Quiz closed. It is no longer visible to students." };
  }

  async getResults(instructorId, quizId) {
    const quiz = await quizRepository.findByQuizIdAndInstructor(quizId, instructorId);
    if (!quiz) throw Object.assign(new Error("Quiz not found."), { status: 404 });
    await quizScoringService.recompute(quizId);
    const results = await attemptRepository.findInstructorResults(quizId);
    return { quiz, results };
  }
}

export const instructorService = new InstructorService();
