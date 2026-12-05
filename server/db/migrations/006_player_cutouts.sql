-- Ảnh cầu thủ kiểu game: tách nền, cắt đồng đều từ đầu đến ngực.
-- variant 'photo' giữ ảnh gốc để luôn quay lại được; 'cutout' là ảnh tách nền thô để chỉnh khung mà không phải tải lại.
ALTER TABLE player_images MODIFY variant ENUM('card','thumb','photo','cutout') NOT NULL;

-- auto: dùng ảnh tách nền nếu đạt chất lượng; cutout / photo: ép dùng một kiểu (sửa tay khi ảnh tự động chưa đẹp).
ALTER TABLE players
  ADD COLUMN image_style ENUM('auto','cutout','photo') NOT NULL DEFAULT 'auto',
  ADD COLUMN cutout_source_url VARCHAR(700) NULL COMMENT 'NULL: chưa tra cứu, rỗng: không có ảnh render sẵn';

-- Các ảnh đã biết là không phải chân dung, tách nền sẽ xấu.
UPDATE players SET image_style = 'photo' WHERE name IN ('Ferenc Puskas', 'Garrincha', 'Marco van Basten');
-- Đã soát bằng mắt: ảnh gốc là ảnh nhóm, mờ hoặc góc khó nên tách nền ra xấu.
UPDATE players SET image_style = 'photo' WHERE name IN (
  'Diego Forlan', 'Savinho', 'Matthijs de Ligt', 'Murillo', 'Jeremie Frimpong', 'Teun Koopmeiners', 'Samu Aghehowa'
);
-- Ảnh render trên TheSportsDB bị lỗi: tự tách nền từ ảnh gốc.
UPDATE players SET cutout_source_url = '' WHERE name = 'Nico Williams';
