import { reportService, publicService } from "../../../domain/services/report.service.js";
import { sendServiceError } from "../utils/async-handler.util.js";

export class ReportController {
  async getReport(req, res) {
    try {
      const result = await reportService.getReport(req.user, req.params.quizId, req.params.studentId);
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }
}

export class PublicController {
  async getRankings(req, res) {
    try {
      const result = await publicService.getRankings(req.params.quizId);
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }
}

export const reportController = new ReportController();
export const publicController = new PublicController();
