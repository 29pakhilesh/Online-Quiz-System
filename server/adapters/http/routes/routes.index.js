import { Router } from "express";
import authRoutes from "./auth.routes.js";
import adminRoutes from "./admin.routes.js";
import instructorRoutes from "./instructor.routes.js";
import studentRoutes from "./student.routes.js";
import reportRoutes from "./report.routes.js";
import publicRoutes from "./public.routes.js";
import { healthController } from "../controllers/health.controller.js";

const apiRoutes = Router();

apiRoutes.get("/health", (req, res) => healthController.health(req, res));
apiRoutes.use("/auth", authRoutes);
apiRoutes.use("/admin", adminRoutes);
apiRoutes.use("/instructor", instructorRoutes);
apiRoutes.use("/student", studentRoutes);
apiRoutes.use("/report", reportRoutes);
apiRoutes.use("/public", publicRoutes);

export default apiRoutes;
