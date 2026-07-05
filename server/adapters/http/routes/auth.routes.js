import { Router } from "express";
import { authController } from "../controllers/auth.controller.js";
import { authLimiter } from "../middlewares/rate-limit.middleware.js";
import { authRequired } from "../middlewares/auth.middleware.js";
import { asyncHandler } from "../utils/async-handler.util.js";

const authRoutes = Router();

authRoutes.post("/register-student", authLimiter, asyncHandler((req, res) => authController.registerStudent(req, res)));
authRoutes.post("/login", authLimiter, asyncHandler((req, res) => authController.login(req, res)));
authRoutes.get("/me", authRequired, asyncHandler((req, res) => authController.me(req, res)));

export default authRoutes;
