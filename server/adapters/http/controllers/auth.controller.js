import { authService } from "../../../domain/services/auth.service.js";
import { sendServiceError } from "../utils/async-handler.util.js";

export class AuthController {
  async registerStudent(req, res) {
    try {
      const result = await authService.registerStudent(req.body);
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }

  async login(req, res) {
    try {
      const result = await authService.login(req.body);
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }

  async me(req, res) {
    try {
      const result = await authService.getProfile(req.user.id);
      return res.json(result);
    } catch (error) {
      return sendServiceError(res, error);
    }
  }
}

export const authController = new AuthController();
