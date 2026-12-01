// Mô phỏng kinh tế: mở mỗi gói N lần liên tiếp (đồng hồ may mắn chạy như thật) và in mức lời lỗ.
// Dùng: npm run sim [N]
import { pool } from "../server/db/pool.js";
import { loadCatalog } from "../server/game/catalog.js";
import { simulatePack } from "../server/game/simulate.js";

const count = Number(process.argv[2]) || 5000;
const catalog = await loadCatalog();
const pct = (n) => `${(n * 100).toFixed(1)}%`;
console.table(
  catalog.packs.map((pack) => {
    const s = simulatePack(catalog, pack, count);
    return {
      gói: pack.id, "thu hồi TB (định giá)": pct(s.mean), "thu hồi TB (bán ngay)": pct(s.mean * catalog.settings.sellRatio),
      "trung vị": pct(s.median), "lần mở có lãi": pct(s.winRate), "lãi ≥ x2": pct(s.doubleRate), "top 0,1%": `x${s.p999.toFixed(1)}`
    };
  })
);
await pool.end();
