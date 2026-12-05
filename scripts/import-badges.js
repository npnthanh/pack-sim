// Tải cờ quốc gia (Wikimedia Commons) và logo CLB (TheSportsDB) vào SQL.
// CLB không tìm được logo (hoặc nhóm huyền thoại) thì tự vẽ huy hiệu. Chạy lại an toàn; --force để làm lại hết.
import crypto from "node:crypto";
import sharp from "sharp";
import { pool, query } from "../server/db/pool.js";
import { normalizeName } from "./lib/sportsdb.js";

const force = process.argv.includes("--force");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function get(url) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    await sleep(url.includes("thesportsdb.com/api") ? 3200 : 400);
    const res = await fetch(url, { headers: { "User-Agent": "PackSimImageImporter/1.0" }, signal: AbortSignal.timeout(30000) });
    if (res.status !== 429 && res.status < 500) return res;
    await sleep((Number(res.headers.get("retry-after")) || 15) * 1000 + 500);
  }
  throw new Error(`máy chủ từ chối nhiều lần: ${url}`);
}

async function save(kind, ownerId, png, generated) {
  const data = await sharp(png).webp({ quality: 90, alphaQuality: 95, effort: 6 }).toBuffer();
  const hash = crypto.createHash("sha256").update(data).digest("hex").slice(0, 16);
  await query("REPLACE INTO badge_images (kind, owner_id, hash, is_generated, data) VALUES (?,?,?,?,?)", [kind, ownerId, hash, generated ? 1 : 0, data]);
}

const escapeXml = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// Huy hiệu tự vẽ: khiên vàng cho huyền thoại, khiên chữ viết tắt cho CLB không có logo.
function drawCrest(name, legend) {
  const initials = legend ? "★" : name.replace(/\bFC\b/g, "").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 3).toUpperCase();
  const [a, b] = legend ? ["#fff1b8", "#c8901f"] : ["#4fc3ff", "#123a6b"];
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="460" viewBox="0 0 400 460">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
    <path d="M200 12 L380 70 V230 C380 340 300 410 200 448 C100 410 20 340 20 230 V70 Z" fill="url(#g)" stroke="#0b1424" stroke-width="16"/>
    <path d="M200 46 L350 94 V230 C350 320 285 380 200 414 C115 380 50 320 50 230 V94 Z" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="6"/>
    <text x="200" y="${legend ? 300 : 280}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900"
      font-size="${legend ? 190 : initials.length > 2 ? 110 : 140}" fill="${legend ? "#3a2400" : "#ffffff"}">${escapeXml(initials)}</text>
  </svg>`);
}

const have = new Set((await query("SELECT CONCAT(kind, owner_id) k FROM badge_images")).map((r) => r.k));
const notes = [];

// Cờ: ảnh từ Commons, kích thước 320px chiều ngang.
for (const n of await query("SELECT * FROM nations ORDER BY id")) {
  if (!force && have.has(`flag${n.id}`)) continue;
  try {
    const params = new URLSearchParams({ action: "query", prop: "imageinfo", iiprop: "url", iiurlwidth: "320", format: "json", titles: `File:${n.flag_file}` });
    const page = Object.values((await (await get(`https://commons.wikimedia.org/w/api.php?${params}`)).json()).query.pages)[0];
    const url = page.imageinfo?.[0]?.thumburl;
    if (!url) throw new Error(`không có file ${n.flag_file}`);
    await save("flag", n.id, Buffer.from(await (await get(url)).arrayBuffer()), false);
  } catch (err) {
    notes.push(`Cờ ${n.name}: ${err.message}`);
  }
}

// Logo CLB: chỉ nhận đội bóng đá có tên khớp hoàn toàn.
for (const c of await query("SELECT * FROM clubs ORDER BY id")) {
  if (!force && have.has(`crest${c.id}`)) continue;
  try {
    let badge = null;
    if (c.logo_search) {
      // "tên tìm|tên đội" hoặc "id:mã đội|tên đội". Tên đội trả về luôn phải khớp, nên mã sai cũng không gán nhầm logo.
      const [search, expected = search] = c.logo_search.split("|");
      const res = await get(search.startsWith("id:")
        ? `https://www.thesportsdb.com/api/v1/json/123/lookupteam.php?id=${encodeURIComponent(search.slice(3))}`
        : `https://www.thesportsdb.com/api/v1/json/123/searchteams.php?t=${encodeURIComponent(search.replace(/ /g, "_"))}`);
      const teams = ((await res.json()).teams || []).filter((t) => t.strSport === "Soccer" && t.strBadge);
      const wanted = normalizeName(expected);
      const match = teams.find((t) => [t.strTeam, t.strTeamShort, ...(t.strTeamAlternate || "").split(",")].some((n) => normalizeName(n) === wanted));
      if (match) badge = Buffer.from(await (await get(`${match.strBadge}/medium`)).arrayBuffer());
      else notes.push(`Logo ${c.name}: không tìm thấy, tự vẽ huy hiệu`);
    }
    const png = badge
      ? await sharp(badge).trim().resize(320, 320, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()
      : await sharp(drawCrest(c.name, c.name === "Icon")).resize(320, 368).png().toBuffer();
    await save("crest", c.id, png, !badge);
  } catch (err) {
    notes.push(`Logo ${c.name}: ${err.message}`);
  }
}

const [s] = await query("SELECT SUM(kind='flag') flags, SUM(kind='crest') crests, SUM(is_generated) drawn FROM badge_images");
console.log(`Trong SQL: ${s.flags} cờ, ${s.crests} logo CLB (${s.drawn} huy hiệu tự vẽ).`);
if (notes.length) console.log(`Ghi chú:\n  ${notes.join("\n  ")}`);
await pool.end();
