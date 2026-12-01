import crypto from "node:crypto";
import { promisify } from "node:util";
import { query, transaction } from "./db/pool.js";
import { HttpError } from "./http.js";

const scrypt = promisify(crypto.scrypt);
const SESSION_DAYS = 30;
export const SESSION_MAX_AGE = SESSION_DAYS * 86400000;

const hashPassword = async (password, salt) => scrypt(password, salt, 64);
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
const toUser = (r) => ({ id: r.id, username: r.username, clubName: r.club_name });

async function createSession(userId, conn) {
  const token = crypto.randomBytes(32).toString("hex");
  await query(
    "INSERT INTO user_sessions (token_hash, user_id, expires_at) VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL ? DAY)",
    [hashToken(token), userId, SESSION_DAYS], conn
  );
  return token;
}

const text = (value) => (typeof value === "string" ? value : "");

export async function register(game, body) {
  const username = text(body.username).trim().toLowerCase();
  const password = text(body.password);
  const clubName = text(body.clubName).trim().slice(0, 60) || `CLB ${username}`;
  if (!/^[a-z0-9_.-]{3,24}$/.test(username)) {
    throw new HttpError(400, "Tên đăng nhập phải từ 3–24 ký tự (chữ không dấu, số, _ . -).");
  }
  if (password.length < 8 || password.length > 200) throw new HttpError(400, "Mật khẩu phải có ít nhất 8 ký tự.");

  const salt = crypto.randomBytes(16).toString("hex");
  const hash = (await hashPassword(password, salt)).toString("hex");
  try {
    return await transaction(async (conn) => {
      const { insertId } = await query(
        "INSERT INTO users (username, club_name, password_hash, password_salt, created_at) VALUES (?,?,?,?,UTC_TIMESTAMP())",
        [username, clubName, hash, salt], conn
      );
      await game.createState(conn, insertId, clubName);
      return { token: await createSession(insertId, conn), user: { id: insertId, username, clubName } };
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") throw new HttpError(409, "Tên đăng nhập này đã tồn tại.");
    throw err;
  }
}

export async function login(body) {
  const username = text(body.username).trim().toLowerCase();
  const [row] = await query("SELECT * FROM users WHERE username = ?", [/^[a-z0-9_.-]{3,24}$/.test(username) ? username : ""]);
  // Luôn băm, kể cả khi tài khoản không tồn tại, để thời gian phản hồi không để lộ điều đó.
  const actual = await hashPassword(text(body.password).slice(0, 200), row?.password_salt || "0".repeat(32));
  const expected = Buffer.from(row?.password_hash || "0".repeat(128), "hex");
  if (!row || !crypto.timingSafeEqual(actual, expected)) throw new HttpError(401, "Sai tên đăng nhập hoặc mật khẩu.");
  await query("DELETE FROM user_sessions WHERE expires_at < UTC_TIMESTAMP()");
  return { token: await createSession(row.id), user: toUser(row) };
}

export async function findUser(token) {
  if (!/^[0-9a-f]{64}$/.test(token || "")) return null;
  const [row] = await query(
    `SELECT u.* FROM user_sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP()`,
    [hashToken(token)]
  );
  return row ? toUser(row) : null;
}

export async function logout(token) {
  if (token) await query("DELETE FROM user_sessions WHERE token_hash = ?", [hashToken(token)]);
}
