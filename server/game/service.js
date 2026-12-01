// Luật chơi. Mỗi hành động là một transaction, khóa dòng user_states nên các request
// đồng thời của cùng một người chơi luôn chạy lần lượt (không thể tiêu hay bán hai lần).
import { query, transaction } from "../db/pool.js";
import { HttpError } from "../http.js";
import {
  clamp, getAiBuyChance, getDailyReward, roundMarketMoney, suggestAskPrice
} from "../../shared/rules.js";
import { createCraftCard, createOffer, createPackCards, createUid, rand, random } from "./engine.js";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const formatMoney = (value) => money.format(value);
const dayInVietnam = (ms) => new Date(ms + 7 * 3600000).toISOString().slice(0, 10);

const toCard = (r) => ({
  uid: r.uid, playerId: r.player_id, rarity: r.rarity, rating: r.rating, serial: r.serial, value: r.value,
  askPrice: r.ask_price ?? 0, listed: Boolean(r.listed), ...(r.seller ? { seller: r.seller } : {})
});

export function createGameService(catalog, now = Date.now) {
  const { settings } = catalog;
  const playerName = (card) => catalog.playerById.get(card.playerId).name;
  const rarityOf = (card) => catalog.rarityById.get(card.rarity);
  const tier = (card) => rarityOf(card).tier;

  function publicState(row) {
    const today = dayInVietnam(now());
    const yesterday = dayInVietnam(now() - 86400000);
    const keepsStreak = row.last_daily_on === yesterday || row.last_daily_on === today;
    const streak = keepsStreak ? row.daily_streak : 0;
    const available = row.last_daily_on !== today;
    return {
      money: row.money, selectedPackId: row.selected_pack_id, message: row.message, soldCount: row.sold_count,
      openedCount: row.opened_count, craftedCount: row.crafted_count, luckMeter: row.luck_meter, marketDay: row.market_day,
      daily: { available, streak, reward: getDailyReward(available ? streak + 1 : Math.max(1, streak), settings) }
    };
  }

  async function loadOpening(conn, userId) {
    const [opening] = await query("SELECT * FROM pack_openings WHERE user_id = ?", [userId], conn);
    if (!opening) return null;
    const cards = await query("SELECT * FROM pack_opening_cards WHERE user_id = ? ORDER BY slot", [userId], conn);
    return {
      packId: opening.pack_id, packName: catalog.packById.get(opening.pack_id)?.name || opening.pack_id,
      packPrice: opening.pack_price, revealedCount: opening.revealed_count, cards: cards.map(toCard)
    };
  }

  const loadOffers = async (conn, userId) =>
    (await query("SELECT * FROM market_offers WHERE user_id = ? ORDER BY id", [userId], conn)).map(toCard);

  async function insertCards(ctx, cards, source) {
    if (!cards.length) return;
    await query(
      "INSERT INTO user_cards (uid, user_id, player_id, rarity, rating, serial, value, source) VALUES ?",
      [cards.map((c) => [c.uid, ctx.userId, c.playerId, c.rarity, c.rating, c.serial, c.value, source])], ctx.conn
    );
    await query("INSERT IGNORE INTO user_album (user_id, player_id) VALUES ?", [cards.map((c) => [ctx.userId, c.playerId])], ctx.conn);
    ctx.delta.added.push(...cards.map((c) => ({ uid: c.uid, playerId: c.playerId, rarity: c.rarity, rating: c.rating, serial: c.serial, value: c.value, askPrice: 0, listed: false })));
  }

  async function removeCards(ctx, uids) {
    if (!uids.length) return;
    await query("DELETE FROM user_cards WHERE user_id = ? AND uid IN (?)", [ctx.userId, uids], ctx.conn);
    ctx.delta.removed.push(...uids);
  }

  // Bỏ `drop` lời mời cũ nhất rồi bù cho đủ số lượng.
  async function cycleOffers(ctx, drop = 0) {
    if (drop) await query("DELETE FROM market_offers WHERE user_id = ? ORDER BY id LIMIT ?", [ctx.userId, drop], ctx.conn);
    const [{ n }] = await query("SELECT COUNT(*) n FROM market_offers WHERE user_id = ?", [ctx.userId], ctx.conn);
    const fresh = Array.from({ length: Math.max(0, settings.aiMarketSize - n) }, () => createOffer(catalog));
    if (fresh.length) {
      await query(
        "INSERT INTO market_offers (uid, user_id, seller, player_id, rarity, rating, serial, value, ask_price) VALUES ?",
        [fresh.map((o) => [o.uid, ctx.userId, o.seller, o.playerId, o.rarity, o.rating, o.serial, o.value, o.askPrice])], ctx.conn
      );
    }
    ctx.delta.aiMarket = await loadOffers(ctx.conn, ctx.userId);
  }

  function changeMoney(ctx, amount, kind, note) {
    if (ctx.state.money + amount < 0) throw new HttpError(409, "Ngân sách không đủ.");
    ctx.state.money += amount;
    ctx.ledger.push([ctx.userId, kind, amount, ctx.state.money, String(note).slice(0, 160)]);
  }

  async function getOwned(ctx, uid) {
    const [row] = await query("SELECT * FROM user_cards WHERE user_id = ? AND uid = ?", [ctx.userId, uid], ctx.conn);
    if (!row) throw new HttpError(404, "Thẻ này không còn trong kho của bạn.");
    return toCard(row);
  }

  async function act(userId, work) {
    return transaction(async (conn) => {
      const [state] = await query("SELECT * FROM user_states WHERE user_id = ? FOR UPDATE", [userId], conn);
      if (!state) throw new HttpError(404, "Không tìm thấy dữ liệu người chơi.");
      const ctx = { conn, userId, state, ledger: [], delta: { added: [], removed: [], updated: [] } };
      await work(ctx);
      await query(
        `UPDATE user_states SET money=?, selected_pack_id=?, message=?, sold_count=?, opened_count=?, crafted_count=?,
         luck_meter=?, market_day=?, last_tick_at=?, last_manual_at=?, last_relief_at=?, daily_streak=?, last_daily_on=? WHERE user_id=?`,
        [state.money, state.selected_pack_id, state.message.slice(0, 400), state.sold_count, state.opened_count, state.crafted_count,
          state.luck_meter, state.market_day, state.last_tick_at, state.last_manual_at, state.last_relief_at, state.daily_streak, state.last_daily_on, userId],
        conn
      );
      if (ctx.ledger.length) {
        await query("INSERT INTO transactions (user_id, kind, amount, balance_after, note) VALUES ?", [ctx.ledger], conn);
      }
      return { state: publicState(state), ...ctx.delta };
    });
  }

  async function claimedMissions(conn, userId) {
    return (await query("SELECT mission_id FROM user_missions WHERE user_id = ?", [userId], conn)).map((r) => r.mission_id);
  }

  async function claim(ctx, missionId) {
    const [s] = await query(
      `SELECT COUNT(*) cardsOwned, COALESCE(SUM(value), 0) + 0e0 collectionValue,
       COALESCE(SUM(rarity IN ('Elite','Icon','Mythic')), 0) + 0e0 eliteOrBetter,
       COALESCE(SUM(rarity IN ('Icon','Mythic')), 0) + 0e0 iconOrBetter FROM user_cards WHERE user_id = ?`,
      [ctx.userId], ctx.conn
    );
    const progress = { ...s, openedCount: ctx.state.opened_count, soldCount: ctx.state.sold_count, craftedCount: ctx.state.crafted_count };
    const claimed = await claimedMissions(ctx.conn, ctx.userId);
    const ready = catalog.missions.filter(
      (m) => (!missionId || m.id === missionId) && !claimed.includes(m.id) && progress[m.metric] >= m.target
    );
    if (!ready.length) throw new HttpError(409, "Chưa có hợp đồng thưởng nào để nhận.");
    await query("INSERT INTO user_missions (user_id, mission_id) VALUES ?", [ready.map((m) => [ctx.userId, m.id])], ctx.conn);
    for (const m of ready) changeMoney(ctx, m.reward, "mission", m.title);
    ctx.delta.claimedMissionIds = [...claimed, ...ready.map((m) => m.id)];
    ctx.state.message = `🏆 Đã nhận ${formatMoney(ready.reduce((sum, m) => sum + m.reward, 0))} từ ${ready.length} hợp đồng thưởng!`;
  }

  function manualCooldown(ctx) {
    if (now() - ctx.state.last_manual_at < settings.manualActionMs) {
      throw new HttpError(429, "Chợ đang xử lý, hãy chờ vài giây rồi thử lại.");
    }
    ctx.state.last_manual_at = now();
  }

  async function marketTick(ctx, silent) {
    const { state } = ctx;
    state.last_tick_at = now();
    state.market_day += 1;
    const listed = (await query("SELECT * FROM user_cards WHERE user_id = ? AND listed = 1", [ctx.userId], ctx.conn)).map(toCard);
    const sold = listed.filter((card) => random() < getAiBuyChance(card, rarityOf(card)));
    if (sold.length) {
      await removeCards(ctx, sold.map((c) => c.uid));
      const total = sold.reduce((sum, c) => sum + roundMarketMoney((c.askPrice || c.value) * (1 - settings.marketFee)), 0);
      const best = sold.reduce((a, b) => (b.askPrice > a.askPrice ? b : a));
      changeMoney(ctx, total, "ai_sale", `AI mua ${sold.length} thẻ`);
      state.sold_count += sold.length;
      state.message = `💰 AI vừa chốt mua ${sold.length} thẻ (+${formatMoney(total)} sau phí sàn)! Đắt giá nhất: ${playerName(best)} (${formatMoney(best.askPrice)}).`;
    } else if (!silent) {
      state.message = "Các tuyển trạch viên AI đã dạo một vòng chợ nhưng chưa chốt thẻ nào của bạn.";
    }
    await cycleOffers(ctx, rand(2, 3));
  }

  let board = { at: 0, rows: [] };

  return {
    async createState(conn, userId, clubName) {
      await query(
        "INSERT INTO user_states (user_id, money, selected_pack_id, message, last_tick_at) VALUES (?,?,?,?,?)",
        [userId, settings.startingMoney, catalog.packs[0].id, `Chào mừng HLV ${clubName} gia nhập FC Pack Dynasty!`, now()], conn
      );
      const ctx = { conn, userId, delta: {} };
      await cycleOffers(ctx);
      await query("INSERT INTO transactions (user_id, kind, amount, balance_after, note) VALUES (?,?,?,?,?)",
        [userId, "start", settings.startingMoney, settings.startingMoney, "Vốn khởi nghiệp"], conn);
    },

    async load(userId) {
      return transaction(async (conn) => {
        const [state] = await query("SELECT * FROM user_states WHERE user_id = ? FOR UPDATE", [userId], conn);
        await cycleOffers({ conn, userId, delta: {} });
        const cards = await query("SELECT * FROM user_cards WHERE user_id = ? ORDER BY id DESC", [userId], conn);
        const album = await query("SELECT player_id FROM user_album WHERE user_id = ?", [userId], conn);
        return {
          ...publicState(state),
          collection: cards.map(toCard),
          aiMarket: await loadOffers(conn, userId),
          opening: await loadOpening(conn, userId),
          claimedMissionIds: await claimedMissions(conn, userId),
          album: album.map((r) => r.player_id)
        };
      });
    },

    openPack: (userId, packId) => act(userId, async (ctx) => {
      const { state, conn } = ctx;
      const pack = catalog.packById.get(packId);
      if (!pack) throw new HttpError(404, "Gói thẻ không tồn tại.");
      const current = await loadOpening(conn, userId);
      if (current && current.revealedCount < current.cards.length) {
        throw new HttpError(409, "Hãy bóc hết gói đang mở trước khi mua gói mới.");
      }
      if (state.money < pack.price) throw new HttpError(409, "Bạn không đủ tiền để mua gói này.");

      const hot = state.luck_meter >= settings.maxLuckMeter;
      const cards = createPackCards(catalog, pack, state.luck_meter);
      const jackpot = cards.some((c) => tier(c) >= catalog.rarityById.get("Icon").tier);
      changeMoney(ctx, -pack.price, "pack", pack.name);
      state.luck_meter = jackpot || hot ? 0 : state.luck_meter + 1;
      state.opened_count += 1;
      state.selected_pack_id = pack.id;
      state.message = jackpot
        ? `⚡ TÍN HIỆU WALKOUT! ${pack.name} đang chứa ít nhất một siêu sao Icon hoặc Mythic!`
        : hot
          ? `🔥 PACK NÓNG KÍCH HOẠT! ${pack.name} đảm bảo lá cuối cùng từ Tinh Anh trở lên.`
          : `${pack.name} đã sẵn sàng trên Sân Khấu. Đồng hồ may mắn hiện tại: ${state.luck_meter}/${settings.maxLuckMeter}.`;

      await query("DELETE FROM pack_openings WHERE user_id = ?", [userId], conn);
      await query("INSERT INTO pack_openings (user_id, pack_id, pack_price) VALUES (?,?,?)", [userId, pack.id, pack.price], conn);
      await query(
        "INSERT INTO pack_opening_cards (user_id, slot, uid, player_id, rarity, rating, serial, value) VALUES ?",
        [cards.map((c, slot) => [userId, slot, c.uid, c.playerId, c.rarity, c.rating, c.serial, c.value])], conn
      );
      await cycleOffers(ctx, 2);
      ctx.delta.opening = await loadOpening(conn, userId);
    }),

    // `from` là số lá trình duyệt nghĩ đã lật: request gửi lặp sẽ bị từ chối thay vì lật thừa.
    reveal: (userId, { from, all }) => act(userId, async (ctx) => {
      const opening = await loadOpening(ctx.conn, userId);
      if (!opening || opening.revealedCount >= opening.cards.length) throw new HttpError(409, "Không còn thẻ nào để bóc.");
      if (from !== opening.revealedCount) throw new HttpError(409, "Lượt bóc thẻ đã được xử lý.");
      const picked = opening.cards.slice(from, all ? undefined : from + 1);
      const count = from + picked.length;
      await insertCards(ctx, picked, opening.packName);
      await query("UPDATE pack_openings SET revealed_count = ? WHERE user_id = ?", [count, userId], ctx.conn);
      const best = [...picked].sort((a, b) => tier(b) - tier(a) || b.value - a.value)[0];
      ctx.delta.revealedCount = count;
      ctx.state.message = all
        ? `Đã lật nhanh ${picked.length} lá! Nổi bật nhất: ${playerName(best)} (${best.rating} OVR).`
        : `Lật lá ${count}/${opening.cards.length}: ${playerName(best)} ${best.rating} OVR - ${rarityOf(best).label}.`;
    }),

    toggleList: (userId, uid) => act(userId, async (ctx) => {
      const card = await getOwned(ctx, uid);
      card.listed = !card.listed;
      card.askPrice = card.listed ? suggestAskPrice(card, rarityOf(card)) : 0;
      await query("UPDATE user_cards SET listed = ?, ask_price = ? WHERE uid = ?", [card.listed ? 1 : 0, card.askPrice, uid], ctx.conn);
      ctx.delta.updated.push(card);
      ctx.state.message = card.listed
        ? `Đã niêm yết ${playerName(card)} lên Chợ AI với giá ${formatMoney(card.askPrice)}.`
        : `Đã gỡ ${playerName(card)} khỏi Chợ AI.`;
    }),

    setPrice: (userId, uid, price) => act(userId, async (ctx) => {
      const card = await getOwned(ctx, uid);
      if (!Number.isFinite(price)) throw new HttpError(400, "Giá bán không hợp lệ.");
      card.listed = true;
      card.askPrice = roundMarketMoney(clamp(price, card.value * settings.askMinRatio, card.value * settings.askMaxRatio));
      await query("UPDATE user_cards SET listed = 1, ask_price = ? WHERE uid = ?", [card.askPrice, uid], ctx.conn);
      ctx.delta.updated.push(card);
      ctx.state.message = `Đã cập nhật giá niêm yết ${playerName(card)} thành ${formatMoney(card.askPrice)}.`;
    }),

    sell: (userId, uid) => act(userId, async (ctx) => {
      const card = await getOwned(ctx, uid);
      const price = roundMarketMoney(card.value * settings.sellRatio);
      await removeCards(ctx, [uid]);
      changeMoney(ctx, price, "sell", playerName(card));
      ctx.state.sold_count += 1;
      ctx.state.message = `Đã bán trao tay ${playerName(card)} và thu về ${formatMoney(price)}.`;
    }),

    sellListed: (userId) => act(userId, async (ctx) => {
      const cards = (await query("SELECT * FROM user_cards WHERE user_id = ? AND listed = 1", [userId], ctx.conn)).map(toCard);
      if (!cards.length) throw new HttpError(409, "Hiện chưa có thẻ nào được đăng bán.");
      const total = cards.reduce((sum, c) => sum + roundMarketMoney((c.askPrice || c.value) * settings.listedSellRatio), 0);
      await removeCards(ctx, cards.map((c) => c.uid));
      changeMoney(ctx, total, "sell_listed", `Thanh lý ${cards.length} thẻ`);
      ctx.state.sold_count += cards.length;
      ctx.state.message = `Đã thanh lý nhanh ${cards.length} thẻ đang đăng bán, thu về ${formatMoney(total)}.`;
    }),

    // Giữ bản giá trị nhất của mỗi cầu thủ; không đụng thẻ đang rao bán và thẻ từ Tinh Anh trở lên.
    sellDuplicates: (userId) => act(userId, async (ctx) => {
      const cards = (await query("SELECT * FROM user_cards WHERE user_id = ? ORDER BY value DESC, rating DESC", [userId], ctx.conn)).map(toCard);
      const eliteTier = catalog.rarityById.get("Elite").tier;
      const seen = new Set();
      const sold = cards.filter((card) => {
        const keep = !seen.has(card.playerId) || card.listed || tier(card) >= eliteTier;
        seen.add(card.playerId);
        return !keep;
      });
      if (!sold.length) throw new HttpError(409, "Không có thẻ Thường/Hiếm trùng lặp nào để bán nhanh.");
      const total = sold.reduce((sum, c) => sum + roundMarketMoney(c.value * settings.duplicateSellRatio), 0);
      await removeCards(ctx, sold.map((c) => c.uid));
      changeMoney(ctx, total, "sell_duplicates", `Bán ${sold.length} thẻ trùng`);
      ctx.state.sold_count += sold.length;
      ctx.state.message = `Đã bán ${sold.length} thẻ trùng lặp (giữ lại bản mạnh nhất) và thu về ${formatMoney(total)}.`;
    }),

    buyOffer: (userId, uid) => act(userId, async (ctx) => {
      const [row] = await query("SELECT * FROM market_offers WHERE user_id = ? AND uid = ?", [userId, uid], ctx.conn);
      if (!row) throw new HttpError(404, "Cầu thủ này vừa rời chợ.");
      const offer = toCard(row);
      changeMoney(ctx, -offer.askPrice, "buy", playerName(offer));
      await query("DELETE FROM market_offers WHERE uid = ?", [uid], ctx.conn);
      await insertCards(ctx, [{ ...offer, uid: createUid() }], "Chợ AI");
      await cycleOffers(ctx);
      ctx.state.message = `Chiêu mộ thành công ${playerName(offer)} (${offer.rating} OVR) từ ${offer.seller} với giá ${formatMoney(offer.askPrice)}!`;
    }),

    refreshMarket: (userId) => act(userId, async (ctx) => {
      manualCooldown(ctx);
      ctx.state.market_day += 1;
      await cycleOffers(ctx, rand(3, 5));
      ctx.state.message = "Sàn chuyển nhượng AI vừa cập nhật danh sách cầu thủ mới.";
    }),

    // Vòng tự động bị giới hạn theo đồng hồ server: mở nhiều tab cũng không chạy nhanh hơn.
    tick: (userId, auto) => act(userId, async (ctx) => {
      if (!auto) manualCooldown(ctx);
      else if (now() - ctx.state.last_tick_at < settings.marketTickMs - 1000) return;
      await marketTick(ctx, auto);
    }),

    craft: (userId, recipeId) => act(userId, async (ctx) => {
      const recipe = catalog.recipeById.get(recipeId);
      if (!recipe) throw new HttpError(404, "Công thức không tồn tại.");
      if (ctx.state.money < recipe.fee) throw new HttpError(409, `Bạn cần ${formatMoney(recipe.fee)} để kích hoạt công thức rèn này.`);
      const inputs = await query(
        "SELECT uid, value FROM user_cards WHERE user_id = ? AND listed = 0 AND rarity = ? ORDER BY value, rating, id DESC LIMIT ?",
        [userId, recipe.from, recipe.need], ctx.conn
      );
      if (inputs.length < recipe.need) throw new HttpError(409, `Cần thêm ${recipe.need - inputs.length} thẻ (không đăng bán) để rèn.`);
      const cost = recipe.fee + inputs.reduce((sum, r) => sum + r.value, 0);
      const card = createCraftCard(catalog, recipe, cost);
      await removeCards(ctx, inputs.map((r) => r.uid));
      changeMoney(ctx, -recipe.fee, "craft", recipe.id);
      await insertCards(ctx, [card], "Lò Nâng Cấp");
      ctx.state.crafted_count += 1;
      ctx.delta.crafted = ctx.delta.added[0];
      ctx.state.message = `⚒️ Lò nâng cấp thành công: ${playerName(card)} (${card.rating} OVR - ${rarityOf(card).label})!`;
    }),

    claimMission: (userId, missionId) => act(userId, (ctx) => {
      if (!catalog.missions.some((m) => m.id === missionId)) throw new HttpError(404, "Nhiệm vụ không tồn tại.");
      return claim(ctx, missionId);
    }),
    claimAllMissions: (userId) => act(userId, (ctx) => claim(ctx, null)),

    claimDaily: (userId) => act(userId, async (ctx) => {
      const { state } = ctx;
      const daily = publicState(state).daily;
      if (!daily.available) throw new HttpError(409, "Hôm nay bạn đã nhận thưởng rồi.");
      state.daily_streak = daily.streak + 1;
      state.last_daily_on = dayInVietnam(now());
      changeMoney(ctx, daily.reward, "daily", `Ngày ${state.daily_streak}`);
      state.message = `🎁 Điểm danh ngày ${state.daily_streak}: nhận ${formatMoney(daily.reward)}!`;
    }),

    // Phao cứu sinh khi đã thua sạch: không đủ tiền mua gói rẻ nhất kể cả sau khi bán hết thẻ.
    claimRelief: (userId) => act(userId, async (ctx) => {
      const { state, conn } = ctx;
      const opening = await loadOpening(conn, userId);
      const pending = opening && opening.revealedCount < opening.cards.length;
      const [{ total }] = await query("SELECT COALESCE(SUM(value), 0) + 0e0 total FROM user_cards WHERE user_id = ?", [userId], conn);
      if (pending || state.money + total * settings.sellRatio >= catalog.packs[0].price) {
        throw new HttpError(409, "Bạn vẫn còn tiền hoặc thẻ để xoay xở.");
      }
      const waitMs = state.last_relief_at + settings.reliefCooldownMs - now();
      if (waitMs > 0) throw new HttpError(429, `Nhà tài trợ sẽ quay lại sau ${Math.ceil(waitMs / 60000)} phút.`);
      state.last_relief_at = now();
      changeMoney(ctx, settings.reliefAmount, "relief", "Tài trợ khẩn cấp");
      state.message = `🤝 Nhà tài trợ hỗ trợ khẩn cấp ${formatMoney(settings.reliefAmount)}.`;
    }),

    // Không đặt lại điểm danh, để không thể lặp "làm mới → nhận thưởng".
    reset: (userId) => act(userId, async (ctx) => {
      for (const table of ["user_cards", "pack_openings", "market_offers", "user_missions", "user_album"]) {
        await query(`DELETE FROM ${table} WHERE user_id = ?`, [userId], ctx.conn);
      }
      changeMoney(ctx, settings.startingMoney - ctx.state.money, "reset", "Làm mới tài khoản");
      Object.assign(ctx.state, {
        sold_count: 0, opened_count: 0, crafted_count: 0, luck_meter: 0, market_day: 1,
        selected_pack_id: catalog.packs[0].id, message: "Tài khoản đã được làm mới. Chúc bạn may mắn!"
      });
      await cycleOffers(ctx);
      ctx.delta.reset = true;
    }),

    async leaderboard() {
      if (Date.now() - board.at > 15000) {
        const rows = await query(
          `SELECT u.id, u.club_name clubName, s.opened_count openedCount, COALESCE(c.cards, 0) cards,
           s.money + COALESCE(c.value, 0) + 0e0 netWorth, COALESCE(a.album, 0) album
           FROM users u JOIN user_states s ON s.user_id = u.id
           LEFT JOIN (SELECT user_id, COUNT(*) cards, SUM(value) value FROM user_cards GROUP BY user_id) c ON c.user_id = u.id
           LEFT JOIN (SELECT user_id, COUNT(*) album FROM user_album GROUP BY user_id) a ON a.user_id = u.id
           ORDER BY netWorth DESC, u.id LIMIT 50`
        );
        board = { at: Date.now(), rows };
      }
      return board.rows;
    }
  };
}
