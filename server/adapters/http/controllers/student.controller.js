import { studentService } from "../../../domain/services/student.service.js";
import { sendServiceError } from "../utils/async-handler.util.js";

export class StudentController {
  async listQuizzes(_req, res) {
    try {
      const result = await studentService.listQuizzes();
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }

  async startQuiz(req, res) {
    try {
      const result = await studentService.startQuiz(req.user.id, req.params.quizId);
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }

  async recordWarning(req, res) {
    try {
      const result = await studentService.recordWarning(req.user.id, req.params.quizId);
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }

  async submitQuiz(req, res) {
    try {
      const result = await studentService.submitQuiz(req.user.id, req.params.quizId, req.body);
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }

  async listResults(req, res) {
    try {
      const result = await studentService.listResults(req.user.id);
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }
}

export const studentController = new StudentController();
