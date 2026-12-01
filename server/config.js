import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

try {
  process.loadEnvFile(path.join(ROOT, ".env"));
} catch {
  // Không có .env: dùng biến môi trường hoặc giá trị mặc định của XAMPP.
}

export const config = {
  port: Number(process.env.PORT || 5173),
  host: process.env.HOST || "127.0.0.1",
  secureCookie: process.env.SECURE_COOKIE === "1",
  trustProxy: process.env.TRUST_PROXY === "1",
  db: {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "pack_sim"
  }
};

if (!/^[A-Za-z0-9_]+$/.test(config.db.database)) {
  throw new Error("DB_NAME chỉ được chứa chữ, số và dấu gạch dưới.");
}
