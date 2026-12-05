// Tìm ảnh render đã tách nền (cutout) của cầu thủ trên TheSportsDB.
// Chỉ nhận khi tên khớp hoàn toàn và quốc tịch khớp: tìm "Pedri" từng ra nhầm "Pedrinho".
const NATION_EN = {
  "Ai Cập": ["Egypt"], "Anh": ["England"], "Ba Lan": ["Poland"], "Bosnia": ["Bosnia and Herzegovina", "Bosnia-Herzegovina"],
  "Bắc Ireland": ["Northern Ireland"], "Bỉ": ["Belgium"], "Bồ Đào Nha": ["Portugal"], "Bờ Biển Ngà": ["Ivory Coast", "Côte d'Ivoire", "Cote d'Ivoire"],
  "Hy Lạp": ["Greece"], "Hà Lan": ["Netherlands", "Holland"], "Hàn Quốc": ["South Korea", "Korea Republic"],
  "Liên Xô": ["Soviet Union", "USSR", "Russia", "Ukraine"], "Mỹ": ["USA", "United States"], "Na Uy": ["Norway"], "Nga": ["Russia"],
  "Nhật Bản": ["Japan"], "Pháp": ["France"], "Séc": ["Czech Republic", "Czechia"], "Thổ Nhĩ Kỳ": ["Turkey", "Türkiye"],
  "Thụy Sĩ": ["Switzerland"], "Thụy Điển": ["Sweden"], "Tây Ban Nha": ["Spain"], "Việt Nam": ["Vietnam"], "Ý": ["Italy"],
  "Đan Mạch": ["Denmark"], "Đức": ["Germany", "West Germany"]
};

export const normalizeName = (value) =>
  String(value || "")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[øØ]/g, "o").replace(/[đĐ]/g, "d").replace(/[łŁ]/g, "l").replace(/ı/g, "i").replace(/ß/g, "ss")
    .toLowerCase().replace(/\(.*?\)/g, " ").replace(/[^a-z0-9]+/g, " ").trim();

const tokens = (value) => normalizeName(value).split(" ").filter(Boolean).sort().join(" ");

export async function findCutout(player, get) {
  const accepted = new Set([player.nation, ...(NATION_EN[player.nation] || [])].map(normalizeName));
  const names = new Set([player.name, player.wiki_title].map(tokens));
  for (const query of new Set([player.name, player.wiki_title.replace(/\s*\(.*\)/, "")])) {
    const res = await get(`https://www.thesportsdb.com/api/v1/json/123/searchplayers.php?p=${encodeURIComponent(query.replace(/ /g, "_"))}`);
    const list = (await res.json()).player || [];
    const match = list.find((p) =>
      p.strSport === "Soccer" && p.strCutout && names.has(tokens(p.strPlayer)) && accepted.has(normalizeName(p.strNationality))
    );
    if (match) return { url: match.strCutout, id: match.idPlayer, name: match.strPlayer };
  }
  return null;
}
