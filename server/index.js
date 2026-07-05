import { env } from "./config/env.config.js";
import { initializePool } from "./infrastructure/database/database.connection.js";
import { initializeSchema } from "./infrastructure/database/schema.initializer.js";
import { createApp } from "./app.js";

async function bootstrap() {
  await initializePool();
  await initializeSchema();

  const app = createApp();
  app.listen(env.port, "0.0.0.0", () => {
    console.log(`Server running on port ${env.port}`);
    if (!env.isProduction) {
      console.log("Default admin login: admin@quiz.com / admin123");
    }
  });
}

bootstrap().catch((error) => {
  console.error("Failed to start server:", error.message);
  if (error.code) console.error("Error code:", error.code);
  process.exit(1);
});
