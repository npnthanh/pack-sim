// Chạy trên database riêng (pack_sim_test), tự tạo và tự xóa; không đụng dữ liệu thật.
process.env.DB_NAME = "pack_sim_test";

import assert from "node:assert/strict";
import http from "node:http";
import { after, before, test } from "node:test";

const { config } = await import("../server/config.js");
assert.equal(config.db.database, "pack_sim_test");
const { migrate } = await import("../server/db/migrate.js");
const { pool, query } = await import("../server/db/pool.js");
const { createApp } = await import("../server/app.js");
const { getAiBuyChance } = await import("../shared/rules.js");
const { loadCatalog } = await import("../server/game/catalog.js");
const { buildSlotWeights, craftFactor, createPackCards } = await import("../server/game/engine.js");

const { simulatePack } = await import("../server/game/simulate.js");

let server;
let base;
let clock = Date.UTC(2026, 11, 2, 5);
let seq = 0;

before(async () => {
  await migrate(() => {});
  server = http.createServer(await createApp({ now: () => clock, authLimit: 1000 }));
  // Test kinh tế chạy mô phỏng vài giây: giữ kết nối lâu hơn để request kế tiếp không dùng lại socket đã đóng.
  server.keepAliveTimeout = 60000;
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.close();
  server.closeAllConnections();
  await query("DROP DATABASE pack_sim_test");
  await pool.end();
});

function client() {
  let cookie = "";
  return async (path, body, headers = {}) => {
    const res = await fetch(base + path, {
      method: body ? "POST" : "GET",
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), cookie, ...headers },
      body: body ? JSON.stringify(body) : undefined
    });
    const set = res.headers.getSetCookie()[0];
    if (set) cookie = set.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => null), setCookie: set };
  };
}

async function player() {
  const call = client();
  seq += 1;
  const { data } = await call("/api/auth/register", { username: `user${seq}`, password: "matkhau123", clubName: "CLB Thử" });
  return { call, id: data.user.id, game: data.game };
}

test("đăng ký, cookie an toàn, đăng nhập và đăng xuất", async () => {
  const call = client();
  const reg = await call("/api/auth/register", { username: "HlvAn", password: "matkhau123", clubName: "CLB Ân" });
  assert.equal(reg.status, 200);
  assert.match(reg.setCookie, /HttpOnly/);
  assert.match(reg.setCookie, /SameSite=Lax/);
  assert.equal(reg.data.game.money, 10000000);
  assert.equal(reg.data.game.aiMarket.length, 10);
  assert.equal((await call("/api/auth/register", { username: "hlvan", password: "matkhau123" })).status, 409);
  assert.equal((await call("/api/auth/login", { username: "hlvan", password: "sai-mat-khau" })).status, 401);
  assert.equal((await call("/api/auth/login", { username: { x: 1 }, password: [] })).status, 401);
  assert.equal((await call("/api/auth/login", { username: "hlvan", password: "matkhau123" })).status, 200);
  assert.equal((await call("/api/me")).data.user.clubName, "CLB Ân");
  await call("/api/auth/logout", {});
  assert.equal((await call("/api/me")).data.user, null);
  assert.equal((await call("/api/game/packs/open", { packId: "rookie" })).status, 401);
});

test("chặn request khác nguồn và không phải JSON", async () => {
  const { call } = await player();
  assert.equal((await call("/api/game/reset", {}, { origin: "https://evil.example" })).status, 403);
  assert.equal((await call("/api/game/reset", {}, { "Content-Type": "text/plain" })).status, 403);
});

test("mở pack, bóc thẻ, dữ liệu còn nguyên khi tải lại", async () => {
  const { call } = await player();
  const open = await call("/api/game/packs/open", { packId: "rookie" });
  assert.equal(open.data.state.money, 9500000);
  assert.equal(open.data.opening.cards.length, 10);
  assert.equal((await call("/api/game/packs/open", { packId: "rookie" })).status, 409);
  const one = await call("/api/game/packs/reveal", { from: 0 });
  assert.equal(one.data.added[0].uid, open.data.opening.cards[0].uid);
  assert.equal((await call("/api/game/packs/reveal", { from: 0 })).status, 409);
  assert.equal((await call("/api/game/packs/reveal", { from: 1, all: true })).data.added.length, 9);
  const { game } = (await call("/api/me")).data;
  assert.equal(game.collection.length, 10);
  assert.equal(game.collection[0].uid, open.data.opening.cards[9].uid);
  assert.equal(game.opening.revealedCount, 10);
  assert.ok(game.album.length > 0);
});

test("request đồng thời không tiêu, bán hay bóc hai lần", async () => {
  const { call, id } = await player();
  const opens = await Promise.all(Array.from({ length: 6 }, () => call("/api/game/packs/open", { packId: "rookie" })));
  assert.equal(opens.filter((r) => r.status === 200).length, 1);
  const reveals = await Promise.all(Array.from({ length: 6 }, () => call("/api/game/packs/reveal", { from: 0, all: true })));
  assert.equal(reveals.filter((r) => r.status === 200).length, 1);
  const { uid } = reveals.find((r) => r.status === 200).data.added[0];
  const sells = await Promise.all(Array.from({ length: 6 }, () => call("/api/game/cards/sell", { uid })));
  assert.equal(sells.filter((r) => r.status === 200).length, 1);
  const [{ total }] = await query("SELECT SUM(amount) + 0e0 total FROM transactions WHERE user_id = ?", [id]);
  assert.equal(total, (await call("/api/me")).data.game.money, "sổ cái phải khớp số dư");
});

test("không thể thao tác thẻ của người khác", async () => {
  const a = await player();
  const b = await player();
  await a.call("/api/game/packs/open", { packId: "rookie" });
  const { uid } = (await a.call("/api/game/packs/reveal", { from: 0, all: true })).data.added[0];
  assert.equal((await b.call("/api/game/cards/sell", { uid })).status, 404);
  assert.equal((await b.call("/api/game/cards/price", { uid, price: 1 })).status, 404);
  assert.equal((await b.call("/api/game/market/buy", { uid: a.game.aiMarket[0].uid })).status, 404);
});

test("giá bán bị kẹp trong giới hạn, không đủ tiền thì không mua được", async () => {
  const { call, id } = await player();
  await call("/api/game/packs/open", { packId: "rookie" });
  const card = (await call("/api/game/packs/reveal", { from: 0, all: true })).data.added[0];
  const high = await call("/api/game/cards/price", { uid: card.uid, price: 1e15 });
  assert.ok(high.data.updated[0].askPrice <= card.value * 1.05 + 5000);
  assert.equal((await call("/api/game/cards/price", { uid: card.uid, price: "abc" })).status, 400);
  await query("UPDATE user_states SET money = 0 WHERE user_id = ?", [id]);
  const offer = (await call("/api/me")).data.game.aiMarket[0];
  assert.equal((await call("/api/game/market/buy", { uid: offer.uid })).status, 409);
  assert.equal((await call("/api/me")).data.game.money, 0);
  await query("UPDATE user_states SET money = ? WHERE user_id = ?", [offer.askPrice, id]);
  const buy = await call("/api/game/market/buy", { uid: offer.uid });
  assert.equal(buy.data.state.money, 0);
  assert.equal(buy.data.aiMarket.length, 10);
});

test("vòng chợ tự động theo đồng hồ server, AI mua thẻ đang rao", async () => {
  const { call, id } = await player();
  await call("/api/game/packs/open", { packId: "rookie" });
  const cards = (await call("/api/game/packs/reveal", { from: 0, all: true })).data.added;
  for (const c of cards) await call("/api/game/cards/price", { uid: c.uid, price: c.value * 0.5 });
  assert.equal((await call("/api/game/market/tick", { auto: true })).data.state.marketDay, 1);
  let sold = 0;
  for (let i = 0; i < 30; i += 1) {
    clock += 14000;
    sold += (await call("/api/game/market/tick", { auto: true })).data.removed.length;
  }
  assert.ok(sold > 0);
  clock += 5000;
  assert.equal((await call("/api/game/market/tick", {})).status, 200);
  assert.equal((await call("/api/game/market/refresh", {})).status, 429);
  const [{ total }] = await query("SELECT SUM(amount) + 0e0 total FROM transactions WHERE user_id = ?", [id]);
  assert.equal(total, (await call("/api/me")).data.game.money);
});

test("rèn thẻ và nhận thưởng nhiệm vụ một lần duy nhất", async () => {
  const { call, id } = await player();
  await call("/api/game/packs/open", { packId: "rookie" });
  await call("/api/game/packs/reveal", { from: 0, all: true });
  await query("UPDATE user_cards SET rarity = 'Common' WHERE user_id = ?", [id]);
  const craft = await call("/api/game/forge/craft", { recipeId: "common-rare" });
  assert.equal(craft.data.removed.length, 4);
  assert.equal(craft.data.crafted.rarity, "Rare");
  assert.equal((await call("/api/game/missions/claim", { missionId: "open-3" })).status, 409);
  await query("UPDATE user_states SET opened_count = 3 WHERE user_id = ?", [id]);
  const claims = await Promise.all([1, 2, 3].map(() => call("/api/game/missions/claim", { missionId: "open-3" })));
  assert.equal(claims.filter((r) => r.status === 200).length, 1);
});

test("điểm danh: mỗi ngày một lần, có chuỗi, đứt chuỗi thì về đầu, reset không lấy lại được", async () => {
  const { call } = await player();
  const day1 = await call("/api/game/daily/claim", {});
  assert.equal(day1.data.state.money, 11000000);
  assert.equal((await call("/api/game/daily/claim", {})).status, 409);
  await call("/api/game/reset", {});
  assert.equal((await call("/api/game/daily/claim", {})).status, 409);
  clock += 86400000;
  assert.equal((await call("/api/game/daily/claim", {})).data.state.money, 11500000);
  clock += 3 * 86400000;
  assert.equal((await call("/api/me")).data.game.daily.streak, 0);
});

test("làm mới tài khoản xóa sạch tiến độ", async () => {
  const { call } = await player();
  await call("/api/game/packs/open", { packId: "rookie" });
  await call("/api/game/packs/reveal", { from: 0, all: true });
  const res = await call("/api/game/reset", {});
  assert.equal(res.data.state.money, 10000000);
  const { game } = (await call("/api/me")).data;
  assert.deepEqual([game.collection.length, game.opening, game.album.length, game.aiMarket.length], [0, null, 0, 10]);
});

test("luật quay thẻ: đúng bậc và có bảo hiểm khi đầy may mắn", async () => {
  const catalog = await loadCatalog();
  const rookie = catalog.packById.get("rookie");
  for (let i = 0; i < 300; i += 1) {
    const cards = createPackCards(catalog, rookie, 5);
    assert.ok(catalog.rarityById.get(cards[9].rarity).tier >= 2);
    for (const card of cards) {
      const p = catalog.playerById.get(card.playerId);
      if (card.rarity === "Common") assert.ok(!p.isIcon && p.baseOverall <= 84);
      if (card.rarity === "Mythic") assert.ok(p.isIcon || p.baseOverall >= 89);
      assert.ok(card.rating >= rookie.minOverall && card.rating <= 99 && card.value > 0);
    }
  }
  assert.equal(buildSlotWeights(catalog, rookie, 9, 5).Common, 0);
});

test("bảng xếp hạng không lộ tên đăng nhập", async () => {
  const { call } = await player();
  const { rows } = (await call("/api/leaderboard")).data;
  assert.ok(rows.length > 0);
  assert.ok(!("username" in rows[0]));
});

test("kinh tế: mở pack lỗ là chính, không có chiến thuật vận may nào có lãi chắc chắn", async () => {
  const catalog = await loadCatalog();
  const { marketFee, askMaxRatio } = catalog.settings;
  for (const pack of catalog.packs) {
    const s = simulatePack(catalog, pack, 4000);
    assert.ok(s.mean > 0.65 && s.mean < 0.92, `${pack.id}: thu hồi ${s.mean}`);
    assert.ok(s.median < 0.75, `${pack.id}: trung vị ${s.median}`);
    assert.ok(s.winRate > 0.05 && s.winRate < 0.32, `${pack.id}: tỷ lệ lãi ${s.winRate}`);
    assert.ok(s.mean * askMaxRatio * (1 - marketFee) < 0.9, `${pack.id}: bán chợ phải lỗ`);
  }
  // Tích may mắn bằng 5 gói rẻ nhất rồi mở nóng gói đắt.
  for (const pack of catalog.packs.slice(1)) {
    const hot = simulatePack(catalog, pack, 4000, 5).mean * askMaxRatio * (1 - marketFee);
    const buildUp = catalog.packs[0].price * 5 * 0.25;
    assert.ok(pack.price * (hot - 1) < buildUp + pack.price * 0.06, `${pack.id}: pack nóng ${hot}`);
  }
  const factor = Array.from({ length: 40000 }, craftFactor).reduce((a, b) => a + b) / 40000;
  assert.ok(factor * askMaxRatio * (1 - marketFee) < 0.9);
  const common = { value: 100000, rarity: "Common" };
  assert.equal(getAiBuyChance({ ...common, askPrice: 110000 }, catalog.rarityById.get("Common")), 0);
});

test("phí sàn: tiền nhận được bằng 90% giá rao", async () => {
  const { call, id } = await player();
  await call("/api/game/packs/open", { packId: "rookie" });
  await call("/api/game/packs/reveal", { from: 0, all: true });
  await query("UPDATE user_cards SET listed = 1, value = 100000, ask_price = 100000 WHERE user_id = ?", [id]);
  let sold = 0;
  let delta;
  for (let i = 0; i < 30 && !sold; i += 1) {
    clock += 14000;
    delta = (await call("/api/game/market/tick", { auto: true })).data;
    sold = delta.removed.length;
  }
  assert.equal(delta.state.money, 9500000 + sold * 90000);
});

test("tài trợ khẩn cấp chỉ dành cho người hết sạch tiền và thẻ, có thời gian chờ", async () => {
  const { call, id } = await player();
  assert.equal((await call("/api/game/relief/claim", {})).status, 409);
  await call("/api/game/packs/open", { packId: "rookie" });
  await query("UPDATE user_states SET money = 0 WHERE user_id = ?", [id]);
  assert.equal((await call("/api/game/relief/claim", {})).status, 409, "pack chưa bóc hết");
  await call("/api/game/packs/reveal", { from: 0, all: true });
  await query("UPDATE user_cards SET value = 5000000 WHERE user_id = ?", [id]);
  assert.equal((await call("/api/game/relief/claim", {})).status, 409, "còn thẻ đáng giá");
  await query("DELETE FROM user_cards WHERE user_id = ?", [id]);
  assert.equal((await call("/api/game/relief/claim", {})).data.state.money, 1000000);
  await query("UPDATE user_states SET money = 0 WHERE user_id = ?", [id]);
  assert.equal((await call("/api/game/relief/claim", {})).status, 429);
  clock += 600000;
  assert.equal((await call("/api/game/relief/claim", {})).status, 200);
});

test("CSP chặn mọi kết nối ra ngoài", async () => {
  const csp = (await fetch(`${base}/api/catalog`)).headers.get("content-security-policy");
  assert.match(csp, /connect-src 'self'(;|$)/);
  assert.match(csp, /script-src 'self'(;|$)/);
});

test("đặt lại mật khẩu: mật khẩu cũ và phiên cũ hết hiệu lực, dữ liệu giữ nguyên", async () => {
  const { setPassword } = await import("../server/auth.js");
  const call = client();
  await call("/api/auth/register", { username: "quenmk", password: "matkhau123" });
  await call("/api/game/packs/open", { packId: "rookie" });
  await assert.rejects(setPassword("quenmk", "ngan"));
  await assert.rejects(setPassword("khongco", "matkhaumoi1"));
  await setPassword("quenmk", "matkhaumoi1");
  assert.equal((await call("/api/me")).data.user, null);
  assert.equal((await call("/api/auth/login", { username: "quenmk", password: "matkhau123" })).status, 401);
  const { data } = await call("/api/auth/login", { username: "quenmk", password: "matkhaumoi1" });
  assert.equal(data.game.money, 9500000);
});

test("giới hạn số lần thử đăng nhập mặc định", async () => {
  const limited = http.createServer(await createApp());
  await new Promise((resolve) => limited.listen(0, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${limited.address().port}/api/auth/login`;
  const statuses = [];
  for (let i = 0; i < 21; i += 1) {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: "khongco", password: "sai" }) });
    statuses.push(res.status);
  }
  limited.close();
  limited.closeAllConnections();
  assert.deepEqual([statuses[19], statuses[20]], [401, 429]);
});
