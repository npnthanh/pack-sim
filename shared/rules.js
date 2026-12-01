// Công thức thuần dùng chung: server để quyết định, trình duyệt chỉ để hiển thị.

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function roundMarketMoney(value) {
  if (value >= 100000000) return Math.round(value / 100000) * 100000;
  if (value >= 1000000) return Math.round(value / 10000) * 10000;
  return Math.round(value / 1000) * 1000;
}

export function suggestAskPrice(card, rarity) {
  return roundMarketMoney(card.value * rarity.askMultiplier);
}

// Rao trên giá thị trường thì khách thưa dần và mất hẳn khi vượt 10%: không thể treo giá cao rồi ngồi chờ.
export function getAiBuyChance(card, rarity) {
  const priceRatio = (card.askPrice || card.value) / Math.max(1, card.value);
  const valuePenalty = clamp(Math.log10(Math.max(1000, card.value)) * 0.055 - 0.23, 0, 0.24);
  const pricePenalty = clamp((priceRatio - 1) * 0.28, 0, 0.2);
  const discountBonus = clamp((1 - priceRatio) * 0.44, 0, 0.18);
  const premium = clamp((1.1 - priceRatio) / 0.1, 0, 1);
  return clamp(rarity.aiBuyChance - valuePenalty - pricePenalty + discountBonus, 0.02, 0.72) * premium;
}

// Thứ tự chọn nguyên liệu rèn: rẻ nhất trước.
export function getCraftCandidates(collection, fromRarity, need) {
  return collection
    .filter((card) => !card.listed && card.rarity === fromRarity)
    .sort((a, b) => a.value - b.value || a.rating - b.rating)
    .slice(0, need);
}

export function buildMissionSnapshot(game) {
  const rarityCounts = { Common: 0, Rare: 0, Elite: 0, Icon: 0, Mythic: 0 };
  let collectionValue = 0;
  for (const card of game.collection) {
    rarityCounts[card.rarity] += 1;
    collectionValue += card.value;
  }
  return {
    openedCount: game.openedCount,
    soldCount: game.soldCount,
    craftedCount: game.craftedCount,
    cardsOwned: game.collection.length,
    collectionValue,
    eliteOrBetter: rarityCounts.Elite + rarityCounts.Icon + rarityCounts.Mythic,
    iconOrBetter: rarityCounts.Icon + rarityCounts.Mythic,
    rarityCounts
  };
}

export function getDailyReward(streak, settings) {
  return settings.dailyBaseReward + settings.dailyStreakBonus * (Math.min(streak, settings.dailyMaxStreak) - 1);
}
