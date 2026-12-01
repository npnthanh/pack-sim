import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import {
  cachePlayerPhotosInSql,
  getAllSqlPlayers,
  getSqlDumpFilePath,
  getUserByToken,
  loadUserGameState,
  loginUser,
  logoutToken,
  registerUser,
  saveUserGameState
} from "./server/sqlDatabase.js";

const IMG_CACHE_DIR = path.resolve(process.cwd(), "database", "img_cache");
if (!fs.existsSync(IMG_CACHE_DIR)) {
  fs.mkdirSync(IMG_CACHE_DIR, { recursive: true });
}

const inflightImgFetches = new Map();

async function fetchAndCachePlayerImage(name, wikiTitle, targetUrl) {
  const key = crypto.createHash("sha1").update(String(name || targetUrl || "unknown")).digest("hex");
  const binPath = path.join(IMG_CACHE_DIR, `${key}.img`);
  const metaPath = path.join(IMG_CACHE_DIR, `${key}.json`);

  if (fs.existsSync(binPath) && fs.existsSync(metaPath)) {
    try {
      const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
      const buf = fs.readFileSync(binPath);
      if (buf.length > 200) {
        return { buffer: buf, contentType: meta.contentType || "image/jpeg" };
      }
    } catch {
      // ignore corrupted cache
    }
  }

  if (inflightImgFetches.has(key)) {
    return inflightImgFetches.get(key);
  }

  const job = (async () => {
    const headers = {
      "User-Agent": "PackDynastyGame/2.0 (https://localhost:5173; contact@packdynasty.local)",
      Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8"
    };

    let finalUrl = targetUrl;
    let imgRes = null;

    if (finalUrl) {
      try {
        imgRes = await fetch(finalUrl, { headers });
      } catch {
        imgRes = null;
      }
    }

    // If static URL failed or was 404/429, auto-resolve from Wikipedia pageimages API
    if (!imgRes || !imgRes.ok) {
      const queryTitle = wikiTitle || name;
      if (queryTitle) {
        try {
          const wikiApi = `https://en.wikipedia.org/w/api.php?action=query&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=400&format=json&titles=${encodeURIComponent(
            queryTitle
          )}`;
          const apiRes = await fetch(wikiApi, { headers });
          if (apiRes.ok) {
            const data = await apiRes.json();
            const page = Object.values(data?.query?.pages || {})[0];
            if (page?.thumbnail?.source) {
              finalUrl = page.thumbnail.source;
              cachePlayerPhotosInSql({ [name]: finalUrl });
              imgRes = await fetch(finalUrl, { headers });
            }
          }
        } catch {
          // ignore
        }
      }
    }

    if (!imgRes || !imgRes.ok) {
      throw new Error("Image not available");
    }

    const arrayBuffer = await imgRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const contentType = imgRes.headers.get("content-type") || "image/jpeg";

    if (buffer.length > 200) {
      fs.writeFileSync(binPath, buffer);
      fs.writeFileSync(metaPath, JSON.stringify({ name, finalUrl, contentType }), "utf8");
    }

    return { buffer, contentType };
  })().finally(() => {
    inflightImgFetches.delete(key);
  });

  inflightImgFetches.set(key, job);
  return job;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 5 * 1024 * 1024) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function sqlApiPlugin() {
  return {
    name: "pack-dynasty-sql-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url || "";
        if (!url.startsWith("/api/")) {
          return next();
        }

        const authHeader = req.headers.authorization || "";
        const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

        try {
          if (req.method === "POST" && url === "/api/auth/register") {
            const body = await readJsonBody(req);
            const result = registerUser(body);
            return sendJson(res, 200, { ok: true, ...result });
          }

          if (req.method === "POST" && url === "/api/auth/login") {
            const body = await readJsonBody(req);
            const result = loginUser(body);
            return sendJson(res, 200, { ok: true, ...result });
          }

          if (req.method === "POST" && url === "/api/auth/logout") {
            logoutToken(token);
            return sendJson(res, 200, { ok: true });
          }

          if (req.method === "GET" && url === "/api/auth/me") {
            const user = getUserByToken(token);
            if (!user) {
              return sendJson(res, 401, { ok: false, error: "Phiên đăng nhập không hợp lệ." });
            }
            const game = loadUserGameState(user.id);
            return sendJson(res, 200, { ok: true, user, game });
          }

          if (req.method === "POST" && url === "/api/game/save") {
            const user = getUserByToken(token);
            if (!user) {
              return sendJson(res, 401, { ok: false, error: "Chưa đăng nhập." });
            }
            const body = await readJsonBody(req);
            const nextGame = body?.game || body?.gameState;
            if (nextGame) {
              saveUserGameState(user.id, nextGame);
            }
            return sendJson(res, 200, { ok: true });
          }

          if (req.method === "GET" && url === "/api/players") {
            const players = getAllSqlPlayers();
            return sendJson(res, 200, { ok: true, players });
          }

          if (req.method === "POST" && url === "/api/photos/cache") {
            const body = await readJsonBody(req);
            cachePlayerPhotosInSql(body?.photos);
            return sendJson(res, 200, { ok: true });
          }

          if (req.method === "GET" && url.startsWith("/api/img?")) {
            const parsedUrl = new URL(url, "http://localhost:5173");
            const name = parsedUrl.searchParams.get("name") || "";
            const wikiTitle = parsedUrl.searchParams.get("wiki") || name;
            const targetUrl = parsedUrl.searchParams.get("url") || "";

            try {
              const { buffer, contentType } = await fetchAndCachePlayerImage(name, wikiTitle, targetUrl);
              res.statusCode = 200;
              res.setHeader("Content-Type", contentType);
              res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
              return res.end(buffer);
            } catch {
              res.statusCode = 404;
              return res.end();
            }
          }

          if (req.method === "GET" && url === "/api/sql/export") {
            const sqlPath = getSqlDumpFilePath();
            const content = fs.readFileSync(sqlPath, "utf8");
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/sql; charset=utf-8");
            res.setHeader("Content-Disposition", 'attachment; filename="pack_dynasty.sql"');
            return res.end(content);
          }

          return sendJson(res, 404, { ok: false, error: "Endpoint không tồn tại." });
        } catch (err) {
          return sendJson(res, 400, { ok: false, error: err.message || "Lỗi máy chủ SQL." });
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), sqlApiPlugin()]
});
