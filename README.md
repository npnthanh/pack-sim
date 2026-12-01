# Player Pack Simulator Game

Game mở pack cầu thủ viết bằng `React + Vite`.

## Yêu cầu

- `Node.js` 18 trở lên
- `npm`

## Cách chạy local

1. Cài dependencies:

```bash
npm install
```

2. Chạy môi trường dev:

```bash
npm run dev
```

3. Mở trình duyệt theo địa chỉ Vite hiển thị trong terminal, thường là:

```text
http://localhost:5173
```

## Build production

```bash
npm run build
```

Sau khi build, file tĩnh sẽ nằm trong thư mục `dist/`.

## Lưu ý

- Save game được lưu trong `localStorage` của trình duyệt.
- Ở lần mở đầu tiên, game sẽ nạp thêm pool cầu thủ lớn từ các giải: Đức, Pháp, Anh, Ý, Tây Ban Nha, Bồ Đào Nha, Thổ Nhĩ Kỳ, MLS, Ả Rập và Bỉ.
- Ảnh cầu thủ được tải động từ Wikipedia khi thẻ xuất hiện trên màn hình.
- Nếu mất mạng, game vẫn chạy với pool cầu thủ nền đã có sẵn trong project.
