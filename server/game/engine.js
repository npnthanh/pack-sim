// Quay thẻ và định giá. Dùng bộ sinh số ngẫu nhiên của hệ thống nên người chơi không đoán trước được.
import crypto from "node:crypto";
import { clamp, roundMarketMoney } from "../../shared/rules.js";

export const random = () => crypto.randomInt(2 ** 47) / 2 ** 47;
export const rand = (min, max) => crypto.randomInt(min, max + 1);
export const createUid = () => crypto.randomBytes(12).toString("hex");

export function weightedPick(items, getWeight) {
  const weights = items.map((item) => Math.max(0, getWeight(item)));
  let roll = random() * weights.reduce((sum, w) => sum + w, 0);
  for (let i = 0; i < items.length; i += 1) {
    roll -= weights[i];
    if (roll < 0) return items[i];
  }
  return items[items.length - 1];
}

const SLOT_MULTIPLIERS = [
  { until: 5, Common: 1.65, Rare: 0.65, Elite: 0.25, Icon: 0.06, Mythic: 0.02 },
  { until: 7, Common: 1.2, Rare: 0.95, Elite: 0.52, Icon: 0.15, Mythic: 0.05 },
  { until: 8, Common: 0.82, Rare: 1.15, Elite: 0.95, Icon: 0.36, Mythic: 0.12 },
  { until: Infinity, Common: 0.52, Rare: 1.18, Elite: 1.32, Icon: 0.68, Mythic: 0.25 }
];

export function buildSlotWeights(catalog, pack, slot, luck = 0) {
  const { maxLuckMeter } = catalog.settings;
  if (luck >= maxLuckMeter && slot === pack.cardsPerPack - 1) {
    return { Common: 0, Rare: 0, Elite: 94.4, Icon: 5, Mythic: 0.6 };
  }
  const bySlot = SLOT_MULTIPLIERS.find((m) => slot <= m.until);
  const byLuck = {
    Common: 1 - luck * 0.01,
    Rare: 1 + luck * 0.03, Elite: 1 + luck * 0.04, Icon: 1 + luck * 0.04, Mythic: 1 + luck * 0.04
  };
  return Object.fromEntries(Object.entries(pack.rarityWeights).map(([id, w]) => [id, w * bySlot[id] * byLuck[id]]));
}

// Tỷ lệ thật của mỗi gói (trung bình các vị trí lá) để hiển thị ở Cửa Hàng.
export function packOdds(catalog, pack) {
  const totals = {};
  for (let slot = 0; slot < pack.cardsPerPack; slot += 1) {
    const weights = buildSlotWeights(catalog, pack, slot);
    const sum = Object.values(weights).reduce((a, b) => a + b, 0);
    for (const [id, w] of Object.entries(weights)) totals[id] = (totals[id] || 0) + (w / sum / pack.cardsPerPack) * 100;
  }
  return Object.fromEntries(Object.entries(totals).map(([id, v]) => [id, Number(v.toPrecision(3))]));
}

// Siêu sao và huyền thoại không bao giờ xuất hiện dưới dạng thẻ bậc thấp.
function isEligible(p, rarity, pack) {
  switch (rarity) {
    case "Mythic": return p.isIcon || p.baseOverall >= 89;
    case "Icon": return p.isIcon || p.baseOverall >= 87;
    case "Elite":
      return p.isIcon
        ? p.baseOverall <= 91 && pack.price >= 220000000
        : p.baseOverall >= 82 && p.baseOverall <= (pack.price >= 75000000 ? 92 : 89);
    case "Rare": return !p.isIcon && p.baseOverall <= 87;
    default: return !p.isIcon && p.baseOverall <= 84;
  }
}

function marketPower(player) {
  const overallBoost = clamp((player.baseOverall - 80) * 0.024, -0.08, 0.34);
  const valueBoost = clamp((player.valueFactor - 1) * 0.85, 0, 0.95);
  return clamp(0.64 + player.marketModifier + overallBoost + valueBoost + player.fanBoost, 0.42, 2.65);
}

export function buildCardValue(catalog, pack, player, rating, rarityId) {
  const base = Math.pow(pack.price, 0.72) * 28;
  const ratingFactor = 0.88 + clamp(rating - pack.minOverall, 0, 25) * 0.036;
  const tierLift = 0.92 + pack.valueMultiplier * 0.12;
  return roundMarketMoney(base * ratingFactor * catalog.rarityById.get(rarityId).valueMultiplier * marketPower(player) * tierLift * pack.valueScale);
}

export function createCard(catalog, pack, rarity, slot) {
  const player = weightedPick(catalog.players.filter((p) => isEligible(p, rarity, pack)), (p) => {
    let weight = Math.pow(p.pullWeight, 1.35);
    if (p.pullWeight <= 0.2 && pack.price < 75000000) weight *= 0.22;
    else if (p.pullWeight <= 0.2 && pack.price >= 550000000) weight *= 1.85;
    if (p.isIcon && rarity === "Mythic" && slot === pack.cardsPerPack - 1) weight *= 1.25;
    return Math.max(0.001, weight);
  });
  const influence = Math.round((player.baseOverall - 83) * 0.52);
  const bonus = catalog.rarityById.get(rarity).ratingBonus;
  const rating = clamp(rand(pack.minOverall, pack.maxOverall) + influence + bonus, pack.minOverall, 99);
  return {
    uid: createUid(), playerId: player.id, rarity, rating, serial: `#${rand(1000, 9999)}`,
    value: buildCardValue(catalog, pack, player, rating, rarity)
  };
}

function rollCard(catalog, pack, slot, luck) {
  const weights = buildSlotWeights(catalog, pack, slot, luck);
  return createCard(catalog, pack, weightedPick(Object.keys(weights), (id) => weights[id]), slot);
}

export function createPackCards(catalog, pack, luck = 0) {
  return Array.from({ length: pack.cardsPerPack }, (_, slot) => rollCard(catalog, pack, slot, luck));
}

export function createOffer(catalog) {
  const pack = weightedPick(catalog.packs, (p) => p.marketWeight);
  const card = rollCard(catalog, pack, rand(0, pack.cardsPerPack - 1), 0);
  return {
    ...card,
    seller: catalog.sellers[rand(0, catalog.sellers.length - 1)],
    askPrice: roundMarketMoney((card.value * rand(catalog.settings.offerMinPercent, catalog.settings.offerMaxPercent)) / 100)
  };
}

// Rèn là một ván cược: kỳ vọng ~0,87 lần chi phí (nguyên liệu + phí), đa số thua, hiếm khi thắng lớn.
export function craftFactor() {
  const roll = random();
  if (roll < 0.7) return 0.5 + random() * 0.3;
  return roll < 0.95 ? 0.9 + random() * 0.5 : 2 + random() * 1.2;
}

export function createCraftCard(catalog, recipe, cost) {
  const pack = weightedPick(recipe.packIds.map((id) => catalog.packById.get(id)), (p) => p.marketWeight);
  const card = createCard(catalog, pack, recipe.to, pack.cardsPerPack - 1);
  const rating = clamp(card.rating + (recipe.to === "Mythic" ? 2 : 1), pack.minOverall, 99);
  return { ...card, rating, serial: `#F${rand(1000, 9999)}`, value: roundMarketMoney(cost * craftFactor()) };
}
