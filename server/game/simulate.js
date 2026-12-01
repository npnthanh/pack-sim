import { createPackCards } from "./engine.js";

// Tỷ lệ = tổng định giá 10 thẻ / giá gói. fixedLuck để kiểm tra riêng một mức may mắn.
export function simulatePack(catalog, pack, count, fixedLuck = null) {
  const { maxLuckMeter } = catalog.settings;
  const iconTier = catalog.rarityById.get("Icon").tier;
  let luck = fixedLuck ?? 0;
  const ratios = [];
  for (let i = 0; i < count; i += 1) {
    const cards = createPackCards(catalog, pack, luck);
    ratios.push(cards.reduce((sum, c) => sum + c.value, 0) / pack.price);
    if (fixedLuck === null) {
      const jackpot = cards.some((c) => catalog.rarityById.get(c.rarity).tier >= iconTier);
      luck = jackpot || luck >= maxLuckMeter ? 0 : luck + 1;
    }
  }
  ratios.sort((a, b) => a - b);
  const share = (min) => ratios.filter((r) => r > min).length / count;
  return {
    mean: ratios.reduce((a, b) => a + b, 0) / count,
    median: ratios[Math.floor(count / 2)],
    p999: ratios[Math.floor(count * 0.999)],
    winRate: share(1),
    doubleRate: share(2)
  };
}
