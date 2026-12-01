# Pack Sim – FC Pack Dynasty

Game mở gói thẻ cầu thủ: mở pack, sưu tập, rèn thẻ, mua bán ở chợ AI, điểm danh, album và bảng xếp hạng.

React + Vite ở giao diện, Node.js (Express) ở máy chủ, MySQL/MariaDB lưu toàn bộ dữ liệu: cầu thủ, ảnh, gói thẻ, tỷ lệ, nhiệm vụ, tài khoản, thẻ và giao dịch.

## Yêu cầu

- Node.js 22.12 trở lên
- MariaDB 10.4+ hoặc MySQL 8+ (XAMPP dùng được ngay)

## Cài đặt

1. Bật MySQL trong XAMPP Control Panel.
2. Chạy:

```bash
npm install
npm run setup
```

`setup` tạo database `pack_sim`, nạp dữ liệu và tải ảnh cầu thủ vào SQL. Lần đầu cần mạng và có thể mất 30–60 phút vì máy chủ ảnh giới hạn tốc độ. Chạy lại `npm run db:images` bất cứ lúc nào để tải tiếp phần còn thiếu, rồi khởi động lại game.

Nếu MySQL có mật khẩu hoặc dùng cổng khác, sao chép `.env.example` thành `.env` và sửa.

## Chạy

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy để phát triển, tự cập nhật giao diện |
| `npm run build` rồi `npm start` | Chạy bản hoàn chỉnh |
| `npm test` | Kiểm thử trên database riêng `pack_sim_test` (tự tạo, tự xóa) |
| `npm run sim` | Mô phỏng lời lỗ của từng gói, dùng khi chỉnh kinh tế trong SQL |
| `npm run reset-password` | Liệt kê tài khoản và đặt lại mật khẩu khi quên |

Mở <http://localhost:5173>.

## Cấu trúc

- `server/db/migrations`: schema và dữ liệu gốc. Muốn đổi cấu trúc thì thêm file `003_...sql`, không sửa file đã chạy.
- `server/game`: luật chơi. Mọi thao tác tiền và thẻ chạy trong transaction trên máy chủ.
- `shared/rules.js`: công thức dùng chung cho máy chủ và giao diện.
- `src`: giao diện.

Dữ liệu cầu thủ, gói thẻ và ảnh được nạp vào bộ nhớ khi khởi động; sửa trực tiếp trong SQL thì cần khởi động lại game.

## Sao lưu

```bash
mysqldump -u root --single-transaction pack_sim > backup.sql
```

File sao lưu chứa hash mật khẩu người chơi, không đưa lên git.
