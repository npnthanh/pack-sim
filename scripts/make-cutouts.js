// Biến ảnh cầu thủ thành ảnh "kiểu thẻ game": nền trong suốt, cỡ đầu và vị trí đồng đều giữa mọi cầu thủ.
// Bước 1 (chậm, chỉ làm một lần): tạo ảnh tách nền thô và cất vào SQL (variant 'cutout').
//   - Ưu tiên ảnh render sẵn trên TheSportsDB (chỉ nhận khi tên + quốc tịch khớp).
//   - Không có thì tự tách nền trên máy bằng mô hình ISNet (tải ~170 MB lần đầu, lưu ở database/models).
// Bước 2 (nhanh): đặt ảnh thô vào khung thẻ. Ảnh không giống chân dung thì giữ ảnh gốc.
// Lệnh: npm run db:cutouts            làm phần còn thiếu
//       npm run db:cutouts -- --reframe   chỉ làm lại bước 2 cho tất cả (sau khi chỉnh thông số khung)
//       npm run db:cutouts -- --player "Tên"   làm lại một cầu thủ
import crypto from "node:crypto";
import path from "node:path";
import sharp from "sharp";
import { ROOT } from "../server/config.js";
import { pool, query, transaction } from "../server/db/pool.js";
import { findCutout } from "./lib/sportsdb.js";

const args = process.argv.slice(2);
const reframe = args.includes("--reframe");
const only = args.includes("--player") ? args[args.indexOf("--player") + 1] : null;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Khung ảnh trên thẻ ~250×196 px; làm gấp đôi cho màn hình nét.
const CARD = { width: 500, height: 392 };
const HEAD_WIDTH = 0.31; // bề ngang đầu so với bề ngang khung
const HEAD_TOP = 0.07; // khoảng trống phía trên đỉnh đầu
const THUMB = 128;

async function get(url) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    await sleep(url.includes("thesportsdb.com/api") ? 3200 : 300);
    const res = await fetch(url, { headers: { "User-Agent": "PackSimImageImporter/1.0" }, signal: AbortSignal.timeout(30000) });
    if (res.status !== 429 && res.status < 500) return res;
    await sleep((Number(res.headers.get("retry-after")) || 15) * 1000 + 500);
  }
  throw new Error(`máy chủ từ chối nhiều lần: ${url}`);
}

let segmenter;
async function removeBackground(input) {
  if (!segmenter) {
    const { AutoModel, AutoProcessor, RawImage, env } = await import("@huggingface/transformers");
    env.cacheDir = path.join(ROOT, "database", "models");
    const id = "onnx-community/ISNet-ONNX";
    const [model, processor] = await Promise.all([AutoModel.from_pretrained(id, { dtype: "fp32" }), AutoProcessor.from_pretrained(id)]);
    segmenter = { model, processor, RawImage };
  }
  const { model, processor, RawImage } = segmenter;
  const { data: rgb, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const image = new RawImage(new Uint8ClampedArray(rgb), info.width, info.height, 3);
  const { pixel_values } = await processor(image);
  const { output } = await model({ input: pixel_values });
  const mask = await RawImage.fromTensor(output[0].mul(255).to("uint8")).resize(info.width, info.height);
  const px = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < info.width * info.height; i += 1) {
    px[i * 4] = rgb[i * 3];
    px[i * 4 + 1] = rgb[i * 3 + 1];
    px[i * 4 + 2] = rgb[i * 3 + 2];
    px[i * 4 + 3] = mask.data[i];
  }
  return sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

// Đo người trong ảnh: khung bao, độ phủ, và cái đầu (từ đỉnh xuống tới cổ, chỗ hẹp nhất trước khi vai mở ra).
async function measure(png) {
  const { data, info } = await sharp(png).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const rows = [];
  let filled = 0;
  for (let y = 0; y < height; y += 1) {
    let left = -1, right = -1, count = 0, sum = 0;
    for (let x = 0; x < width; x += 1) {
      if (data[y * width + x] > 128) {
        if (left < 0) left = x;
        right = x;
        count += 1;
        sum += x;
      }
    }
    filled += count;
    rows.push(count ? { left, right, width: right - left + 1, center: sum / count } : null);
  }
  const top = rows.findIndex(Boolean);
  if (top < 0) return null;
  let bottom = height - 1;
  while (!rows[bottom]) bottom -= 1;
  const used = rows.filter(Boolean);
  const left = Math.min(...used.map((r) => r.left));
  const right = Math.max(...used.map((r) => r.right));

  // Đầu: bề ngang lớn nhất trước khi tới cổ. Cổ = hàng hẹp lại rồi sau đó phình ra > 1,5 lần (vai).
  const scan = Math.min(bottom, top + Math.round((bottom - top) * 0.6));
  let headWidth = 0, neck = -1, narrowest = Infinity, headCenter = 0, centerRows = 0;
  for (let y = top; y <= scan; y += 1) {
    const w = rows[y]?.width || 0;
    // Cổ phải nằm đủ thấp: chỏm tóc hẹp ở đỉnh đầu không được tính là cổ.
    const belowCrown = y - top > Math.max(8, headWidth * 0.75);
    if (belowCrown && w > narrowest * 1.5 && narrowest < headWidth) {
      neck = y;
      break;
    }
    if (w > headWidth && narrowest === Infinity) headWidth = w;
    if (belowCrown && w < headWidth * 0.97) narrowest = Math.min(narrowest, w);
    if (w > headWidth && narrowest !== Infinity && w <= narrowest * 1.5) headWidth = Math.max(headWidth, w);
  }
  if (neck < 0) {
    // Không thấy cổ (đầu bị tóc/tay che...): ước lượng bằng 30% hàng trên cùng.
    headWidth = Math.max(...rows.slice(top, top + Math.max(2, Math.round((bottom - top) * 0.3))).map((r) => r?.width || 0));
    neck = top + Math.round(headWidth * 1.25);
  }
  for (let y = top; y < neck; y += 1) {
    if (rows[y]) {
      headCenter += rows[y].center;
      centerRows += 1;
    }
  }
  return {
    width, height, top, bottom, left, right, neck, headWidth,
    headHeight: neck - top, headX: headCenter / Math.max(1, centerRows),
    boxWidth: right - left + 1, boxHeight: bottom - top + 1, coverage: filled / (width * height)
  };
}

// Ảnh tách nền phải trông như một người: có đầu rõ ràng, không quá ngang, không rỗng.
function looksLikePortrait(m) {
  if (!m) return "không còn gì sau khi tách nền";
  if (m.coverage < 0.06) return "phần còn lại quá nhỏ";
  if (m.coverage > 0.95) return "nền không được tách";
  if (m.boxWidth > m.boxHeight * 1.2) return "không giống chân dung";
  if (m.headWidth > m.boxWidth * 0.95 && m.boxHeight > m.headHeight * 2) return "không tìm thấy đầu";
  if (m.headHeight < m.headWidth * 0.5 || m.headHeight > m.headWidth * 3) return "hình đầu bất thường";
  return null;
}

// Đặt vào khung: đầu cùng cỡ và cùng vị trí ở mọi thẻ. Phần dưới mờ dần để ảnh cụt cũng không bị cắt cứng.
async function frame(png, m) {
  const scale = (CARD.width * HEAD_WIDTH) / m.headWidth;
  const scaled = await sharp(png).resize({ width: Math.max(1, Math.round(m.width * scale)) }).png().toBuffer({ resolveWithObject: true });
  const offsetX = Math.round(CARD.width / 2 - m.headX * scale);
  const offsetY = Math.round(CARD.height * HEAD_TOP - m.top * scale);
  const srcLeft = Math.max(0, -offsetX);
  const srcTop = Math.max(0, -offsetY);
  const w = Math.min(scaled.info.width - srcLeft, CARD.width - Math.max(0, offsetX));
  const h = Math.min(scaled.info.height - srcTop, CARD.height - Math.max(0, offsetY));
  if (w <= 0 || h <= 0) throw new Error("ảnh nằm ngoài khung");
  const piece = await sharp(scaled.data).extract({ left: srcLeft, top: srcTop, width: w, height: h }).png().toBuffer();
  const placed = await sharp({ create: { ...CARD, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: piece, left: Math.max(0, offsetX), top: Math.max(0, offsetY) }])
    .png().toBuffer();

  // Mờ dần 22% phía dưới, hoặc ngay dưới chỗ ảnh kết thúc nếu ảnh ngắn hơn khung.
  const figureBottom = Math.min(CARD.height, Math.max(0, offsetY) + h);
  const fadeEnd = figureBottom;
  const fadeStart = Math.max(Math.round(CARD.height * HEAD_TOP + m.headHeight * scale * 1.4), fadeEnd - Math.round(CARD.height * 0.22));
  const fade = Buffer.from(
    `<svg width="${CARD.width}" height="${CARD.height}"><defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1">
      <stop offset="${fadeStart / CARD.height}" stop-color="#fff"/><stop offset="${fadeEnd / CARD.height}" stop-color="#fff" stop-opacity="0"/>
    </linearGradient></defs><rect width="100%" height="100%" fill="url(#f)"/></svg>`
  );
  const card = await sharp(placed).composite([{ input: fade, blend: "dest-in" }]).png().toBuffer();

  // Ảnh nhỏ: vuông quanh khuôn mặt.
  const size = Math.round(m.headWidth * scale * 2.1);
  const thumbLeft = Math.min(Math.max(0, Math.round(CARD.width / 2 - size / 2)), CARD.width - size);
  const thumbTop = Math.max(0, Math.round(CARD.height * HEAD_TOP - size * 0.1));
  const thumb = await sharp(card)
    .extract({ left: thumbLeft, top: thumbTop, width: size, height: Math.min(size, CARD.height - thumbTop) })
    .resize(THUMB, THUMB, { fit: "contain", position: "top", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png().toBuffer();
  return { card, thumb };
}

async function store(conn, playerId, variant, buffer, isCutout, placeholder, quality) {
  const out = await sharp(buffer).webp({ quality, alphaQuality: 92, effort: 6 }).toBuffer({ resolveWithObject: true });
  const hash = crypto.createHash("sha256").update(out.data).digest("hex").slice(0, 16);
  await conn.query(
    "REPLACE INTO player_images (player_id, variant, hash, width, height, is_cutout, placeholder, data) VALUES (?,?,?,?,?,?,?,?)",
    [playerId, variant, hash, out.info.width, out.info.height, isCutout ? 1 : 0, placeholder, out.data]
  );
}

async function show(player, images, isCutout) {
  const tiny = await sharp(images.card).resize({ width: 20 }).webp({ quality: 40, alphaQuality: 50 }).toBuffer();
  const placeholder = `data:image/webp;base64,${tiny.toString("base64")}`;
  await transaction(async (conn) => {
    await store(conn, player.id, "card", images.card, isCutout, placeholder, 82);
    await store(conn, player.id, "thumb", images.thumb, isCutout, placeholder, 78);
  });
}

const showPhoto = async (player) =>
  show(player, {
    card: await sharp(player.photo).png().toBuffer(),
    thumb: await sharp(player.photo).resize(112, 112, { fit: "cover", position: "top" }).png().toBuffer()
  }, false);

// Lần đầu: cất ảnh gốc hiện tại vào 'photo' trước khi thay.
await query(
  `INSERT IGNORE INTO player_images (player_id, variant, hash, width, height, is_cutout, placeholder, data)
   SELECT player_id, 'photo', hash, width, height, is_cutout, placeholder, data FROM player_images WHERE variant = 'card'`
);

const players = await query(
  `SELECT p.*, n.name nation, ph.data photo, cu.data cutout, c.is_cutout shown_cutout, c.hash shown_hash, ph.hash photo_hash
   FROM players p JOIN nations n ON n.id = p.nation_id
   LEFT JOIN player_images ph ON ph.player_id = p.id AND ph.variant = 'photo'
   LEFT JOIN player_images cu ON cu.player_id = p.id AND cu.variant = 'cutout'
   LEFT JOIN player_images c ON c.player_id = p.id AND c.variant = 'card'
   ${only ? "WHERE p.name = ?" : ""} ORDER BY p.id`,
  only ? [only] : []
);

const stats = { sportsdb: 0, local: 0, framed: 0, photo: 0, unchanged: 0 };
const notes = [];
for (const [index, player] of players.entries()) {
  try {
    // Đã xử lý xong và không yêu cầu làm lại.
    const settled = player.shown_cutout || (player.cutout && player.shown_hash === player.photo_hash);
    if (!reframe && !only && settled) {
      stats.unchanged += 1;
      continue;
    }
    if (player.image_style === "photo" && player.photo) {
      await showPhoto(player);
      stats.photo += 1;
      continue;
    }
    if (!player.cutout || only) {
      if (player.cutout_source_url === null) {
        const found = await findCutout(player, get);
        player.cutout_source_url = found?.url || "";
        await query("UPDATE players SET cutout_source_url = ? WHERE id = ?", [player.cutout_source_url, player.id]);
      }
      // Chưa có ảnh gốc thì chỉ dùng được ảnh render trên TheSportsDB.
      if (!player.cutout_source_url && !player.photo) {
        notes.push(`${player.name}: chưa có ảnh nào`);
        continue;
      }
      const raw = player.cutout_source_url
        ? await sharp(Buffer.from(await (await get(player.cutout_source_url)).arrayBuffer())).ensureAlpha().png().toBuffer()
        : await removeBackground(player.photo);
      stats[player.cutout_source_url ? "sportsdb" : "local"] += 1;
      // Ảnh thô có thể rất lớn: giới hạn 900px, đủ cho khung thẻ.
      player.cutout = await sharp(raw).resize({ width: 900, height: 1200, fit: "inside", withoutEnlargement: true }).png().toBuffer();
      await transaction((conn) => store(conn, player.id, "cutout", player.cutout, true, null, 92));
    }
    const m = await measure(player.cutout);
    const problem = player.image_style === "cutout" ? null : looksLikePortrait(m);
    if (problem && player.photo) {
      notes.push(`${player.name}: ${problem}`);
      await showPhoto(player);
      stats.photo += 1;
    } else {
      await show(player, await frame(player.cutout, m), true);
      stats.framed += 1;
    }
  } catch (err) {
    notes.push(`${player.name}: lỗi ${err.message}`);
  }
  if ((index + 1) % 25 === 0) console.log(`  ${index + 1}/${players.length}`);
}
console.log(
  `Tải ảnh render: ${stats.sportsdb}, tự tách nền: ${stats.local}, đặt vào khung: ${stats.framed}, ` +
  `giữ ảnh gốc: ${stats.photo}, không cần làm lại: ${stats.unchanged}`
);
if (notes.length) console.log(`Giữ ảnh gốc / lỗi:\n  ${notes.join("\n  ")}`);
await pool.end();
