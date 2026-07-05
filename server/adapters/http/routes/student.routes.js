import { Router } from "express";
import { studentController } from "../controllers/student.controller.js";
import { authRequired, roleRequired } from "../middlewares/auth.middleware.js";
import { asyncHandler } from "../utils/async-handler.util.js";

const studentRoutes = Router();

studentRoutes.get(
  "/quizzes",
  authRequired,
  roleRequired("student"),
  asyncHandler((req, res) => studentController.listQuizzes(req, res))
);
studentRoutes.get(
  "/quiz/:quizId",
  authRequired,
  roleRequired("student"),
  asyncHandler((req, res) => studentController.startQuiz(req, res))
);
studentRoutes.post(
  "/attempt/:quizId/warning",
  authRequired,
  roleRequired("student"),
  asyncHandler((req, res) => studentController.recordWarning(req, res))
);
studentRoutes.post(
  "/submit/:quizId",
  authRequired,
  roleRequired("student"),
  asyncHandler((req, res) => studentController.submitQuiz(req, res))
);
studentRoutes.get(
  "/results",
  authRequired,
  roleRequired("student"),
  asyncHandler((req, res) => studentController.listResults(req, res))
);

export default studentRoutes;
