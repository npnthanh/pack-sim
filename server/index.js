import http from "node:http";
import { createApp, serveBuild } from "./app.js";
import { config } from "./config.js";
import { migrate } from "./db/migrate.js";
import { pool } from "./db/pool.js";

const dev = process.argv.includes("--dev");

try {
  await migrate();
  const app = await createApp({ dev });
  const server = http.createServer(app);
  if (dev) {
    const { createServer } = await import("vite");
    const vite = await createServer({ server: { middlewareMode: true, hmr: { server } }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    serveBuild(app);
  }
  server.on("error", (err) => {
    console.error(err.code === "EADDRINUSE" ? `Cổng ${config.port} đang bận.` : err);
    process.exit(1);
  });
  server.listen(config.port, config.host, () => console.log(`Game: http://localhost:${config.port}`));
  // Windows phân giải "localhost" sang IPv6 trước; không lắng nghe ở đó thì mỗi kết nối mới chậm ~200ms.
  if (config.host === "127.0.0.1") {
    const v6 = http.createServer(app);
    v6.on("error", () => {});
    v6.on("upgrade", (req, socket, head) => server.emit("upgrade", req, socket, head));
    v6.listen(config.port, "::1");
  }
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
      server.close();
      server.closeAllConnections();
      pool.end().finally(() => process.exit(0));
    });
  }
} catch (err) {
  const hint = err.code === "ECONNREFUSED" ? "Không kết nối được MySQL. Hãy bật MySQL trong XAMPP rồi chạy lại." : err;
  console.error(hint);
  process.exit(1);
}
