import { instructorService } from "../../../domain/services/instructor.service.js";
import { sendServiceError } from "../utils/async-handler.util.js";

export class InstructorController {
  async createQuiz(req, res) {
    try {
      const result = await instructorService.createQuiz(req.user.id, req.body);
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }

  async listQuizzes(req, res) {
    try {
      const result = await instructorService.listQuizzes(req.user.id);
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }

  async getQuiz(req, res) {
    try {
      const result = await instructorService.getQuiz(req.user.id, req.params.quizId);
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }

  async updateQuiz(req, res) {
    try {
      const result = await instructorService.updateQuiz(req.user.id, req.params.quizId, req.body);
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }

  async openQuiz(req, res) {
    try {
      const result = await instructorService.openQuiz(req.user.id, req.params.quizId, req.body || {});
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }

  async closeQuiz(req, res) {
    try {
      const result = await instructorService.closeQuiz(req.user.id, req.params.quizId);
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }

  async getResults(req, res) {
    try {
      const result = await instructorService.getResults(req.user.id, req.params.quizId);
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }
}

export const instructorController = new InstructorController();
