// Tải ảnh cầu thủ, tối ưu thành WebP và lưu vào SQL. Chạy lại an toàn: chỉ xử lý cầu thủ còn thiếu ảnh.
// Dùng --force để làm lại toàn bộ.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { ROOT } from "../server/config.js";
import { pool, query, transaction } from "../server/db/pool.js";

const LEGACY_CACHE = path.join(ROOT, "database", "img_cache");
const HEADERS = { "User-Agent": "PackSimImageImporter/1.0", Accept: "image/*,application/json" };
const DELAY_MS = 900;
const force = process.argv.includes("--force");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function get(url) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(30000) });
    if (res.status !== 429 && res.status < 500) return res;
    const wait = Number(res.headers.get("retry-after")) || 5 * 2 ** attempt;
    await sleep(Math.min(wait, 90) * 1000);
  }
  throw new Error(`máy chủ ảnh từ chối nhiều lần: ${url}`);
}

function readLegacyCache(player) {
  const base = path.join(LEGACY_CACHE, crypto.createHash("sha1").update(player.name).digest("hex"));
  try {
    const meta = JSON.parse(fs.readFileSync(`${base}.json`, "utf8"));
    return meta.finalUrl === player.photo_source_url ? fs.readFileSync(`${base}.img`) : null;
  } catch {
    return null;
  }
}

async function findOnWikipedia(title) {
  const params = new URLSearchParams({
    action: "query", redirects: "1", prop: "pageimages", piprop: "thumbnail", pithumbsize: "500", format: "json", titles: title
  });
  const res = await get(`https://en.wikipedia.org/w/api.php?${params}`);
  const data = await res.json();
  return Object.values(data.query?.pages || {})[0]?.thumbnail?.source || null;
}

async function download(player) {
  const cached = readLegacyCache(player);
  if (cached) return { buffer: cached, url: player.photo_source_url };

  let url = player.photo_source_url;
  if (url) {
    await sleep(DELAY_MS);
    const res = await get(url);
    if (res.ok) return { buffer: Buffer.from(await res.arrayBuffer()), url };
  }
  await sleep(DELAY_MS);
  url = await findOnWikipedia(player.wiki_title);
  if (!url) throw new Error("không tìm thấy ảnh");
  await sleep(DELAY_MS);
  const res = await get(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return { buffer: Buffer.from(await res.arrayBuffer()), url };
}

async function save(player, buffer, url) {
  const isCutout = url.includes("/cutout/");
  const source = sharp(buffer).rotate();
  // Khung ảnh trên thẻ rộng ~250px: 420px đủ nét cho màn hình mật độ cao mà vẫn nhẹ.
  const card = await source.clone().resize({ width: 420, height: 560, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 78, effort: 6 }).toBuffer({ resolveWithObject: true });
  const thumb = await source.clone().resize({ width: 112, height: 112, fit: "cover", position: "top" })
    .webp({ quality: 74, effort: 6 }).toBuffer({ resolveWithObject: true });
  const tiny = await source.clone().resize({ width: 16, height: 20, fit: "inside" }).webp({ quality: 40 }).toBuffer();
  const placeholder = `data:image/webp;base64,${tiny.toString("base64")}`;

  await transaction(async (conn) => {
    for (const [variant, out] of [["card", card], ["thumb", thumb]]) {
      const hash = crypto.createHash("sha256").update(out.data).digest("hex").slice(0, 16);
      await conn.query(
        "REPLACE INTO player_images (player_id, variant, hash, width, height, is_cutout, placeholder, data) VALUES (?,?,?,?,?,?,?,?)",
        [player.id, variant, hash, out.info.width, out.info.height, isCutout ? 1 : 0, placeholder, out.data]
      );
    }
    await conn.query("UPDATE players SET photo_source_url = ? WHERE id = ?", [url, player.id]);
  });
}

const players = await query(
  force
    ? "SELECT * FROM players ORDER BY id"
    : "SELECT * FROM players WHERE id NOT IN (SELECT player_id FROM player_images WHERE variant = 'card') ORDER BY id"
);
console.log(`Cần nạp ảnh cho ${players.length} cầu thủ...`);

const failed = [];
for (const [index, player] of players.entries()) {
  try {
    const { buffer, url } = await download(player);
    await save(player, buffer, url);
  } catch (err) {
    failed.push(`${player.name}: ${err.message}`);
  }
  if ((index + 1) % 20 === 0) console.log(`  ${index + 1}/${players.length}`);
}

if (failed.length) {
  console.log(`Chưa có ảnh (${failed.length}), chạy lại lệnh để thử tiếp:\n  ${failed.join("\n  ")}`);
}
const [stats] = await query("SELECT COUNT(*) files, ROUND(SUM(LENGTH(data))/1048576, 2) mb FROM player_images");
console.log(`Trong SQL: ${stats.files} ảnh, ${stats.mb} MB.`);
await pool.end();
