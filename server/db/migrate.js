import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";
import { ROOT, config } from "../config.js";

const MIGRATIONS = path.join(ROOT, "server", "db", "migrations");

// Tạo database nếu chưa có rồi chạy các file .sql chưa áp dụng.
export async function migrate(log = console.log) {
  const { database, ...server } = config.db;
  const conn = await mysql.createConnection({ ...server, charset: "utf8mb4_unicode_ci", multipleStatements: true });
  try {
    const [exists] = await conn.query("SELECT 1 FROM information_schema.schemata WHERE schema_name = ?", [database]);
    if (!exists.length) {
      await conn.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    }
    await conn.query(`USE \`${database}\``);
    await conn.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(120) PRIMARY KEY, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)"
    );
    const [rows] = await conn.query("SELECT name FROM schema_migrations");
    const done = new Set(rows.map((r) => r.name));
    for (const file of fs.readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort()) {
      if (done.has(file)) continue;
      await conn.query(fs.readFileSync(path.join(MIGRATIONS, file), "utf8"));
      await conn.query("INSERT INTO schema_migrations (name) VALUES (?)", [file]);
      log(`✓ ${file}`);
    }
  } finally {
    await conn.end();
  }
}
