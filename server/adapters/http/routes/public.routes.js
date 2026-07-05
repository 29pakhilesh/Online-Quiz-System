import { Router } from "express";
import { publicController } from "../controllers/report.controller.js";
import { asyncHandler } from "../utils/async-handler.util.js";

const publicRoutes = Router();

publicRoutes.get(
  "/rankings/:quizId",
  asyncHandler((req, res) => publicController.getRankings(req, res))
);

export default publicRoutes;
