// Đặt lại mật khẩu ngay trên máy chạy game. Dùng: npm run reset-password [tên đăng nhập]
import readline from "node:readline";
import { setPassword } from "../server/auth.js";
import { pool, query } from "../server/db/pool.js";

const users = await query("SELECT username, club_name FROM users ORDER BY id");
console.log("Tài khoản hiện có:");
for (const u of users) console.log(`  ${u.username} (${u.club_name})`);

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();
const write = rl._writeToOutput?.bind(rl);
async function ask(label, hidden = false) {
  process.stdout.write(label);
  if (write) rl._writeToOutput = hidden ? () => {} : write;
  const { value = "" } = await lines.next();
  if (hidden) process.stdout.write("\n");
  return value;
}

try {
  const username = (process.argv[2] || (await ask("Tên đăng nhập: "))).trim().toLowerCase();
  if (!users.some((u) => u.username === username)) throw new Error("Không có tài khoản này.");
  const password = await ask(`Mật khẩu mới cho ${username} (từ 8 ký tự, không hiện khi gõ): `, true);
  if ((await ask("Nhập lại: ", true)) !== password) throw new Error("Hai lần nhập không khớp, mật khẩu chưa đổi.");
  await setPassword(username, password);
  console.log("Đã đổi mật khẩu. Các phiên đăng nhập cũ đã bị thoát.");
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await pool.end();
}
