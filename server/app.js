import express from "express";
import cors from "cors";
import helmet from "helmet";
import path from "path";
import { fileURLToPath } from "url";
import { env } from "./config/env.config.js";
import apiRoutes from "./adapters/http/routes/routes.index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(express.json());
  app.use("/api", apiRoutes);

  if (env.isProduction) {
    const distPath = path.join(__dirname, "../dist");
    app.use(express.static(distPath));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  return app;
}
