import {
  AI_MARKET_SIZE,
  AUTO_MARKET_INTERVAL,
  PACK_SIZE,
  STORAGE_KEY,
  curatedPlayerPhotos,
  makePlayer,
  packs,
  players,
  rarityConfig,
  sellerNames
} from "../gameData";

export {
  AI_MARKET_SIZE,
  AUTO_MARKET_INTERVAL,
  PACK_SIZE,
  STORAGE_KEY,
  curatedPlayerPhotos,
  makePlayer,
  packs,
  players,
  rarityConfig,
  sellerNames
};

export const playerIndex = Object.fromEntries(players.map((player) => [player.name, player]));
export const rarityRank = { Common: 0, Rare: 1, Elite: 2, Icon: 3, Mythic: 4 };
export const MAX_LUCK_METER = 5;
export const SUPPLEMENTAL_PLAYER_CACHE_KEY = `${STORAGE_KEY}-supplemental-players-v3`;
export const SUPPLEMENTAL_PLAYER_CACHE_TTL = 1000 * 60 * 60 * 24 * 14;
export const PHOTO_BATCH_SIZE = 35;

export const PAGE_IDS = ["hub", "store", "arena", "collection", "market", "forge"];

export const supplementalLeagues = [
  { qid: "Q82595", name: "Bundesliga", minOverall: 73, maxOverall: 83, valueBoost: 0.03, pullBias: 1.5, fallbackNation: "Đức" },
  { qid: "Q13394", name: "Ligue 1", minOverall: 73, maxOverall: 83, valueBoost: 0.02, pullBias: 1.8, fallbackNation: "Pháp" },
  { qid: "Q9448", name: "Premier League", minOverall: 74, maxOverall: 84, valueBoost: 0.04, pullBias: 1.2, fallbackNation: "Anh" },
  { qid: "Q15804", name: "Serie A", minOverall: 73, maxOverall: 84, valueBoost: 0.03, pullBias: 1.5, fallbackNation: "Ý" },
  { qid: "Q324867", name: "La Liga", minOverall: 73, maxOverall: 84, valueBoost: 0.03, pullBias: 1.5, fallbackNation: "Tây Ban Nha" },
  { qid: "Q182994", name: "Primeira Liga", minOverall: 72, maxOverall: 82, valueBoost: 0.02, pullBias: 2.2, fallbackNation: "Bồ Đào Nha" },
  { qid: "Q485568", name: "Süper Lig", minOverall: 72, maxOverall: 82, valueBoost: 0.02, pullBias: 2.4, fallbackNation: "Thổ Nhĩ Kỳ" },
  { qid: "Q18543", name: "Major League Soccer", minOverall: 70, maxOverall: 80, valueBoost: 0.01, pullBias: 3.0, fallbackNation: "Mỹ" },
  { qid: "Q255633", name: "Saudi Pro League", minOverall: 71, maxOverall: 82, valueBoost: 0.02, pullBias: 2.5, fallbackNation: "Ả Rập Xê Út" },
  { qid: "Q216022", name: "Belgian Pro League", minOverall: 71, maxOverall: 81, valueBoost: 0.01, pullBias: 2.8, fallbackNation: "Bỉ" }
];

const leagueConfigById = Object.fromEntries(supplementalLeagues.map((league) => [league.qid, league]));
const clubNoiseTokens = new Set(["ac", "afc", "as", "cf", "cfc", "club", "clube", "fc", "fk", "kaa", "kv", "nk", "rsc", "sc", "sk", "sl", "ssc"]);

function normalizeClubName(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((token) => token && !clubNoiseTokens.has(token))
    .join(" ");
}

function buildClubMatcher(aliases) {
  const normalizedAliases = new Set(aliases.map((alias) => normalizeClubName(alias)).filter(Boolean));
  return (club) => normalizedAliases.has(normalizeClubName(club));
}

function escapeSparqlString(value) {
  return String(value || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

const eliteClubNames = [
  "Arsenal", "Aston Villa", "Atletico Madrid", "Bayer Leverkusen", "Bayern Munich",
  "Benfica", "SL Benfica", "Barcelona", "Borussia Dortmund", "Chelsea",
  "Club Brugge", "Club Brugge KV", "Fenerbahce", "Fenerbahce SK", "Fenerbahçe",
  "Galatasaray", "Galatasaray SK", "Genk", "KRC Genk", "Inter Milan",
  "FC Internazionale Milano", "Inter Miami", "Inter Miami CF", "Juventus",
  "LAFC", "Los Angeles FC", "LA Galaxy", "Los Angeles Galaxy", "Liverpool",
  "Manchester City", "Man City", "Manchester United", "Monaco", "AS Monaco",
  "Napoli", "Olympique de Marseille", "Olympique Marseille", "Paris Saint-Germain",
  "Paris Saint Germain", "PSG", "Porto", "FC Porto", "Real Madrid", "Roma",
  "AS Roma", "Sporting CP", "Sporting Clube de Portugal", "Tottenham Hotspur",
  "Union Saint-Gilloise", "Royale Union Saint-Gilloise", "Al Ahli", "Al Ahli Saudi",
  "Al Hilal", "Al Hilal SFC", "Al Ittihad", "Al Ittihad Club", "Al Nassr",
  "Al Nassr FC", "Anderlecht", "RSC Anderlecht", "Milan", "AC Milan"
];

const strongClubNames = [
  "Athletic Bilbao", "Atalanta", "Besiktas", "Besiktas JK", "Bologna", "Braga",
  "Brentford", "Brighton & Hove Albion", "Brighton", "Como", "Eintracht Frankfurt",
  "Everton", "Fiorentina", "Fulham", "Getafe", "Girona", "Lazio", "Leicester City",
  "Lens", "Lille", "Lyon", "Olympique Lyonnais", "Marseille", "Monza",
  "Newcastle United", "Nottingham Forest", "PSV Eindhoven", "Parma", "Portland Timbers",
  "Racing Genk", "RB Leipzig", "Real Betis", "Real Sociedad", "Real Valladolid",
  "Sevilla", "Stade Rennais", "Rennes", "Torino", "Trabzonspor", "Union Berlin",
  "Valencia", "Villarreal", "Wolfsburg", "West Ham United", "Crystal Palace"
];

export const isEliteClub = buildClubMatcher(eliteClubNames);
export const isStrongClub = buildClubMatcher(strongClubNames);

const supplementalLeaguePolicies = {
  Q82595: {
    mode: "trim",
    clubs: [
      { key: "heidenheim", aliases: ["Heidenheim", "1. FC Heidenheim"], queryFragments: ["heidenheim"] },
      { key: "augsburg", aliases: ["Augsburg", "FC Augsburg"], queryFragments: ["augsburg"] },
      { key: "mainz", aliases: ["Mainz", "Mainz 05", "1. FSV Mainz 05"], queryFragments: ["mainz"] },
      { key: "hoffenheim", aliases: ["Hoffenheim", "TSG Hoffenheim"], queryFragments: ["hoffenheim"] },
      { key: "union-berlin", aliases: ["Union Berlin", "1. FC Union Berlin"], queryFragments: ["union berlin"] }
    ]
  },
  Q13394: {
    mode: "trim",
    clubs: [
      { key: "angers", aliases: ["Angers", "Angers SCO"], queryFragments: ["angers"] },
      { key: "le-havre", aliases: ["Le Havre", "Le Havre AC"], queryFragments: ["le havre"] },
      { key: "auxerre", aliases: ["Auxerre", "AJ Auxerre"], queryFragments: ["auxerre"] },
      { key: "metz", aliases: ["Metz", "FC Metz"], queryFragments: ["metz"] },
      { key: "paris-fc", aliases: ["Paris FC"], queryFragments: ["paris fc"] }
    ]
  },
  Q9448: {
    mode: "trim",
    clubs: [
      { key: "bournemouth", aliases: ["Bournemouth", "AFC Bournemouth"], queryFragments: ["bournemouth"] },
      { key: "brentford", aliases: ["Brentford"], queryFragments: ["brentford"] },
      { key: "burnley", aliases: ["Burnley"], queryFragments: ["burnley"] },
      { key: "fulham", aliases: ["Fulham"], queryFragments: ["fulham"] },
      { key: "wolves", aliases: ["Wolverhampton Wanderers", "Wolves"], queryFragments: ["wolverhampton", "wolves"] }
    ]
  },
  Q15804: {
    mode: "trim",
    clubs: [
      { key: "cagliari", aliases: ["Cagliari"], queryFragments: ["cagliari"] },
      { key: "lecce", aliases: ["Lecce"], queryFragments: ["lecce"] },
      { key: "cremonese", aliases: ["Cremonese", "US Cremonese"], queryFragments: ["cremonese"] },
      { key: "verona", aliases: ["Hellas Verona", "Verona"], queryFragments: ["verona"] },
      { key: "pisa", aliases: ["Pisa", "Pisa SC"], queryFragments: ["pisa"] }
    ]
  },
  Q324867: {
    mode: "trim",
    clubs: [
      { key: "alaves", aliases: ["Alaves", "Deportivo Alaves"], queryFragments: ["alaves"] },
      { key: "elche", aliases: ["Elche", "Elche CF"], queryFragments: ["elche"] },
      { key: "getafe", aliases: ["Getafe", "Getafe CF"], queryFragments: ["getafe"] },
      { key: "levante", aliases: ["Levante", "Levante UD"], queryFragments: ["levante"] },
      { key: "oviedo", aliases: ["Real Oviedo", "Oviedo"], queryFragments: ["oviedo"] }
    ]
  },
  Q182994: {
    mode: "focus",
    maxPlayersPerClub: 4,
    clubs: [
      { key: "benfica", aliases: ["Benfica", "SL Benfica"], queryFragments: ["benfica"] },
      { key: "sporting", aliases: ["Sporting CP", "Sporting Clube de Portugal"], queryFragments: ["sporting"] },
      { key: "porto", aliases: ["Porto", "FC Porto"], queryFragments: ["porto"] }
    ]
  },
  Q485568: {
    mode: "focus",
    maxPlayersPerClub: 4,
    clubs: [
      { key: "galatasaray", aliases: ["Galatasaray", "Galatasaray SK"], queryFragments: ["galatasaray"] },
      { key: "fenerbahce", aliases: ["Fenerbahce", "Fenerbahce SK", "Fenerbahçe"], queryFragments: ["fenerbah"] },
      { key: "besiktas", aliases: ["Besiktas", "Besiktas JK"], queryFragments: ["besiktas"] }
    ]
  },
  Q18543: {
    mode: "focus",
    maxPlayersPerClub: 4,
    clubs: [
      { key: "inter-miami", aliases: ["Inter Miami", "Inter Miami CF"], queryFragments: ["inter miami"] },
      { key: "lafc", aliases: ["LAFC", "Los Angeles FC"], queryFragments: ["lafc", "los angeles fc"] },
      { key: "la-galaxy", aliases: ["LA Galaxy", "Los Angeles Galaxy"], queryFragments: ["la galaxy", "los angeles galaxy"] }
    ]
  },
  Q255633: {
    mode: "focus",
    maxPlayersPerClub: 4,
    clubs: [
      { key: "al-hilal", aliases: ["Al Hilal", "Al Hilal SFC"], queryFragments: ["al hilal", "al-hilal"] },
      { key: "al-nassr", aliases: ["Al Nassr", "Al Nassr FC"], queryFragments: ["al nassr", "al-nassr"] },
      { key: "al-ittihad", aliases: ["Al Ittihad", "Al Ittihad Club"], queryFragments: ["al ittihad", "al-ittihad"] }
    ]
  },
  Q216022: {
    mode: "focus",
    maxPlayersPerClub: 4,
    clubs: [
      { key: "club-brugge", aliases: ["Club Brugge", "Club Brugge KV"], queryFragments: ["club brugge"] },
      { key: "anderlecht", aliases: ["Anderlecht", "RSC Anderlecht"], queryFragments: ["anderlecht"] },
      { key: "union-sg", aliases: ["Union Saint-Gilloise", "Royale Union Saint-Gilloise"], queryFragments: ["saint-gilloise"] }
    ]
  }
};

const leagueClubPolicies = Object.fromEntries(
  Object.entries(supplementalLeaguePolicies).map(([leagueId, policy]) => [
    leagueId,
    {
      ...policy,
      clubs: policy.clubs.map((club) => ({
        ...club,
        matches: buildClubMatcher(club.aliases)
      }))
    }
  ])
);

const nationLabelMap = {
  "Algeria": "Algeria", "Argentina": "Argentina", "Austria": "Áo", "Belgium": "Bỉ",
  "Bosnia and Herzegovina": "Bosnia", "Brazil": "Brazil", "Cameroon": "Cameroon",
  "Canada": "Canada", "Colombia": "Colombia", "Croatia": "Croatia",
  "Czech Republic": "Séc", "Denmark": "Đan Mạch", "Egypt": "Ai Cập",
  "England": "Anh", "France": "Pháp", "Georgia": "Georgia", "Germany": "Đức",
  "Ghana": "Ghana", "Hungary": "Hungary", "Italy": "Ý", "Ivory Coast": "Bờ Biển Ngà",
  "Japan": "Nhật Bản", "Mali": "Mali", "Mexico": "Mexico", "Morocco": "Morocco",
  "Netherlands": "Hà Lan", "Nigeria": "Nigeria", "Norway": "Na Uy",
  "Poland": "Ba Lan", "Portugal": "Bồ Đào Nha", "Republic of Ireland": "Ireland",
  "Saudi Arabia": "Ả Rập Xê Út", "Scotland": "Scotland", "Senegal": "Senegal",
  "Serbia": "Serbia", "Slovenia": "Slovenia", "South Korea": "Hàn Quốc",
  "Spain": "Tây Ban Nha", "Sweden": "Thụy Điển", "Switzerland": "Thụy Sĩ",
  "Turkey": "Thổ Nhĩ Kỳ", "Ukraine": "Ukraine", "United States of America": "Mỹ",
  "Uruguay": "Uruguay", "Wales": "Wales"
};

export const fanFavoriteBoosts = {
  "Cristiano Ronaldo": 0.42, "Lionel Messi": 0.42, "Kylian Mbappe": 0.34,
  "Erling Haaland": 0.28, "Jude Bellingham": 0.22, "Vinicius Junior": 0.22,
  "Harry Kane": 0.18, "Mohamed Salah": 0.18, "Neymar Jr": 0.26,
  "Son Heung-min": 0.20, "Lamine Yamal": 0.22, "Bukayo Saka": 0.16,
  "Florian Wirtz": 0.16, "Phil Foden": 0.16, "Jamal Musiala": 0.16,
  "Cole Palmer": 0.15, "Martin Odegaard": 0.14, "Ronaldinho": 0.42,
  "Ronaldo Nazario": 0.45, "Zinedine Zidane": 0.40, "Paolo Maldini": 0.32,
  "Thierry Henry": 0.34, "Pele": 0.50, "Diego Maradona": 0.48,
  "Johan Cruyff": 0.40, "Kaka": 0.34, "Roberto Carlos": 0.28,
  "Cafu": 0.25, "Iker Casillas": 0.25, "Garrincha": 0.25,
  "George Best": 0.25, "Eusebio": 0.28, "Lev Yashin": 0.26,
  "David Beckham": 0.34, "Wayne Rooney": 0.28, "Zlatan Ibrahimovic": 0.30,
  "Franz Beckenbauer": 0.35, "Marco van Basten": 0.30, "Ruud Gullit": 0.32
};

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

export const craftRecipes = [
  { id: "common-rare", from: "Common", to: "Rare", need: 4, fee: 350000, text: "Hợp nhất 4 thẻ Thường thành 1 thẻ Hiếm chỉ số cao." },
  { id: "rare-elite", from: "Rare", to: "Elite", need: 4, fee: 1500000, text: "Hợp nhất 4 thẻ Hiếm thành 1 thẻ Tinh Anh." },
  { id: "elite-icon", from: "Elite", to: "Icon", need: 3, fee: 12000000, text: "Hợp nhất 3 thẻ Tinh Anh thành 1 siêu sao Biểu Tượng." },
  { id: "icon-mythic", from: "Icon", to: "Mythic", need: 4, fee: 85000000, text: "Hợp nhất 4 thẻ Biểu Tượng thành 1 siêu phẩm Thần Thoại." }
];

export const missionCatalog = [
  { id: "open-3", title: "Mở màn rực lửa", desc: "Mở 3 pack bất kỳ tại Cửa Hàng.", reward: 1000000, target: 3, metric: "openedCount", format: "number" },
  { id: "collect-18", title: "Kho thẻ đầu tiên", desc: "Sở hữu 18 thẻ trong Kho Thẻ CLB.", reward: 2500000, target: 18, metric: "cardsOwned", format: "number" },
  { id: "sell-6", title: "Nhà buôn sân cỏ", desc: "Bán thành công 6 thẻ cầu thủ.", reward: 5000000, target: 6, metric: "soldCount", format: "number" },
  { id: "elite-6", title: "Sưu tầm đẳng cấp", desc: "Giữ 6 thẻ từ bậc Tinh Anh trở lên.", reward: 18000000, target: 6, metric: "eliteOrBetter", format: "number" },
  { id: "icon-1", title: "Chạm tay vào biểu tượng", desc: "Sở hữu ít nhất 1 thẻ Icon hoặc Mythic.", reward: 45000000, target: 1, metric: "iconOrBetter", format: "number" },
  { id: "value-1m", title: "Bảo tàng bạc tỷ", desc: "Đưa tổng giá trị bộ sưu tập lên 1.000.000.000đ.", reward: 120000000, target: 1000000000, metric: "collectionValue", format: "currency" },
  { id: "craft-2", title: "Thợ rèn phù thủy", desc: "Luyện thành công 2 lần trong Lò Nâng Cấp.", reward: 9000000, target: 2, metric: "craftedCount", format: "number" }
];

export function formatMoney(value) {
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(value || 0);
}

export function formatCompactMoney(value) {
  const num = Number(value || 0);
  if (num >= 1000000000) {
    return `${(num / 1000000000).toFixed(2).replace(/\.00$/, "")} tỷ đ`;
  }
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1).replace(/\.0$/, "")} tr đ`;
  }
  return formatMoney(num);
}

export function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function createUid(prefix = "") {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

export function getSeededNumber(input, min, max) {
  const text = String(input || "");
  let hash = 0;
  for (const char of text) {
    hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  }
  return min + (hash % (max - min + 1));
}

export function getPositionCategory(position) {
  const pos = String(position || "").toUpperCase();
  if (pos === "GK") return "GK";
  if (["CB", "LB", "RB", "LWB", "RWB"].includes(pos)) return "DEF";
  if (["CDM", "CM", "CAM", "LM", "RM"].includes(pos)) return "MID";
  return "FWD";
}

// Compute 6 FUT-style attributes (PAC, SHO, PAS, DRI, DEF, PHY)
const positionStatProfiles = {
  ST:  { PAC: 2,  SHO: 4,  PAS: -6, DRI: 1,  DEF: -38, PHY: 0 },
  CF:  { PAC: 1,  SHO: 3,  PAS: 0,  DRI: 3,  DEF: -34, PHY: -3 },
  LW:  { PAC: 5,  SHO: 0,  PAS: 0,  DRI: 4,  DEF: -36, PHY: -8 },
  RW:  { PAC: 5,  SHO: 0,  PAS: 0,  DRI: 4,  DEF: -36, PHY: -8 },
  CAM: { PAC: -1, SHO: 0,  PAS: 4,  DRI: 4,  DEF: -24, PHY: -7 },
  CM:  { PAC: -4, SHO: -4, PAS: 3,  DRI: 1,  DEF: -6,  PHY: -2 },
  CDM: { PAC: -6, SHO: -10,PAS: 0,  DRI: -3, DEF: 3,   PHY: 4 },
  LB:  { PAC: 4,  SHO: -16,PAS: -2, DRI: 0,  DEF: 1,   PHY: -1 },
  RB:  { PAC: 4,  SHO: -16,PAS: -2, DRI: 0,  DEF: 1,   PHY: -1 },
  CB:  { PAC: -7, SHO: -28,PAS: -10,DRI: -10,DEF: 4,   PHY: 5 },
  GK:  { PAC: 1,  SHO: -2, PAS: 0,  DRI: 2,  DEF: -4,  PHY: 3 }
};

export function computeCardAttributes(card) {
  const ovr = clamp(Number(card?.rating || 75), 50, 99);
  const pos = String(card?.position || "CM").toUpperCase();
  const profile = positionStatProfiles[pos] || positionStatProfiles.CM;
  const keys = ["PAC", "SHO", "PAS", "DRI", "DEF", "PHY"];

  return keys.map((key) => {
    const jitter = getSeededNumber(`${card?.name || "P"}|${key}`, -2, 3);
    const raw = ovr + (profile[key] || 0) + jitter;
    return {
      label: key,
      value: clamp(raw, 32, 99)
    };
  });
}

// Compute player pull rarity tier label (so user can see how rare CR7, Messi, Zidane, Mbappe are)
export function getCardPullRateInfo(card) {
  const p = playerIndex[card?.name];
  const weight = p?.pullWeight ?? 5;
  if (weight <= 0.14) {
    return { label: "Cực Hiếm (GOAT <0.05%)", className: "pull-tier--goat" };
  }
  if (weight <= 0.48) {
    return { label: "Siêu Hiếm (<0.25%)", className: "pull-tier--super" };
  }
  if (weight <= 2.0) {
    return { label: "Hiếm (Siêu Sao ~1.2%)", className: "pull-tier--star" };
  }
  return { label: "Phổ Thông", className: "pull-tier--normal" };
}

function weightedRandom(weights) {
  const entries = Object.entries(weights);
  let roll = Math.random() * entries.reduce((sum, [, value]) => sum + value, 0);
  for (const [key, value] of entries) {
    roll -= value;
    if (roll <= 0) {
      return key;
    }
  }
  return entries[0][0];
}

function weightedPick(items, getWeight) {
  let roll = Math.random() * items.reduce((sum, item) => sum + Math.max(0.001, getWeight(item)), 0);
  for (const item of items) {
    roll -= Math.max(0.001, getWeight(item));
    if (roll <= 0) {
      return item;
    }
  }
  return items[items.length - 1];
}

// Strict Rarity-Gated Player Pools so GOATs & Superstars never appear as common fodder
function getRarityPool(rarity, pack) {
  if (rarity === "Mythic") {
    const pool = players.filter((p) => p.club === "Icon" || p.baseOverall >= 89);
    return pool.length ? pool : players;
  }

  if (rarity === "Icon") {
    const pool = players.filter((p) => p.club === "Icon" || p.baseOverall >= 87);
    return pool.length ? pool : players;
  }

  if (rarity === "Elite") {
    const maxAllowed = pack?.price >= 75000000 ? 92 : 89;
    const pool = players.filter(
      (p) => (p.club !== "Icon" && p.baseOverall >= 82 && p.baseOverall <= maxAllowed) || (p.club === "Icon" && p.baseOverall <= 91 && pack?.price >= 220000000)
    );
    return pool.length ? pool : players.filter((p) => p.club !== "Icon");
  }

  if (rarity === "Rare") {
    // Exclude GOATs (90+ OVR) and Icons from Rare cards
    const pool = players.filter((p) => p.club !== "Icon" && p.baseOverall <= 87);
    return pool.length ? pool : players.filter((p) => p.club !== "Icon");
  }

  // Common: Only regular non-Icon players up to 84 OVR
  const commonPool = players.filter((p) => p.club !== "Icon" && p.baseOverall <= 84);
  return commonPool.length ? commonPool : players.filter((p) => p.club !== "Icon");
}

export function buildSlotWeights(pack, slotIndex, luckMeter = 0) {
  const weights = { ...pack.rarityWeights };

  if (slotIndex <= 5) {
    weights.Common *= 1.65;
    weights.Rare *= 0.65;
    weights.Elite *= 0.25;
    weights.Icon *= 0.06;
    weights.Mythic *= 0.02;
  } else if (slotIndex <= 7) {
    weights.Common *= 1.2;
    weights.Rare *= 0.95;
    weights.Elite *= 0.52;
    weights.Icon *= 0.15;
    weights.Mythic *= 0.05;
  } else if (slotIndex === 8) {
    weights.Common *= 0.82;
    weights.Rare *= 1.15;
    weights.Elite *= 0.95;
    weights.Icon *= 0.36;
    weights.Mythic *= 0.12;
  } else {
    weights.Common *= 0.52;
    weights.Rare *= 1.18;
    weights.Elite *= 1.32;
    weights.Icon *= 0.68;
    weights.Mythic *= 0.25;
  }

  if (luckMeter > 0) {
    weights.Common *= Math.max(0.4, 1 - luckMeter * 0.08);
    weights.Rare *= 1 + luckMeter * 0.07;
    weights.Elite *= 1 + luckMeter * 0.18;
    weights.Icon *= 1 + luckMeter * 0.24;
    weights.Mythic *= 1 + luckMeter * 0.3;
  }

  if (luckMeter >= MAX_LUCK_METER && slotIndex === PACK_SIZE - 1) {
    return { Common: 0, Rare: 0, Elite: 62, Icon: 26, Mythic: 12 };
  }

  return weights;
}

export function roundMarketMoney(value) {
  if (value >= 100000000) {
    return Math.round(value / 100000) * 100000;
  }
  if (value >= 1000000) {
    return Math.round(value / 10000) * 10000;
  }
  return Math.round(value / 1000) * 1000;
}

export function getClubMarketModifier(club) {
  if (club === "Icon") return 0.52;
  if (isEliteClub(club)) return 0.22;
  if (isStrongClub(club)) return 0.1;
  return -0.1;
}

export function getPlayerMarketPower(player) {
  const overallBoost = clamp((player.baseOverall - 80) * 0.024, -0.08, 0.34);
  const valueFactorBoost = clamp((player.valueFactor - 1) * 0.85, 0, 0.95);
  const fanBoost = fanFavoriteBoosts[player.name] || 0;

  return clamp(0.64 + getClubMarketModifier(player.club) + overallBoost + valueFactorBoost + fanBoost, 0.42, 2.65);
}

export function buildCardValue(pack, player, rating, rarity) {
  const rarityMultiplier = { Common: 0.56, Rare: 0.9, Elite: 1.45, Icon: 2.28, Mythic: 3.4 }[rarity];
  const packEconomyBase = Math.pow(pack.price, 0.72) * 28;
  const ratingFactor = 0.88 + clamp(rating - pack.minOverall, 0, 25) * 0.036;
  const fameMultiplier = player ? getPlayerMarketPower(player) : 1;
  const packTierLift = 0.92 + pack.valueMultiplier * 0.12;
  const rawValue = packEconomyBase * ratingFactor * rarityMultiplier * fameMultiplier * packTierLift;

  return roundMarketMoney(rawValue);
}

export function createCard(pack, rarity, slotIndex) {
  const pool = getRarityPool(rarity, pack);
  const player = weightedPick(pool, (candidate) => {
    // Exponential rarity curve: lower pullWeight = dramatically harder to pull
    let weight = Math.pow(candidate.pullWeight || 4, 1.35);

    // Extra scarcity for GOATs (CR7, Messi, Mbappe, Zidane, R9, Pele, Maradona, Ronaldinho) in cheaper packs
    if (candidate.pullWeight <= 0.20 && pack.price < 75000000) {
      weight *= 0.22;
    } else if (candidate.pullWeight <= 0.20 && pack.price >= 550000000) {
      weight *= 1.85;
    }

    if (candidate.club === "Icon" && rarity === "Mythic" && slotIndex === PACK_SIZE - 1) {
      weight *= 1.25;
    }

    return Math.max(0.001, weight);
  });

  const rarityBonus = { Common: 0, Rare: 2, Elite: 4, Icon: 6, Mythic: 8 }[rarity];
  const ratingBase = rand(pack.minOverall, pack.maxOverall);
  const playerInfluence = Math.round((player.baseOverall - 83) * 0.52);
  const rating = clamp(ratingBase + playerInfluence + rarityBonus, pack.minOverall, 99);

  return {
    uid: createUid(),
    name: player.name,
    nation: player.nation,
    position: player.position,
    club: player.club,
    rating,
    rarity,
    serial: "#" + rand(1000, 9999),
    value: buildCardValue(pack, player, rating, rarity),
    askPrice: 0,
    packName: pack.name,
    aura: player.aura,
    face: player.face,
    listed: false
  };
}

export function createPackCards(pack, luckMeter = 0) {
  return Array.from({ length: pack.cardsPerPack }, (_, slotIndex) =>
    createCard(pack, weightedRandom(buildSlotWeights(pack, slotIndex, luckMeter)), slotIndex)
  );
}

export function hasJackpot(cards) {
  return cards.some((card) => rarityRank[card.rarity] >= rarityRank.Icon);
}

export function suggestAskPrice(card) {
  return roundMarketMoney(card.value * { Common: 0.94, Rare: 1.03, Elite: 1.09, Icon: 1.16, Mythic: 1.22 }[card.rarity]);
}

export function createAiOffer() {
  const marketPack = weightedPick(packs, (pack) => pack.marketWeight);
  const slotIndex = rand(0, PACK_SIZE - 1);
  const card = createCard(marketPack, weightedRandom(buildSlotWeights(marketPack, slotIndex)), slotIndex);
  return {
    ...card,
    uid: createUid("ai-"),
    seller: sellerNames[rand(0, sellerNames.length - 1)],
    askPrice: roundMarketMoney((card.value * rand(88, 118)) / 100)
  };
}

export function refillAiMarket(aiMarket) {
  const next = [...aiMarket];
  while (next.length < AI_MARKET_SIZE) {
    next.push(createAiOffer());
  }
  return next.slice(0, AI_MARKET_SIZE);
}

export function getAiBuyChance(card) {
  const priceRatio = (card.askPrice || card.value) / Math.max(1, card.value);
  const rarityBase = { Common: 0.38, Rare: 0.29, Elite: 0.19, Icon: 0.1, Mythic: 0.055 }[card.rarity];
  const valuePenalty = clamp(Math.log10(Math.max(1000, card.value)) * 0.055 - 0.23, 0, 0.24);
  const pricePenalty = clamp((priceRatio - 1) * 0.28, 0, 0.2);
  const discountBonus = clamp((1 - priceRatio) * 0.44, 0, 0.18);
  return clamp(rarityBase - valuePenalty - pricePenalty + discountBonus, 0.02, 0.72);
}

export function getDefaultGame() {
  return {
    money: 10000000,
    collection: [],
    selectedPackId: packs[0].id,
    message: "Chào mừng đến Đại Sảnh FC Pack Dynasty. Hãy chọn một gói thẻ và bắt đầu hành trình xây dựng CLB tỷ đô!",
    soldCount: 0,
    openedCount: 0,
    craftedCount: 0,
    luckMeter: 0,
    claimedMissionIds: [],
    opening: null,
    activeTab: "collection",
    activePage: "hub",
    aiMarket: refillAiMarket([]),
    marketDay: 1
  };
}

export function normalizeCard(card) {
  if (!card || typeof card !== "object") {
    return null;
  }

  let fixedName = String(card.name || "").trim();
  let fixedNation = String(card.nation || "");
  let fixedPosition = String(card.position || "ST");
  let fixedClub = String(card.club || "");
  let fixedFace = String(card.face || "??");

  // Auto-repair any legacy Wikidata Q-ID card (e.g. Q16127577) into a real star
  if (/^Q\d+$/i.test(fixedName) || !fixedName) {
    const replacement =
      fixedName.toUpperCase() === "Q16127577"
        ? playerIndex["Diego Forlan"] || players[0]
        : fixedName.toUpperCase() === "Q80638106"
          ? playerIndex["Ruud van Nistelrooy"] || players[1]
          : players.find((p) => p.position === fixedPosition) || playerIndex["Diego Forlan"] || players[0];

    if (replacement) {
      fixedName = replacement.name;
      fixedNation = replacement.nation;
      fixedPosition = replacement.position;
      fixedClub = replacement.club;
      fixedFace = replacement.face;
    }
  }

  return {
    uid: typeof card.uid === "string" ? card.uid : createUid(),
    name: fixedName,
    nation: fixedNation,
    position: fixedPosition,
    club: fixedClub,
    rating: Number(card.rating || 85),
    rarity: rarityConfig[card.rarity] ? card.rarity : "Common",
    serial: String(card.serial || "#" + rand(1000, 9999)),
    value: Number(card.value || 0),
    askPrice: Number(card.askPrice || 0),
    packName: String(card.packName || ""),
    aura: String(card.aura || "linear-gradient(135deg, #0d2b4e, #1a528a)"),
    face: fixedFace,
    listed: Boolean(card.listed),
    seller: card.seller ? String(card.seller) : undefined
  };
}

export function readStoredGame() {
  const base = getDefaultGame();

  if (typeof window === "undefined") {
    return base;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return base;
    }

    const data = JSON.parse(raw);
    const collection = Array.isArray(data.collection) ? data.collection.map(normalizeCard).filter(Boolean) : [];
    const aiMarket = Array.isArray(data.aiMarket) ? data.aiMarket.map(normalizeCard).filter(Boolean) : [];
    const opening =
      data.opening && Array.isArray(data.opening.cards)
        ? {
            packId: String(data.opening.packId || ""),
            packName: String(data.opening.packName || ""),
            packPrice: Number(data.opening.packPrice || packs.find((p) => p.id === data.opening.packId)?.price || 0),
            revealedCount: clamp(Number(data.opening.revealedCount || 0), 0, PACK_SIZE),
            featuredUid: String(data.opening.featuredUid || ""),
            cards: data.opening.cards.map(normalizeCard).filter(Boolean)
          }
        : null;

    const storedPage = PAGE_IDS.includes(data.activePage)
      ? data.activePage
      : opening && opening.revealedCount < opening.cards.length
        ? "arena"
        : "hub";

    return {
      ...base,
      money: Number.isFinite(Number(data.money)) ? Number(data.money) : base.money,
      collection,
      selectedPackId: typeof data.selectedPackId === "string" ? data.selectedPackId : base.selectedPackId,
      message: typeof data.message === "string" ? data.message : base.message,
      soldCount: Number(data.soldCount || 0),
      openedCount: Number(data.openedCount || 0),
      craftedCount: Number(data.craftedCount || 0),
      luckMeter: clamp(Number(data.luckMeter || 0), 0, MAX_LUCK_METER),
      claimedMissionIds: Array.isArray(data.claimedMissionIds) ? data.claimedMissionIds.map(String) : [],
      opening,
      activeTab: data.activeTab === "market" ? "market" : "collection",
      activePage: storedPage,
      aiMarket: refillAiMarket(aiMarket),
      marketDay: Number(data.marketDay || 1)
    };
  } catch {
    return base;
  }
}

export function openPackPure(prev, packId) {
  const pack = packs.find((item) => item.id === packId);
  if (!pack) {
    return prev;
  }

  if (prev.money < pack.price) {
    return { ...prev, message: "Bạn không đủ tiền để mua gói này." };
  }

  const currentLuck = clamp(Number(prev.luckMeter || 0), 0, MAX_LUCK_METER);
  const hotPack = currentLuck >= MAX_LUCK_METER;
  const cards = createPackCards(pack, currentLuck);
  const jackpot = hasJackpot(cards);
  const nextLuck = jackpot || hotPack ? 0 : currentLuck + 1;
  const message = jackpot
    ? `⚡ TÍN HIỆU WALKOUT! ${pack.name} đang chứa ít nhất một siêu sao Icon hoặc Mythic!`
    : hotPack
      ? `🔥 PACK NÓNG KÍCH HOẠT! ${pack.name} đảm bảo lá cuối cùng từ Tinh Anh trở lên.`
      : `${pack.name} đã sẵn sàng trên Sân Khấu. Đồng hồ may mắn hiện tại: ${nextLuck}/${MAX_LUCK_METER}.`;

  return {
    ...prev,
    money: prev.money - pack.price,
    selectedPackId: pack.id,
    openedCount: prev.openedCount + 1,
    luckMeter: nextLuck,
    activePage: "arena",
    opening: {
      packId: pack.id,
      packName: pack.name,
      packPrice: pack.price,
      cards,
      revealedCount: 0,
      featuredUid: ""
    },
    aiMarket: refillAiMarket(prev.aiMarket.slice(2)),
    message
  };
}

export function revealNextCardPure(prev) {
  if (!prev.opening || prev.opening.revealedCount >= prev.opening.cards.length) {
    return prev;
  }

  const nextCard = prev.opening.cards[prev.opening.revealedCount];
  const nextCount = prev.opening.revealedCount + 1;
  const isFinished = nextCount === prev.opening.cards.length;

  return {
    ...prev,
    collection: [nextCard, ...prev.collection],
    opening: { ...prev.opening, revealedCount: nextCount, featuredUid: nextCard.uid },
    message: isFinished
      ? `Lá cuối lộ diện: ${nextCard.name} (${nextCard.rating} OVR). Bạn đã mở xong toàn bộ pack!`
      : `Lật lá ${nextCount}/${prev.opening.cards.length}: ${nextCard.name} ${nextCard.rating} OVR - ${rarityConfig[nextCard.rarity].label}.`
  };
}

export function revealAllCardsPure(prev) {
  if (!prev.opening || prev.opening.revealedCount >= prev.opening.cards.length) {
    return prev;
  }

  const remaining = prev.opening.cards.slice(prev.opening.revealedCount);
  const reversedRemaining = [...remaining].reverse();
  const bestRemaining = [...remaining].sort(
    (a, b) => rarityRank[b.rarity] - rarityRank[a.rarity] || b.value - a.value || b.rating - a.rating
  )[0];

  return {
    ...prev,
    collection: [...reversedRemaining, ...prev.collection],
    opening: {
      ...prev.opening,
      revealedCount: prev.opening.cards.length,
      featuredUid: bestRemaining ? bestRemaining.uid : prev.opening.featuredUid
    },
    message: `Đã lật nhanh ${remaining.length} lá còn lại! Nổi bật nhất: ${bestRemaining.name} (${bestRemaining.rating} OVR).`
  };
}

export function toggleListPure(prev, uid) {
  const target = prev.collection.find((c) => c.uid === uid);
  if (!target) return prev;
  const nextListed = !target.listed;
  const nextAskPrice = nextListed ? suggestAskPrice(target) : 0;

  return {
    ...prev,
    collection: prev.collection.map((card) =>
      card.uid !== uid ? card : { ...card, listed: nextListed, askPrice: nextAskPrice }
    ),
    message: nextListed
      ? `Đã niêm yết ${target.name} lên Chợ AI với giá ${formatMoney(nextAskPrice)}.`
      : `Đã gỡ ${target.name} khỏi Chợ AI.`
  };
}

export function updateAskPricePure(prev, uid, nextAskPrice) {
  const target = prev.collection.find((c) => c.uid === uid);
  if (!target) return prev;
  const clampedPrice = roundMarketMoney(clamp(Number(nextAskPrice || target.value), target.value * 0.5, target.value * 1.6));

  return {
    ...prev,
    collection: prev.collection.map((card) =>
      card.uid !== uid ? card : { ...card, listed: true, askPrice: clampedPrice }
    ),
    message: `Đã cập nhật giá niêm yết ${target.name} thành ${formatMoney(clampedPrice)}.`
  };
}

export function sellCardPure(prev, uid) {
  const card = prev.collection.find((item) => item.uid === uid);
  if (!card) {
    return prev;
  }

  const salePrice = roundMarketMoney(card.value * 0.62);
  return {
    ...prev,
    money: prev.money + salePrice,
    collection: prev.collection.filter((item) => item.uid !== uid),
    soldCount: prev.soldCount + 1,
    message: `Đã bán trao tay ${card.name} và thu về ${formatMoney(salePrice)}.`
  };
}

export function quickSellListedPure(prev) {
  const listedCards = prev.collection.filter((card) => card.listed);
  if (!listedCards.length) {
    return { ...prev, message: "Hiện chưa có thẻ nào được đăng bán." };
  }

  const total = listedCards.reduce((sum, card) => sum + roundMarketMoney((card.askPrice || card.value) * 0.82), 0);
  return {
    ...prev,
    money: prev.money + total,
    soldCount: prev.soldCount + listedCards.length,
    collection: prev.collection.filter((card) => !card.listed),
    message: `Đã thanh lý nhanh ${listedCards.length} thẻ đang đăng bán, thu về ${formatMoney(total)}.`
  };
}

export function quickSellDuplicatesPure(prev) {
  const seenNames = new Set();
  const kept = [];
  const sold = [];

  const sorted = [...prev.collection].sort((a, b) => b.value - a.value || b.rating - a.rating);
  const keepUids = new Set();

  for (const card of sorted) {
    if (!seenNames.has(card.name) || card.listed || rarityRank[card.rarity] >= rarityRank.Elite) {
      seenNames.add(card.name);
      keepUids.add(card.uid);
    }
  }

  for (const card of prev.collection) {
    if (keepUids.has(card.uid)) {
      kept.push(card);
    } else {
      sold.push(card);
    }
  }

  if (!sold.length) {
    return { ...prev, message: "Không có thẻ Thường/Hiếm trùng lặp nào để bán nhanh." };
  }

  const total = sold.reduce((sum, card) => sum + roundMarketMoney(card.value * 0.68), 0);
  return {
    ...prev,
    money: prev.money + total,
    soldCount: prev.soldCount + sold.length,
    collection: kept,
    message: `Đã bán ${sold.length} thẻ trùng lặp (giữ lại bản mạnh nhất) và thu về ${formatMoney(total)}.`
  };
}

export function buyAiOfferPure(prev, uid) {
  const offer = prev.aiMarket.find((item) => item.uid === uid);
  if (!offer) {
    return prev;
  }

  if (prev.money < offer.askPrice) {
    return { ...prev, message: "Số dư không đủ để chiêu mộ cầu thủ này từ Chợ AI." };
  }

  return {
    ...prev,
    money: prev.money - offer.askPrice,
    aiMarket: refillAiMarket(prev.aiMarket.filter((item) => item.uid !== uid)),
    collection: [
      { ...offer, uid: createUid(), askPrice: 0, listed: false, seller: undefined, packName: "Chợ AI" },
      ...prev.collection
    ],
    message: `Chiêu mộ thành công ${offer.name} (${offer.rating} OVR) từ ${offer.seller} với giá ${formatMoney(offer.askPrice)}!`
  };
}

export function refreshAiMarketPure(prev) {
  return {
    ...prev,
    aiMarket: refillAiMarket(prev.aiMarket.slice(rand(3, 5))),
    marketDay: prev.marketDay + 1,
    message: "Sàn chuyển nhượng AI vừa cập nhật danh sách cầu thủ mới."
  };
}

export function runAiMarketTickPure(prev, silent) {
  const soldCards = [];
  const keptCards = [];

  for (const card of prev.collection) {
    if (!card.listed) {
      keptCards.push(card);
    } else if (Math.random() < getAiBuyChance(card)) {
      soldCards.push(card);
    } else {
      keptCards.push(card);
    }
  }

  if (!soldCards.length) {
    return {
      ...prev,
      collection: keptCards,
      marketDay: prev.marketDay + 1,
      aiMarket: refillAiMarket(prev.aiMarket.slice(rand(2, 3))),
      message: silent ? prev.message : "Các tuyển trạch viên AI đã dạo một vòng chợ nhưng chưa chốt thẻ nào của bạn."
    };
  }

  const total = soldCards.reduce((sum, card) => sum + (card.askPrice || card.value), 0);
  const bestSold = [...soldCards].sort((a, b) => (b.askPrice || b.value) - (a.askPrice || a.value))[0];
  return {
    ...prev,
    money: prev.money + total,
    soldCount: prev.soldCount + soldCards.length,
    collection: keptCards,
    marketDay: prev.marketDay + 1,
    aiMarket: refillAiMarket(prev.aiMarket.slice(rand(2, 3))),
    message: `💰 AI vừa chốt mua ${soldCards.length} thẻ (+${formatMoney(total)})! Đắt giá nhất: ${bestSold.name} (${formatMoney(bestSold.askPrice || bestSold.value)}).`
  };
}

export function setFeaturedCardPure(prev, uid) {
  if (!prev.opening || !prev.opening.cards.some((card) => card.uid === uid)) {
    return prev;
  }
  return { ...prev, opening: { ...prev.opening, featuredUid: uid } };
}

function getCraftSourcePack(targetRarity) {
  const idsByRarity = {
    Rare: ["street", "derby"],
    Elite: ["gold", "champions"],
    Icon: ["elite", "legend"],
    Mythic: ["legend", "dynasty"]
  };
  const pool = idsByRarity[targetRarity].map((id) => packs.find((pack) => pack.id === id)).filter(Boolean);
  return weightedPick(pool, (pack) => pack.marketWeight);
}

export function createCraftCard(targetRarity) {
  const pack = getCraftSourcePack(targetRarity);
  const baseCard = createCard(pack, targetRarity, PACK_SIZE - 1);
  const player = playerIndex[baseCard.name];
  const rating = clamp(baseCard.rating + (targetRarity === "Mythic" ? 2 : 1), pack.minOverall, 99);
  return {
    ...baseCard,
    uid: createUid("forge-"),
    rating,
    serial: "#F" + rand(1000, 9999),
    value: roundMarketMoney(buildCardValue(pack, player, rating, targetRarity) * 1.08),
    packName: "Lò Nâng Cấp"
  };
}

export function getCraftCandidates(collection, fromRarity, need) {
  return collection
    .filter((card) => !card.listed && card.rarity === fromRarity)
    .sort((a, b) => a.value - b.value || a.rating - b.rating)
    .slice(0, need);
}

export function craftUpgradePure(prev, recipeId) {
  const recipe = craftRecipes.find((item) => item.id === recipeId);
  if (!recipe) {
    return { nextState: prev, craftedCard: null };
  }

  if (prev.money < recipe.fee) {
    return {
      nextState: { ...prev, message: `Bạn cần ${formatMoney(recipe.fee)} để kích hoạt công thức rèn này.` },
      craftedCard: null
    };
  }

  const candidates = prev.collection
    .filter((card) => !card.listed && card.rarity === recipe.from)
    .sort((a, b) => a.value - b.value || a.rating - b.rating);

  if (candidates.length < recipe.need) {
    return {
      nextState: {
        ...prev,
        message: `Cần thêm ${recipe.need - candidates.length} thẻ ${rarityConfig[recipe.from].label} (không đăng bán) để rèn.`
      },
      craftedCard: null
    };
  }

  const consumed = new Set(candidates.slice(0, recipe.need).map((card) => card.uid));
  const craftedCard = createCraftCard(recipe.to);
  const nextState = {
    ...prev,
    money: prev.money - recipe.fee,
    craftedCount: Number(prev.craftedCount || 0) + 1,
    collection: [craftedCard, ...prev.collection.filter((card) => !consumed.has(card.uid))],
    message: `⚒️ Lò nâng cấp thành công: ${craftedCard.name} (${craftedCard.rating} OVR - ${rarityConfig[craftedCard.rarity].label})!`
  };

  return { nextState, craftedCard };
}

export function buildMissionSnapshot(game) {
  const rarityCounts = { Common: 0, Rare: 0, Elite: 0, Icon: 0, Mythic: 0 };
  for (const card of game.collection) {
    if (rarityCounts[card.rarity] !== undefined) {
      rarityCounts[card.rarity] += 1;
    }
  }
  return {
    openedCount: game.openedCount,
    cardsOwned: game.collection.length,
    soldCount: game.soldCount,
    craftedCount: Number(game.craftedCount || 0),
    collectionValue: game.collection.reduce((sum, card) => sum + card.value, 0),
    eliteOrBetter: rarityCounts.Elite + rarityCounts.Icon + rarityCounts.Mythic,
    iconOrBetter: rarityCounts.Icon + rarityCounts.Mythic,
    rarityCounts
  };
}

export function getMissionProgressText(mission, progress) {
  return mission.format === "currency"
    ? `${formatMoney(Math.min(progress, mission.target))} / ${formatMoney(mission.target)}`
    : `${Math.min(progress, mission.target)} / ${mission.target}`;
}

export function claimMissionPure(prev, missionId) {
  const mission = missionCatalog.find((item) => item.id === missionId);
  if (!mission) {
    return prev;
  }

  const claimedMissionIds = Array.isArray(prev.claimedMissionIds) ? prev.claimedMissionIds : [];
  if (claimedMissionIds.includes(missionId)) {
    return { ...prev, message: "Nhiệm vụ này đã được nhận thưởng rồi." };
  }

  const progress = buildMissionSnapshot(prev)[mission.metric] || 0;
  if (progress < mission.target) {
    return { ...prev, message: `Bạn chưa hoàn thành hợp đồng “${mission.title}”.` };
  }

  return {
    ...prev,
    money: prev.money + mission.reward,
    claimedMissionIds: [...claimedMissionIds, missionId],
    message: `🏆 Đã nhận thưởng ${formatMoney(mission.reward)} từ hợp đồng “${mission.title}”!`
  };
}

export function claimAllMissionsPure(prev) {
  const snapshot = buildMissionSnapshot(prev);
  const claimedSet = new Set(prev.claimedMissionIds || []);
  let totalReward = 0;
  const newlyClaimed = [];

  for (const mission of missionCatalog) {
    const progress = snapshot[mission.metric] || 0;
    if (progress >= mission.target && !claimedSet.has(mission.id)) {
      totalReward += mission.reward;
      newlyClaimed.push(mission.id);
    }
  }

  if (!newlyClaimed.length) {
    return prev;
  }

  return {
    ...prev,
    money: prev.money + totalReward,
    claimedMissionIds: [...claimedSet, ...newlyClaimed],
    message: `🏆 Đã nhận toàn bộ ${newlyClaimed.length} hợp đồng thưởng, thu về ${formatMoney(totalReward)}!`
  };
}

// SQL & Supplemental Player Pool Services
export function addPlayersToPool(extraPlayers) {
  let added = 0;
  for (const rawPlayer of extraPlayers) {
    if (!rawPlayer?.name || /^Q\d+$/i.test(String(rawPlayer.name).trim())) continue;
    const existing = playerIndex[rawPlayer.name];
    if (existing) {
      if (rawPlayer.photoUrl && !existing.photoUrl) {
        existing.photoUrl = rawPlayer.photoUrl;
      }
      continue;
    }
    const built = makePlayer(rawPlayer);
    players.push(built);
    playerIndex[built.name] = built;
    added += 1;
  }
  return added;
}

export function readSupplementalPlayerCache() {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(SUPPLEMENTAL_PLAYER_CACHE_KEY);
    } catch {
      // ignore
    }
  }
  return { players: [], isFresh: true };
}

export function writeSupplementalPlayerCache() {
  // Disabled external Wikidata cache to prevent raw Q-IDs without photos
}

function getAgeFromBirthDate(value) {
  if (!value) return null;
  const year = Number(String(value).slice(0, 4));
  if (!Number.isFinite(year)) return null;
  return new Date().getFullYear() - year;
}

function translateNationLabel(label, fallback = "Quốc tế") {
  return nationLabelMap[label] || label || fallback;
}

function chooseSidePosition(name, left, right) {
  return getSeededNumber(name, 0, 1) === 0 ? left : right;
}

function mapExternalPosition(rawPosition, name) {
  const value = String(rawPosition || "").toLowerCase();

  if (value.includes("goalkeeper")) return "GK";
  if (value.includes("centre-back") || value.includes("center-back") || value.includes("central defender")) return "CB";
  if (value.includes("left wing-back") || value.includes("left-back") || value.includes("left back")) return "LB";
  if (value.includes("right wing-back") || value.includes("right-back") || value.includes("right back")) return "RB";
  if (value.includes("defensive midfielder") || value.includes("holding midfielder")) return "CDM";
  if (value.includes("attacking midfielder") || value.includes("playmaker")) return "CAM";
  if (value.includes("left winger") || value.includes("left midfielder")) return "LW";
  if (value.includes("right winger") || value.includes("right midfielder")) return "RW";
  if (value.includes("winger")) return chooseSidePosition(name, "LW", "RW");
  if (value.includes("second striker")) return "CF";
  if (value.includes("centre-forward") || value.includes("center-forward")) return "CF";
  if (value.includes("striker") || value.includes("forward")) return "ST";
  if (value.includes("midfielder")) return "CM";
  if (value.includes("full-back") || value.includes("fullback")) return chooseSidePosition(name, "LB", "RB");
  if (value.includes("defender")) return "CB";

  return "CM";
}

function getLeagueClubPolicy(leagueId) {
  return leagueClubPolicies[leagueId] || null;
}

function getPolicyClubMatch(club, leagueId) {
  const policy = getLeagueClubPolicy(leagueId);
  return policy?.clubs.find((candidate) => candidate.matches(club)) || null;
}

function shouldKeepSupplementalClub(club, leagueId) {
  const policy = getLeagueClubPolicy(leagueId);
  if (!policy) return true;
  const matchedClub = getPolicyClubMatch(club, leagueId);
  return policy.mode === "focus" ? Boolean(matchedClub) : !matchedClub;
}

function getSupplementalPopularityScore(player) {
  return Number((getPlayerMarketPower(player) * 100 + player.baseOverall + player.valueFactor * 10).toFixed(2));
}

function trimFocusedLeaguePlayers(playerList) {
  const keptByClub = new Map();

  return playerList.filter((player) => {
    const policy = getLeagueClubPolicy(player.leagueId);
    if (!policy || policy.mode !== "focus") return true;

    const matchedClub = getPolicyClubMatch(player.club, player.leagueId);
    if (!matchedClub) return false;

    const clubKey = `${player.leagueId}:${matchedClub.key}`;
    const currentCount = keptByClub.get(clubKey) || 0;
    if (currentCount >= policy.maxPlayersPerClub) return false;

    keptByClub.set(clubKey, currentCount + 1);
    return true;
  });
}

function buildSupplementalLeagueClubFilter() {
  return Object.entries(leagueClubPolicies)
    .map(([leagueId, policy]) => {
      const checks = policy.clubs
        .flatMap((club) => club.queryFragments)
        .map((fragment) => `CONTAINS(LCASE(STR(?clubName)), "${escapeSparqlString(fragment.toLowerCase())}")`);

      if (!checks.length) return "";

      return policy.mode === "focus"
        ? `(?league = wd:${leagueId} && (${checks.join(" || ")}))`
        : `(?league = wd:${leagueId} && !(${checks.join(" || ")}))`;
    })
    .filter(Boolean)
    .join(" ||\n        ");
}

function getClubStrength(club) {
  if (isEliteClub(club)) return 2;
  if (isStrongClub(club)) return 1;
  return 0;
}

function buildSupplementalOverall({ name, club, leagueId, birthDate }) {
  const league = leagueConfigById[leagueId] || { minOverall: 70, maxOverall: 81 };
  const age = getAgeFromBirthDate(birthDate);
  const ageBonus = age == null ? 0 : age <= 19 ? -2 : age <= 22 ? -1 : age <= 29 ? 1 : age >= 34 ? -1 : 0;
  const clubBonus = getClubStrength(club);
  const seed = getSeededNumber(`${name}|${club}|${leagueId}`, league.minOverall, league.maxOverall);
  return clamp(seed + clubBonus + ageBonus, 68, 84);
}

function buildSupplementalPullWeight(baseOverall, leagueId) {
  const league = leagueConfigById[leagueId] || { pullBias: 2.0 };
  // Supplemental players are regular league players -> higher pullWeight (5.5 to 14.0) so they are common
  return clamp(Number((11.5 - (baseOverall - 70) * 0.35 + league.pullBias).toFixed(2)), 5.0, 14.5);
}

function buildSupplementalValueFactor(baseOverall, leagueId, club) {
  const league = leagueConfigById[leagueId] || { valueBoost: 0 };
  const clubBonus = isEliteClub(club) ? 0.04 : isStrongClub(club) ? 0.02 : 0;
  return clamp(Number((0.98 + (baseOverall - 70) * 0.011 + league.valueBoost + clubBonus).toFixed(2)), 0.96, 1.24);
}

function buildSupplementalPlayersFromBindings(bindings) {
  const mapped = new Map();

  for (const row of bindings) {
    const name = row.playerLabel?.value?.trim();
    const club = (row.clubName?.value || row.clubLabel?.value || "").trim();
    const leagueUri = row.league?.value || "";
    const leagueId = leagueUri.split("/").pop();
    const league = leagueConfigById[leagueId];

    if (!name || !club || !league || !shouldKeepSupplementalClub(club, leagueId) || mapped.has(name) || playerIndex[name]) {
      continue;
    }

    const position = mapExternalPosition(row.positions?.value || row.positionLabel?.value || "", name);
    const nation = translateNationLabel(row.nationLabel?.value, league.fallbackNation);
    const baseOverall = buildSupplementalOverall({ name, club, leagueId, birthDate: row.birthDate?.value });

    mapped.set(
      name,
      makePlayer({
        name,
        wikiTitle: row.playerLabel?.value || name,
        nation,
        position,
        club,
        leagueId,
        baseOverall,
        pullWeight: buildSupplementalPullWeight(baseOverall, leagueId),
        valueFactor: buildSupplementalValueFactor(baseOverall, leagueId, club)
      })
    );
  }

  return trimFocusedLeaguePlayers(
    [...mapped.values()].sort((a, b) => {
      const popularityGap = getSupplementalPopularityScore(b) - getSupplementalPopularityScore(a);
      return popularityGap || b.baseOverall - a.baseOverall || a.name.localeCompare(b.name);
    })
  );
}

export async function fetchSupplementalPlayers() {
  const leagueValues = supplementalLeagues.map((league) => `wd:${league.qid}`).join(" ");
  const leagueClubFilter = buildSupplementalLeagueClubFilter();
  const query = `
    PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
    SELECT ?player ?playerLabel ?clubName ?league ?leagueLabel
      (SAMPLE(?nationLabel) AS ?nationLabel)
      (GROUP_CONCAT(DISTINCT ?positionLabel; separator="|") AS ?positions)
      (SAMPLE(?birthDate) AS ?birthDate)
    WHERE {
      VALUES ?league { ${leagueValues} }
      ?club wdt:P118 ?league.
      ?club rdfs:label ?clubName.
      FILTER(LANG(?clubName) = "en")
      FILTER(
        ${leagueClubFilter}
      )
      ?player wdt:P31 wd:Q5;
              wdt:P106 wd:Q937857.
      ?player p:P54 ?clubStatement.
      ?clubStatement ps:P54 ?club.
      FILTER NOT EXISTS { ?clubStatement pq:P582 ?ended }
      OPTIONAL { ?player wdt:P27 ?nation. }
      OPTIONAL { ?player wdt:P413 ?position. }
      OPTIONAL { ?player wdt:P569 ?birthDate. }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
    }
    GROUP BY ?player ?playerLabel ?clubName ?league ?leagueLabel
  `;

  const response = await fetch(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`, {
    headers: { Accept: "application/sparql-results+json" }
  });

  if (!response.ok) {
    throw new Error(`Supplemental roster request failed with status ${response.status}`);
  }

  const payload = await response.json();
  return buildSupplementalPlayersFromBindings(payload.results?.bindings || []);
}

function chunkItems(items, size) {
  const chunks = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

// Fast Wikipedia pageimages API with automatic redirect & accent resolution + SQL pre-cached photo support
async function fetchPlayerPhotoBatch(playerNames) {
  const result = {};
  const needWikiQuery = [];

  for (const name of playerNames) {
    const p = playerIndex[name];
    if (p?.photoUrl) {
      result[name] = p.photoUrl;
    } else if (curatedPlayerPhotos[name]) {
      result[name] = curatedPlayerPhotos[name];
    } else if (p) {
      needWikiQuery.push(p);
    }
  }

  if (!needWikiQuery.length) {
    return result;
  }

  const namesByTitle = new Map();
  for (const player of needWikiQuery) {
    const title = String(player.wikiTitle || player.name || "").trim();
    if (!title) continue;
    if (!namesByTitle.has(title)) {
      namesByTitle.set(title, []);
    }
    namesByTitle.get(title).push(player.name);
  }

  const titlesParam = [...namesByTitle.keys()].join("|");
  const url = `https://en.wikipedia.org/w/api.php?action=query&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=600&format=json&origin=*&titles=${encodeURIComponent(
    titlesParam
  )}`;

  const response = await fetch(url);
  if (!response.ok) {
    return result;
  }

  const data = await response.json();
  const redirectLookup = new Map();
  for (const r of data.query?.redirects || []) {
    redirectLookup.set(r.to, r.from);
  }
  const normalizedLookup = new Map();
  for (const n of data.query?.normalized || []) {
    normalizedLookup.set(n.to, n.from);
  }

  const thumbByInputTitle = new Map();
  for (const page of Object.values(data.query?.pages || {})) {
    if (!page?.thumbnail?.source) continue;
    const finalTitle = page.title;
    thumbByInputTitle.set(finalTitle, page.thumbnail.source);

    const redirFrom = redirectLookup.get(finalTitle);
    if (redirFrom) {
      thumbByInputTitle.set(redirFrom, page.thumbnail.source);
      const normFrom = normalizedLookup.get(redirFrom);
      if (normFrom) thumbByInputTitle.set(normFrom, page.thumbnail.source);
    }
    const normDirect = normalizedLookup.get(finalTitle);
    if (normDirect) thumbByInputTitle.set(normDirect, page.thumbnail.source);
  }

  const newlyFoundForSql = {};
  for (const [inputTitle, names] of namesByTitle.entries()) {
    const foundUrl = thumbByInputTitle.get(inputTitle) || null;
    for (const name of names) {
      result[name] = foundUrl;
      if (foundUrl) {
        newlyFoundForSql[name] = foundUrl;
        if (playerIndex[name]) playerIndex[name].photoUrl = foundUrl;
      }
    }
  }

  if (Object.keys(newlyFoundForSql).length > 0) {
    fetch("/api/photos/cache", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photos: newlyFoundForSql })
    }).catch(() => {});
  }

  return result;
}

export async function fetchVisiblePlayerPhotos(playerNames) {
  const imageMap = {};
  const chunks = chunkItems(playerNames, PHOTO_BATCH_SIZE);

  for (const chunk of chunks) {
    Object.assign(imageMap, await fetchPlayerPhotoBatch(chunk));
  }

  return imageMap;
}
