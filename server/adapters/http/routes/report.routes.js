import { Router } from "express";
import { reportController } from "../controllers/report.controller.js";
import { authRequired } from "../middlewares/auth.middleware.js";
import { asyncHandler } from "../utils/async-handler.util.js";

const reportRoutes = Router();

reportRoutes.get(
  "/:quizId/:studentId",
  authRequired,
  asyncHandler((req, res) => reportController.getReport(req, res))
);

export default reportRoutes;
