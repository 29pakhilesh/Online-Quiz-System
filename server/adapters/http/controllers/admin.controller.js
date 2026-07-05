import { adminService } from "../../../domain/services/admin.service.js";
import { auditService } from "../../../domain/services/audit.service.js";
import { sendServiceError } from "../utils/async-handler.util.js";

export class AdminController {
  async createInstructor(req, res) {
    try {
      const result = await adminService.createInstructor(req.user, req.body);
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }

  async deleteInstructor(req, res) {
    try {
      const result = await adminService.deleteInstructor(req.user, req.params.id, req.body.adminPassword);
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }

  async listInstructors(_req, res) {
    try {
      const result = await adminService.listInstructors();
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }

  async listQuizzes(_req, res) {
    try {
      const result = await adminService.listQuizzes();
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }

  async listAuditLogs(_req, res) {
    try {
      const result = await auditService.listRecent();
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }
}

export const adminController = new AdminController();
