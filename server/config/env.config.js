import "dotenv/config";

function mysqlConfig() {
  return {
    host: process.env.MYSQL_HOST || process.env.MYSQLHOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || process.env.MYSQLPORT || 3306),
    user: process.env.MYSQL_USER || process.env.MYSQLUSER || "root",
    password: process.env.MYSQL_PASSWORD || process.env.MYSQLPASSWORD || "",
    database: process.env.MYSQL_DATABASE || process.env.MYSQLDATABASE || "online_quiz_system",
    ssl: process.env.MYSQL_SSL === "true",
    skipDbCreate: process.env.MYSQL_SKIP_DB_CREATE === "true",
  };
}

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || "development",
  isProduction: process.env.NODE_ENV === "production",
  mysql: mysqlConfig(),
  jwtSecret: process.env.JWT_SECRET || "online-quiz-secret-key",
};
