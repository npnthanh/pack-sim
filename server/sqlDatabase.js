import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { players as seedPlayers } from "../src/gameData.js";

const DB_DIR = path.resolve(process.cwd(), "database");
const SQLITE_PATH = path.join(DB_DIR, "pack_dynasty.sqlite");
const SQL_DUMP_PATH = path.join(DB_DIR, "pack_dynasty.sql");

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const db = new DatabaseSync(SQLITE_PATH);

function sqlEscape(val) {
  if (val === null || val === undefined) return "NULL";
  if (typeof val === "number") return Number.isFinite(val) ? String(val) : "0";
  if (typeof val === "boolean") return val ? "1" : "0";
  return `'${String(val).replace(/'/g, "''")}'`;
}

function getPlayerTier(p) {
  if (p.club === "Icon" && p.baseOverall >= 95) return "GOAT_ICON";
  if (p.club === "Icon") return "ICON";
  if (p.baseOverall >= 90) return "SUPERSTAR";
  if (p.baseOverall >= 86) return "ELITE_STAR";
  return "REGULAR";
}

function initializeDatabase() {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      club_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS players (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      wiki_title TEXT NOT NULL,
      nation TEXT NOT NULL,
      position TEXT NOT NULL,
      club TEXT NOT NULL,
      base_overall INTEGER NOT NULL,
      pull_weight REAL NOT NULL,
      value_factor REAL NOT NULL,
      photo_url TEXT,
      photo_position TEXT NOT NULL,
      face TEXT NOT NULL,
      aura TEXT NOT NULL,
      tier TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_game_states (
      user_id INTEGER PRIMARY KEY,
      money INTEGER NOT NULL DEFAULT 10000000,
      selected_pack_id TEXT NOT NULL DEFAULT 'rookie',
      message TEXT NOT NULL DEFAULT '',
      sold_count INTEGER NOT NULL DEFAULT 0,
      opened_count INTEGER NOT NULL DEFAULT 0,
      crafted_count INTEGER NOT NULL DEFAULT 0,
      luck_meter INTEGER NOT NULL DEFAULT 0,
      claimed_missions_json TEXT NOT NULL DEFAULT '[]',
      opening_json TEXT,
      ai_market_json TEXT NOT NULL DEFAULT '[]',
      active_page TEXT NOT NULL DEFAULT 'hub',
      market_day INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_cards (
      uid TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      nation TEXT NOT NULL,
      position TEXT NOT NULL,
      club TEXT NOT NULL,
      rating INTEGER NOT NULL,
      rarity TEXT NOT NULL,
      serial TEXT NOT NULL,
      value INTEGER NOT NULL,
      ask_price INTEGER NOT NULL DEFAULT 0,
      pack_name TEXT NOT NULL DEFAULT '',
      aura TEXT NOT NULL DEFAULT '',
      face TEXT NOT NULL DEFAULT '',
      listed INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Upsert all seed players into SQL players table
  const upsertPlayer = db.prepare(`
    INSERT INTO players (
      name, wiki_title, nation, position, club, base_overall,
      pull_weight, value_factor, photo_url, photo_position, face, aura, tier
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(name) DO UPDATE SET
      wiki_title = excluded.wiki_title,
      nation = excluded.nation,
      position = excluded.position,
      club = excluded.club,
      base_overall = excluded.base_overall,
      pull_weight = excluded.pull_weight,
      value_factor = excluded.value_factor,
      photo_url = COALESCE(excluded.photo_url, players.photo_url),
      photo_position = excluded.photo_position,
      face = excluded.face,
      aura = excluded.aura,
      tier = excluded.tier
  `);

  db.exec("BEGIN");
  try {
    for (const p of seedPlayers) {
      upsertPlayer.run(
        p.name,
        p.wikiTitle || p.name,
        p.nation,
        p.position,
        p.club,
        p.baseOverall,
        p.pullWeight,
        p.valueFactor,
        p.photoUrl || null,
        p.photoPosition || "center 12%",
        p.face || "??",
        p.aura || "",
        getPlayerTier(p)
      );
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  exportSqlFile();
}

export function exportSqlFile() {
  const users = db.prepare("SELECT * FROM users ORDER BY id ASC").all();
  const playersRows = db.prepare("SELECT * FROM players ORDER BY base_overall DESC, pull_weight ASC, id ASC").all();
  const states = db.prepare("SELECT * FROM user_game_states ORDER BY user_id ASC").all();
  const cards = db.prepare("SELECT * FROM user_cards ORDER BY user_id ASC, sort_order ASC").all();

  const lines = [
    "-- ============================================================================",
    "-- FC PACK DYNASTY - RELATIONAL SQL DATABASE DUMP (pack_dynasty.sql)",
    `-- Generated At: ${new Date().toISOString()}`,
    `-- Total Players: ${playersRows.length} | Registered Users: ${users.length} | Owned Cards: ${cards.length}`,
    "-- ============================================================================",
    "",
    "BEGIN TRANSACTION;",
    "",
    "-- 1. BẢNG TÀI KHOẢN NGƯỜI CHƠI (USERS)",
    "CREATE TABLE IF NOT EXISTS users (",
    "  id INTEGER PRIMARY KEY AUTOINCREMENT,",
    "  username TEXT NOT NULL UNIQUE,",
    "  club_name TEXT NOT NULL,",
    "  password_hash TEXT NOT NULL,",
    "  password_salt TEXT NOT NULL,",
    "  created_at TEXT NOT NULL",
    ");",
    "",
    "-- 2. BẢNG PHIÊN ĐĂNG NHẬP (USER SESSIONS)",
    "CREATE TABLE IF NOT EXISTS user_sessions (",
    "  token TEXT PRIMARY KEY,",
    "  user_id INTEGER NOT NULL,",
    "  created_at TEXT NOT NULL,",
    "  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE",
    ");",
    "",
    "-- 3. BẢNG DỮ LIỆU CẦU THỦ & TỶ LỆ RƠI (PLAYERS POOL)",
    "CREATE TABLE IF NOT EXISTS players (",
    "  id INTEGER PRIMARY KEY AUTOINCREMENT,",
    "  name TEXT NOT NULL UNIQUE,",
    "  wiki_title TEXT NOT NULL,",
    "  nation TEXT NOT NULL,",
    "  position TEXT NOT NULL,",
    "  club TEXT NOT NULL,",
    "  base_overall INTEGER NOT NULL,",
    "  pull_weight REAL NOT NULL,",
    "  value_factor REAL NOT NULL,",
    "  photo_url TEXT,",
    "  photo_position TEXT NOT NULL,",
    "  face TEXT NOT NULL,",
    "  aura TEXT NOT NULL,",
    "  tier TEXT NOT NULL",
    ");",
    "",
    "-- 4. BẢNG TRẠNG THÁI GAME CỦA NGƯỜI CHƠI (USER GAME STATES)",
    "CREATE TABLE IF NOT EXISTS user_game_states (",
    "  user_id INTEGER PRIMARY KEY,",
    "  money INTEGER NOT NULL DEFAULT 10000000,",
    "  selected_pack_id TEXT NOT NULL DEFAULT 'rookie',",
    "  message TEXT NOT NULL DEFAULT '',",
    "  sold_count INTEGER NOT NULL DEFAULT 0,",
    "  opened_count INTEGER NOT NULL DEFAULT 0,",
    "  crafted_count INTEGER NOT NULL DEFAULT 0,",
    "  luck_meter INTEGER NOT NULL DEFAULT 0,",
    "  claimed_missions_json TEXT NOT NULL DEFAULT '[]',",
    "  opening_json TEXT,",
    "  ai_market_json TEXT NOT NULL DEFAULT '[]',",
    "  active_page TEXT NOT NULL DEFAULT 'hub',",
    "  market_day INTEGER NOT NULL DEFAULT 1,",
    "  updated_at TEXT NOT NULL,",
    "  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE",
    ");",
    "",
    "-- 5. BẢNG BỘ SƯU TẬP THẺ CỦA NGƯỜI CHƠI (USER CARDS)",
    "CREATE TABLE IF NOT EXISTS user_cards (",
    "  uid TEXT PRIMARY KEY,",
    "  user_id INTEGER NOT NULL,",
    "  name TEXT NOT NULL,",
    "  nation TEXT NOT NULL,",
    "  position TEXT NOT NULL,",
    "  club TEXT NOT NULL,",
    "  rating INTEGER NOT NULL,",
    "  rarity TEXT NOT NULL,",
    "  serial TEXT NOT NULL,",
    "  value INTEGER NOT NULL,",
    "  ask_price INTEGER NOT NULL DEFAULT 0,",
    "  pack_name TEXT NOT NULL DEFAULT '',",
    "  aura TEXT NOT NULL DEFAULT '',",
    "  face TEXT NOT NULL DEFAULT '',",
    "  listed INTEGER NOT NULL DEFAULT 0,",
    "  sort_order INTEGER NOT NULL DEFAULT 0,",
    "  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE",
    ");",
    "",
    "-- ============================================================================",
    "-- DỮ LIỆU CẦU THỦ (PLAYERS SEED & CACHE)",
    "-- ============================================================================"
  ];

  for (const p of playersRows) {
    lines.push(
      `INSERT OR REPLACE INTO players (id, name, wiki_title, nation, position, club, base_overall, pull_weight, value_factor, photo_url, photo_position, face, aura, tier) VALUES (${p.id}, ${sqlEscape(p.name)}, ${sqlEscape(p.wiki_title)}, ${sqlEscape(p.nation)}, ${sqlEscape(p.position)}, ${sqlEscape(p.club)}, ${p.base_overall}, ${p.pull_weight}, ${p.value_factor}, ${sqlEscape(p.photo_url)}, ${sqlEscape(p.photo_position)}, ${sqlEscape(p.face)}, ${sqlEscape(p.aura)}, ${sqlEscape(p.tier)});`
    );
  }

  if (users.length) {
    lines.push("", "-- ============================================================================", "-- DỮ LIỆU TÀI KHOẢN (USERS)", "-- ============================================================================");
    for (const u of users) {
      lines.push(
        `INSERT OR REPLACE INTO users (id, username, club_name, password_hash, password_salt, created_at) VALUES (${u.id}, ${sqlEscape(u.username)}, ${sqlEscape(u.club_name)}, ${sqlEscape(u.password_hash)}, ${sqlEscape(u.password_salt)}, ${sqlEscape(u.created_at)});`
      );
    }
  }

  if (states.length) {
    lines.push("", "-- ============================================================================", "-- DỮ LIỆU TRẠNG THÁI GAME (USER_GAME_STATES)", "-- ============================================================================");
    for (const s of states) {
      lines.push(
        `INSERT OR REPLACE INTO user_game_states (user_id, money, selected_pack_id, message, sold_count, opened_count, crafted_count, luck_meter, claimed_missions_json, opening_json, ai_market_json, active_page, market_day, updated_at) VALUES (${s.user_id}, ${s.money}, ${sqlEscape(s.selected_pack_id)}, ${sqlEscape(s.message)}, ${s.sold_count}, ${s.opened_count}, ${s.crafted_count}, ${s.luck_meter}, ${sqlEscape(s.claimed_missions_json)}, ${sqlEscape(s.opening_json)}, ${sqlEscape(s.ai_market_json)}, ${sqlEscape(s.active_page)}, ${s.market_day}, ${sqlEscape(s.updated_at)});`
      );
    }
  }

  if (cards.length) {
    lines.push("", "-- ============================================================================", "-- DỮ LIỆU THẺ CẦU THỦ SỞ HỮU (USER_CARDS)", "-- ============================================================================");
    for (const c of cards) {
      lines.push(
        `INSERT OR REPLACE INTO user_cards (uid, user_id, name, nation, position, club, rating, rarity, serial, value, ask_price, pack_name, aura, face, listed, sort_order) VALUES (${sqlEscape(c.uid)}, ${c.user_id}, ${sqlEscape(c.name)}, ${sqlEscape(c.nation)}, ${sqlEscape(c.position)}, ${sqlEscape(c.club)}, ${c.rating}, ${sqlEscape(c.rarity)}, ${sqlEscape(c.serial)}, ${c.value}, ${c.ask_price}, ${sqlEscape(c.pack_name)}, ${sqlEscape(c.aura)}, ${sqlEscape(c.face)}, ${c.listed}, ${c.sort_order});`
      );
    }
  }

  lines.push("", "COMMIT;", "");
  fs.writeFileSync(SQL_DUMP_PATH, lines.join("\n"), "utf8");
}

function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), String(salt), 64).toString("hex");
}

export function registerUser({ username, clubName, password, initialGame }) {
  const cleanUser = String(username || "").trim().toLowerCase();
  const cleanClub = String(clubName || "").trim() || `CLB ${cleanUser}`;

  if (!/^[a-z0-9_.-]{3,24}$/.test(cleanUser)) {
    throw new Error("Tên đăng nhập phải từ 3–24 ký tự (chữ thường, số, _, ., -).");
  }
  if (!password || String(password).length < 4) {
    throw new Error("Mật khẩu phải có ít nhất 4 ký tự.");
  }

  const existing = db.prepare("SELECT * FROM users WHERE username = ?").get(cleanUser);
  if (existing) {
    const checkHash = hashPassword(password, existing.password_salt);
    if (checkHash === existing.password_hash) {
      return loginUser({ username: cleanUser, password });
    }
    throw new Error("Tên đăng nhập này đã tồn tại. Vui lòng chọn tên khác hoặc đăng nhập.");
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const hash = hashPassword(password, salt);
  const now = new Date().toISOString();

  const result = db
    .prepare("INSERT INTO users (username, club_name, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(cleanUser, cleanClub, hash, salt, now);

  const userId = Number(result.lastInsertRowid);
  const token = crypto.randomBytes(28).toString("hex");
  db.prepare("INSERT INTO user_sessions (token, user_id, created_at) VALUES (?, ?, ?)").run(token, userId, now);

  if (initialGame && typeof initialGame === "object") {
    saveUserGameState(userId, initialGame);
  } else {
    db.prepare(`
      INSERT INTO user_game_states (
        user_id, money, selected_pack_id, message, sold_count, opened_count,
        crafted_count, luck_meter, claimed_missions_json, opening_json,
        ai_market_json, active_page, market_day, updated_at
      ) VALUES (?, 10000000, 'rookie', ?, 0, 0, 0, 0, '[]', NULL, '[]', 'hub', 1, ?)
    `).run(userId, `Chào mừng HLV ${cleanClub} gia nhập FC Pack Dynasty!`, now);
    exportSqlFile();
  }

  return {
    token,
    user: { id: userId, username: cleanUser, clubName: cleanClub, createdAt: now },
    game: loadUserGameState(userId)
  };
}

export function loginUser({ username, password }) {
  const cleanUser = String(username || "").trim().toLowerCase();
  const userRow = db.prepare("SELECT * FROM users WHERE username = ?").get(cleanUser);
  if (!userRow) {
    throw new Error("Tài khoản không tồn tại.");
  }

  const computedHash = hashPassword(password, userRow.password_salt);
  if (computedHash !== userRow.password_hash) {
    throw new Error("Mật khẩu không chính xác.");
  }

  const token = crypto.randomBytes(28).toString("hex");
  const now = new Date().toISOString();
  db.prepare("INSERT INTO user_sessions (token, user_id, created_at) VALUES (?, ?, ?)").run(token, userRow.id, now);

  return {
    token,
    user: {
      id: userRow.id,
      username: userRow.username,
      clubName: userRow.club_name,
      createdAt: userRow.created_at
    },
    game: loadUserGameState(userRow.id)
  };
}

export function getUserByToken(token) {
  if (!token) return null;
  const row = db
    .prepare(`
      SELECT u.id, u.username, u.club_name, u.created_at
      FROM user_sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token = ?
    `)
    .get(String(token));

  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    clubName: row.club_name,
    createdAt: row.created_at
  };
}

export function logoutToken(token) {
  if (!token) return;
  db.prepare("DELETE FROM user_sessions WHERE token = ?").run(String(token));
}

export function loadUserGameState(userId) {
  const stateRow = db.prepare("SELECT * FROM user_game_states WHERE user_id = ?").get(userId);
  if (!stateRow) return null;

  const cards = db
    .prepare("SELECT * FROM user_cards WHERE user_id = ? ORDER BY sort_order ASC")
    .all(userId)
    .map((c) => ({
      uid: c.uid,
      name: c.name,
      nation: c.nation,
      position: c.position,
      club: c.club,
      rating: c.rating,
      rarity: c.rarity,
      serial: c.serial,
      value: c.value,
      askPrice: c.ask_price,
      packName: c.pack_name,
      aura: c.aura,
      face: c.face,
      listed: Boolean(c.listed)
    }));

  return {
    money: stateRow.money,
    collection: cards,
    selectedPackId: stateRow.selected_pack_id,
    message: stateRow.message,
    soldCount: stateRow.sold_count,
    openedCount: stateRow.opened_count,
    craftedCount: stateRow.crafted_count,
    luckMeter: stateRow.luck_meter,
    claimedMissionIds: JSON.parse(stateRow.claimed_missions_json || "[]"),
    opening: stateRow.opening_json ? JSON.parse(stateRow.opening_json) : null,
    aiMarket: JSON.parse(stateRow.ai_market_json || "[]"),
    activePage: stateRow.active_page || "hub",
    marketDay: stateRow.market_day || 1
  };
}

export function saveUserGameState(userId, game) {
  const now = new Date().toISOString();
  db.exec("BEGIN");
  try {
    db.prepare(`
      INSERT INTO user_game_states (
        user_id, money, selected_pack_id, message, sold_count, opened_count,
        crafted_count, luck_meter, claimed_missions_json, opening_json,
        ai_market_json, active_page, market_day, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        money = excluded.money,
        selected_pack_id = excluded.selected_pack_id,
        message = excluded.message,
        sold_count = excluded.sold_count,
        opened_count = excluded.opened_count,
        crafted_count = excluded.crafted_count,
        luck_meter = excluded.luck_meter,
        claimed_missions_json = excluded.claimed_missions_json,
        opening_json = excluded.opening_json,
        ai_market_json = excluded.ai_market_json,
        active_page = excluded.active_page,
        market_day = excluded.market_day,
        updated_at = excluded.updated_at
    `).run(
      userId,
      Math.round(Number(game.money || 0)),
      String(game.selectedPackId || "rookie"),
      String(game.message || ""),
      Number(game.soldCount || 0),
      Number(game.openedCount || 0),
      Number(game.craftedCount || 0),
      Number(game.luckMeter || 0),
      JSON.stringify(Array.isArray(game.claimedMissionIds) ? game.claimedMissionIds : []),
      game.opening ? JSON.stringify(game.opening) : null,
      JSON.stringify(Array.isArray(game.aiMarket) ? game.aiMarket : []),
      String(game.activePage || "hub"),
      Number(game.marketDay || 1),
      now
    );

    db.prepare("DELETE FROM user_cards WHERE user_id = ?").run(userId);
    const insertCard = db.prepare(`
      INSERT OR REPLACE INTO user_cards (
        uid, user_id, name, nation, position, club, rating, rarity,
        serial, value, ask_price, pack_name, aura, face, listed, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const collection = Array.isArray(game.collection) ? game.collection : [];
    collection.forEach((card, index) => {
      insertCard.run(
        String(card.uid || `${userId}-${index}-${Date.now()}`),
        userId,
        String(card.name || ""),
        String(card.nation || ""),
        String(card.position || "CM"),
        String(card.club || ""),
        Number(card.rating || 75),
        String(card.rarity || "Common"),
        String(card.serial || "#1000"),
        Math.round(Number(card.value || 0)),
        Math.round(Number(card.askPrice || 0)),
        String(card.packName || ""),
        String(card.aura || ""),
        String(card.face || "??"),
        card.listed ? 1 : 0,
        index
      );
    });

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  exportSqlFile();
}

export function getAllSqlPlayers() {
  return db
    .prepare("SELECT * FROM players ORDER BY base_overall DESC, pull_weight ASC")
    .all()
    .map((row) => ({
      id: row.id,
      name: row.name,
      wikiTitle: row.wiki_title,
      nation: row.nation,
      position: row.position,
      club: row.club,
      baseOverall: row.base_overall,
      pullWeight: row.pull_weight,
      valueFactor: row.value_factor,
      photoUrl: row.photo_url,
      photoPosition: row.photo_position,
      face: row.face,
      aura: row.aura,
      tier: row.tier
    }));
}

export function cachePlayerPhotosInSql(photoMap) {
  if (!photoMap || typeof photoMap !== "object") return;
  const stmt = db.prepare("UPDATE players SET photo_url = ? WHERE name = ? AND (photo_url IS NULL OR photo_url = '')");
  db.exec("BEGIN");
  try {
    for (const [name, url] of Object.entries(photoMap)) {
      if (url && typeof url === "string") {
        stmt.run(url, name);
      }
    }
    db.exec("COMMIT");
  } catch {
    db.exec("ROLLBACK");
  }
}

export function getSqlDumpFilePath() {
  exportSqlFile();
  return SQL_DUMP_PATH;
}

initializeDatabase();

