// Phần hiển thị phía trình duyệt. Dữ liệu gốc lấy từ SQL qua /api/catalog,
// mọi quyết định của game (quay thẻ, tiền, chợ) nằm ở server/game.
import * as rules from "../../shared/rules.js";

export const { clamp, roundMarketMoney, getCraftCandidates, buildMissionSnapshot } = rules;

// Được gán một lần trong hydrateCatalog, trước khi giao diện game hiển thị.
export let settings = {};
export let packs = [];
export let players = [];
export let craftRecipes = [];
export let missionCatalog = [];
export let rarityConfig = {};
export let rarityRank = {};
export let PACK_SIZE = 10;
export let MAX_LUCK_METER = 5;
export let playersById = new Map();

export function hydrateCatalog(catalog) {
  settings = catalog.settings;
  packs = catalog.packs;
  players = catalog.players;
  craftRecipes = catalog.recipes;
  missionCatalog = catalog.missions;
  rarityConfig = Object.fromEntries(catalog.rarities.map((r) => [r.id, r]));
  rarityRank = Object.fromEntries(catalog.rarities.map((r) => [r.id, r.tier]));
  playersById = new Map(players.map((p) => [p.id, p]));
  PACK_SIZE = settings.packSize;
  MAX_LUCK_METER = settings.maxLuckMeter;
}

// Server chỉ gửi playerId; tên, CLB, ảnh... ghép từ catalog.
export function toCard(card) {
  const { name, nation, nationCode, club, position, face, aura, photoPosition, image, pullWeight, flag, crest } = playersById.get(card.playerId);
  return { ...card, name, nation, nationCode, club, position, face, aura, photoPosition, image, pullWeight, flag, crest };
}

export const suggestAskPrice = (card) => rules.suggestAskPrice(card, rarityConfig[card.rarity]);
export const getAiBuyChance = (card) => rules.getAiBuyChance(card, rarityConfig[card.rarity]);

export const PAGE_IDS = ["hub", "store", "arena", "collection", "market", "forge", "album", "ranking"];

export const collectionFilterOptions = [
  { value: "all", label: "Tất cả độ hiếm" },
  { value: "Common", label: "Thường (Common)" },
  { value: "Rare", label: "Hiếm (Rare)" },
  { value: "Elite", label: "Tinh Anh (Elite)" },
  { value: "Icon", label: "Biểu Tượng (Icon)" },
  { value: "Mythic", label: "Thần Thoại (Mythic)" }
];

export const positionFilterOptions = [
  { value: "all", label: "Mọi vị trí" },
  { value: "FWD", label: "Tiền đạo (ST/CF/LW/RW)" },
  { value: "MID", label: "Tiền vệ (CAM/CM/CDM)" },
  { value: "DEF", label: "Hậu vệ (CB/LB/RB)" },
  { value: "GK", label: "Thủ môn (GK)" }
];

export const collectionSortOptions = [
  { value: "newest", label: "Mới nhận gần đây" },
  { value: "rarity-desc", label: "Độ hiếm cao → thấp" },
  { value: "rarity-asc", label: "Độ hiếm thấp → cao" },
  { value: "value-desc", label: "Giá trị cao → thấp" },
  { value: "value-asc", label: "Giá trị thấp → cao" },
  { value: "rating-desc", label: "OVR cao → thấp" },
  { value: "rating-asc", label: "OVR thấp → cao" }
];

const moneyFormat = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });

export function formatMoney(value) {
  return moneyFormat.format(value || 0);
}

export function formatCompactMoney(value) {
  const num = Number(value || 0);
  if (num >= 1000000000) return `${(num / 1000000000).toFixed(2).replace(/\.00$/, "")} tỷ đ`;
  if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, "")} tr đ`;
  return formatMoney(num);
}

function getSeededNumber(text, min, max) {
  let hash = 0;
  for (const char of text) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  return min + (hash % (max - min + 1));
}

export function getPositionCategory(position) {
  if (position === "GK") return "GK";
  if (["CB", "LB", "RB", "LWB", "RWB"].includes(position)) return "DEF";
  if (["CDM", "CM", "CAM", "LM", "RM"].includes(position)) return "MID";
  return "FWD";
}

const positionStatProfiles = {
  ST: { PAC: 2, SHO: 4, PAS: -6, DRI: 1, DEF: -38, PHY: 0 },
  CF: { PAC: 1, SHO: 3, PAS: 0, DRI: 3, DEF: -34, PHY: -3 },
  LW: { PAC: 5, SHO: 0, PAS: 0, DRI: 4, DEF: -36, PHY: -8 },
  RW: { PAC: 5, SHO: 0, PAS: 0, DRI: 4, DEF: -36, PHY: -8 },
  CAM: { PAC: -1, SHO: 0, PAS: 4, DRI: 4, DEF: -24, PHY: -7 },
  CM: { PAC: -4, SHO: -4, PAS: 3, DRI: 1, DEF: -6, PHY: -2 },
  CDM: { PAC: -6, SHO: -10, PAS: 0, DRI: -3, DEF: 3, PHY: 4 },
  LB: { PAC: 4, SHO: -16, PAS: -2, DRI: 0, DEF: 1, PHY: -1 },
  RB: { PAC: 4, SHO: -16, PAS: -2, DRI: 0, DEF: 1, PHY: -1 },
  CB: { PAC: -7, SHO: -28, PAS: -10, DRI: -10, DEF: 4, PHY: 5 },
  GK: { PAC: 1, SHO: -2, PAS: 0, DRI: 2, DEF: -4, PHY: 3 }
};

export function computeCardAttributes(card) {
  const ovr = clamp(card.rating, 50, 99);
  const profile = positionStatProfiles[card.position] || positionStatProfiles.CM;
  return ["PAC", "SHO", "PAS", "DRI", "DEF", "PHY"].map((label) => ({
    label,
    value: clamp(ovr + profile[label] + getSeededNumber(`${card.name}|${label}`, -2, 3), 32, 99)
  }));
}

export function getCardPullRateInfo(card) {
  const weight = card.pullWeight ?? 5;
  if (weight <= 0.14) return { label: "Cực Hiếm (GOAT <0.05%)", className: "pull-tier--goat" };
  if (weight <= 0.48) return { label: "Siêu Hiếm (<0.25%)", className: "pull-tier--super" };
  if (weight <= 2.0) return { label: "Hiếm (Siêu Sao ~1.2%)", className: "pull-tier--star" };
  return { label: "Phổ Thông", className: "pull-tier--normal" };
}

export function getMissionProgressText(mission, progress) {
  const shown = Math.min(progress, mission.target);
  return mission.format === "currency"
    ? `${formatMoney(shown)} / ${formatMoney(mission.target)}`
    : `${shown} / ${mission.target}`;
}

// Trộn kết quả server trả về (chỉ phần thay đổi) vào trạng thái đang hiển thị.
export function applyDelta(game, delta) {
  const next = { ...game, ...delta.state };
  if (delta.reset) {
    Object.assign(next, { collection: [], opening: null, claimedMissionIds: [], album: new Set() });
  }
  if (delta.removed.length || delta.updated.length || delta.added.length) {
    const removed = new Set(delta.removed);
    const updated = new Map(delta.updated.map((c) => [c.uid, c]));
    const kept = next.collection
      .filter((c) => !removed.has(c.uid))
      .map((c) => (updated.has(c.uid) ? { ...c, ...updated.get(c.uid) } : c));
    next.collection = [...delta.added.map(toCard).reverse(), ...kept];
  }
  if (delta.added.length) next.album = new Set([...next.album, ...delta.added.map((c) => c.playerId)]);
  if (delta.aiMarket) next.aiMarket = delta.aiMarket.map(toCard);
  if (delta.claimedMissionIds) next.claimedMissionIds = delta.claimedMissionIds;
  if (delta.opening) next.opening = { ...delta.opening, cards: delta.opening.cards.map(toCard), featuredUid: "" };
  if (delta.revealedCount !== undefined && next.opening) {
    const { cards, revealedCount: from } = next.opening;
    const best = cards.slice(from, delta.revealedCount)
      .sort((a, b) => rarityRank[b.rarity] - rarityRank[a.rarity] || b.value - a.value)[0];
    next.opening = { ...next.opening, revealedCount: delta.revealedCount, featuredUid: best?.uid || "" };
  }
  return next;
}

export function fromServerGame(data) {
  return {
    ...data,
    collection: data.collection.map(toCard),
    aiMarket: data.aiMarket.map(toCard),
    album: new Set(data.album),
    opening: data.opening && { ...data.opening, cards: data.opening.cards.map(toCard), featuredUid: "" }
  };
}
