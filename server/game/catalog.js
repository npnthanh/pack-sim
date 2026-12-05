import { query } from "../db/pool.js";
import { packOdds } from "./engine.js";

// Dữ liệu gốc gần như không đổi: đọc SQL một lần lúc khởi động và giữ trong RAM.
export async function loadCatalog() {
  const [settingRows, rarityRows, playerRows, imageRows, packRows, weightRows, recipeRows, recipePackRows, missionRows, sellerRows, badgeRows] =
    await Promise.all([
      query("SELECT name, value FROM game_settings"),
      query("SELECT * FROM rarities ORDER BY tier"),
      query(
        `SELECT p.*, n.name nation, n.code nation_code, c.name club, c.market_modifier, p.nation_id, p.club_id
         FROM players p JOIN nations n ON n.id = p.nation_id JOIN clubs c ON c.id = p.club_id
         ORDER BY p.base_overall DESC, p.pull_weight, p.id`
      ),
      query("SELECT player_id, variant, hash, is_cutout, placeholder, data FROM player_images WHERE variant IN ('card', 'thumb')"),
      query("SELECT * FROM packs ORDER BY sort_order"),
      query("SELECT * FROM pack_rarity_weights"),
      query("SELECT * FROM craft_recipes ORDER BY sort_order"),
      query("SELECT * FROM craft_recipe_packs"),
      query("SELECT * FROM missions ORDER BY sort_order"),
      query("SELECT name FROM market_sellers ORDER BY id"),
      // Bảng cờ/logo có từ migration 007; DB cũ chưa chạy thì coi như chưa có.
      query("SELECT kind, owner_id, hash, data FROM badge_images").catch(() => [])
    ]);

  const settings = Object.fromEntries(settingRows.map((r) => [r.name, r.value]));

  const rarities = rarityRows.map((r) => ({
    id: r.id, tier: r.tier, label: r.label, className: r.class_name, stars: r.stars, short: r.short_label,
    seasonBadge: r.season_badge, ratingBonus: r.rating_bonus, valueMultiplier: r.value_multiplier,
    askMultiplier: r.ask_multiplier, aiBuyChance: r.ai_buy_chance
  }));

  // Ảnh nằm sẵn trong RAM: mỗi request ảnh không phải chạm vào SQL hay đĩa.
  const imageFiles = new Map();
  const imagesByPlayer = new Map();
  const badges = new Map();
  for (const row of badgeRows) {
    imageFiles.set(row.hash, row.data);
    badges.set(`${row.kind}${row.owner_id}`, `/img/${row.hash}.webp`);
  }
  for (const row of imageRows) {
    imageFiles.set(row.hash, row.data);
    const entry = imagesByPlayer.get(row.player_id) || {};
    entry[row.variant] = `/img/${row.hash}.webp`;
    if (row.variant === "card") {
      entry.placeholder = row.placeholder;
      entry.cutout = Boolean(row.is_cutout);
    }
    imagesByPlayer.set(row.player_id, entry);
  }

  const players = playerRows.map((r) => ({
    id: r.id, name: r.name, nation: r.nation, nationCode: r.nation_code, club: r.club, position: r.position,
    baseOverall: r.base_overall, pullWeight: r.pull_weight, valueFactor: r.value_factor, fanBoost: r.fan_boost,
    marketModifier: r.market_modifier, isIcon: Boolean(r.is_icon), face: r.face, aura: r.aura,
    photoPosition: r.photo_position, image: imagesByPlayer.get(r.id) || null,
    flag: badges.get(`flag${r.nation_id}`) || null, crest: badges.get(`crest${r.club_id}`) || null
  }));

  const packs = packRows.map((r) => ({
    id: r.id, name: r.name, price: r.price, minOverall: r.min_overall, maxOverall: r.max_overall, flair: r.flair,
    themeClass: r.theme_class, cardsPerPack: r.cards_per_pack, marketWeight: r.market_weight,
    valueMultiplier: r.value_multiplier, valueScale: r.value_scale,
    rarityWeights: Object.fromEntries(
      rarities.map(({ id }) => [id, weightRows.find((w) => w.pack_id === r.id && w.rarity_id === id)?.weight || 0])
    )
  }));

  const recipes = recipeRows.map((r) => ({
    id: r.id, from: r.from_rarity, to: r.to_rarity, need: r.need, fee: r.fee, text: r.description,
    packIds: recipePackRows.filter((x) => x.recipe_id === r.id).map((x) => x.pack_id)
  }));

  const missions = missionRows.map((r) => ({
    id: r.id, title: r.title, desc: r.description, reward: r.reward, target: r.target, metric: r.metric, format: r.format
  }));

  for (const pack of packs) pack.odds = packOdds({ settings }, pack);

  if (!players.length || !packs.length) throw new Error("Database chưa có dữ liệu. Hãy chạy: npm run db:migrate");

  return {
    settings, rarities, players, packs, recipes, missions, imageFiles,
    sellers: sellerRows.map((r) => r.name),
    rarityById: new Map(rarities.map((r) => [r.id, r])),
    playerById: new Map(players.map((p) => [p.id, p])),
    packById: new Map(packs.map((p) => [p.id, p])),
    recipeById: new Map(recipes.map((r) => [r.id, r]))
  };
}

export function publicCatalog({ settings, rarities, players, packs, recipes, missions }) {
  return { settings, rarities, players, packs, recipes, missions };
}
