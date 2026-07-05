import { Router } from "express";
import { instructorController } from "../controllers/instructor.controller.js";
import { authRequired, roleRequired } from "../middlewares/auth.middleware.js";
import { asyncHandler } from "../utils/async-handler.util.js";

const instructorRoutes = Router();

instructorRoutes.post(
  "/quizzes",
  authRequired,
  roleRequired("instructor"),
  asyncHandler((req, res) => instructorController.createQuiz(req, res))
);
instructorRoutes.get(
  "/quizzes",
  authRequired,
  roleRequired("instructor"),
  asyncHandler((req, res) => instructorController.listQuizzes(req, res))
);
instructorRoutes.get(
  "/quizzes/:quizId",
  authRequired,
  roleRequired("instructor"),
  asyncHandler((req, res) => instructorController.getQuiz(req, res))
);
instructorRoutes.put(
  "/quizzes/:quizId",
  authRequired,
  roleRequired("instructor"),
  asyncHandler((req, res) => instructorController.updateQuiz(req, res))
);
instructorRoutes.patch(
  "/quizzes/:quizId/open",
  authRequired,
  roleRequired("instructor"),
  asyncHandler((req, res) => instructorController.openQuiz(req, res))
);
instructorRoutes.patch(
  "/quizzes/:quizId/close",
  authRequired,
  roleRequired("instructor"),
  asyncHandler((req, res) => instructorController.closeQuiz(req, res))
);
instructorRoutes.get(
  "/results/:quizId",
  authRequired,
  roleRequired("instructor"),
  asyncHandler((req, res) => instructorController.getResults(req, res))
);

export default instructorRoutes;
