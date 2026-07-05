import { Router } from "express";
import { adminController } from "../controllers/admin.controller.js";
import { authRequired, roleRequired } from "../middlewares/auth.middleware.js";
import { adminLimiter } from "../middlewares/rate-limit.middleware.js";
import { asyncHandler } from "../utils/async-handler.util.js";

const adminRoutes = Router();

adminRoutes.post(
  "/instructors",
  authRequired,
  roleRequired("admin"),
  adminLimiter,
  asyncHandler((req, res) => adminController.createInstructor(req, res))
);
adminRoutes.delete(
  "/instructors/:id",
  authRequired,
  roleRequired("admin"),
  adminLimiter,
  asyncHandler((req, res) => adminController.deleteInstructor(req, res))
);
adminRoutes.get(
  "/instructors",
  authRequired,
  roleRequired("admin"),
  asyncHandler((req, res) => adminController.listInstructors(req, res))
);
adminRoutes.get(
  "/quizzes",
  authRequired,
  roleRequired("admin"),
  asyncHandler((req, res) => adminController.listQuizzes(req, res))
);
adminRoutes.get(
  "/audit-logs",
  authRequired,
  roleRequired("admin"),
  asyncHandler((req, res) => adminController.listAuditLogs(req, res))
);

export default adminRoutes;
