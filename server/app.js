import fs from "node:fs";
import path from "node:path";
import compression from "compression";
import express from "express";
import { SESSION_MAX_AGE, findUser, login, logout, register } from "./auth.js";
import { ROOT, config } from "./config.js";
import { loadCatalog, publicCatalog } from "./game/catalog.js";
import { createGameService } from "./game/service.js";
import { HttpError, rateLimit, readCookie } from "./http.js";

const COOKIE = "pack_sim_session";

export async function createApp({ now, dev = false, authLimit: maxAuth = 20 } = {}) {
  const catalog = await loadCatalog();
  const game = createGameService(catalog, now);
  const catalogJson = JSON.stringify(publicCatalog(catalog));
  // Trang chỉ được chạy mã và kết nối tới chính server game: script/kết nối ngoài bị chèn vào sẽ bị trình duyệt chặn.
  const csp = [
    "default-src 'none'", `script-src 'self'${dev ? " 'unsafe-inline'" : ""}`, "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:", "font-src 'self' data:", `connect-src 'self'${dev ? " ws:" : ""}`,
    "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'"
  ].join("; ");
  const app = express();
  app.disable("x-powered-by");
  if (config.trustProxy) app.set("trust proxy", 1);

  app.use((req, res, next) => {
    res.set({ "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "same-origin", "Content-Security-Policy": csp });
    next();
  });

  // URL chứa hash nội dung nên trình duyệt được phép giữ ảnh vĩnh viễn, không cần hỏi lại server.
  app.get("/img/:file", (req, res) => {
    const data = catalog.imageFiles.get(req.params.file.replace(/\.webp$/, ""));
    if (!data) return res.status(404).end();
    res.set({ "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" });
    return res.end(data);
  });

  app.use(compression());
  const api = express.Router();
  api.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    // Chặn CSRF: chỉ nhận JSON từ chính trang này.
    if (req.method === "POST") {
      const origin = req.get("origin");
      if (!req.is("application/json") || (origin && new URL(origin).host !== req.get("host"))) {
        throw new HttpError(403, "Yêu cầu không hợp lệ.");
      }
    }
    next();
  });
  api.use(express.json({ limit: "20kb" }));

  api.get("/catalog", (req, res) => {
    res.set("Cache-Control", "no-cache");
    res.type("json").send(catalogJson);
  });

  const setCookie = (res, token) =>
    res.cookie(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: config.secureCookie, maxAge: SESSION_MAX_AGE, path: "/" });
  const tokenOf = (req) => readCookie(req, COOKIE);
  const authLimit = rateLimit({ max: maxAuth, windowMs: 5 * 60000 });

  api.post("/auth/register", authLimit, async (req, res) => {
    const { token, user } = await register(game, req.body);
    setCookie(res, token);
    res.json({ user, game: await game.load(user.id) });
  });
  api.post("/auth/login", authLimit, async (req, res) => {
    const { token, user } = await login(req.body);
    setCookie(res, token);
    res.json({ user, game: await game.load(user.id) });
  });
  api.post("/auth/logout", async (req, res) => {
    await logout(tokenOf(req));
    res.clearCookie(COOKIE, { path: "/" });
    res.json({});
  });

  api.use(async (req, res, next) => {
    req.user = await findUser(tokenOf(req));
    // Chưa đăng nhập là trạng thái bình thường khi mở trang, không phải lỗi.
    if (!req.user && req.path === "/me") return res.json({ user: null });
    if (!req.user) throw new HttpError(401, "Phiên đăng nhập đã hết hạn.");
    return next();
  });

  api.get("/me", async (req, res) => res.json({ user: req.user, game: await game.load(req.user.id) }));
  api.get("/leaderboard", async (req, res) => res.json({ rows: await game.leaderboard() }));

  const uidOf = (body) => {
    if (!/^[0-9a-f]{24}$/.test(body.uid || "")) throw new HttpError(400, "Mã thẻ không hợp lệ.");
    return body.uid;
  };
  const actions = {
    "packs/open": (id, b) => game.openPack(id, String(b.packId)),
    "packs/reveal": (id, b) => game.reveal(id, { from: Number(b.from), all: b.all === true }),
    "cards/toggle-list": (id, b) => game.toggleList(id, uidOf(b)),
    "cards/price": (id, b) => game.setPrice(id, uidOf(b), Number(b.price)),
    "cards/sell": (id, b) => game.sell(id, uidOf(b)),
    "cards/sell-listed": (id) => game.sellListed(id),
    "cards/sell-duplicates": (id) => game.sellDuplicates(id),
    "market/buy": (id, b) => game.buyOffer(id, uidOf(b)),
    "market/refresh": (id) => game.refreshMarket(id),
    "market/tick": (id, b) => game.tick(id, b.auto === true),
    "forge/craft": (id, b) => game.craft(id, String(b.recipeId)),
    "missions/claim": (id, b) => game.claimMission(id, String(b.missionId)),
    "missions/claim-all": (id) => game.claimAllMissions(id),
    "daily/claim": (id) => game.claimDaily(id),
    "relief/claim": (id) => game.claimRelief(id),
    reset: (id) => game.reset(id)
  };
  for (const [name, run] of Object.entries(actions)) {
    api.post(`/game/${name}`, async (req, res) => res.json(await run(req.user.id, req.body || {})));
  }
  api.use(() => {
    throw new HttpError(404, "Endpoint không tồn tại.");
  });
  app.use("/api", api);
  app.use("/api", (err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err instanceof HttpError ? err.status : err.status >= 400 && err.status < 500 ? err.status : 500;
    if (status === 500) console.error(err);
    return res.status(status).json({ error: err instanceof HttpError ? err.message : status === 500 ? "Máy chủ gặp lỗi, vui lòng thử lại." : "Yêu cầu không hợp lệ." });
  });
  return app;
}

export function serveBuild(app) {
  const dist = path.join(ROOT, "dist");
  if (!fs.existsSync(path.join(dist, "index.html"))) throw new Error("Chưa có bản build. Hãy chạy: npm run build");
  app.use("/assets", express.static(path.join(dist, "assets"), { immutable: true, maxAge: "1y", fallthrough: false }));
  app.use(express.static(dist));
}
