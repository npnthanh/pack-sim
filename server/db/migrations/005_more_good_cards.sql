-- Tăng 1 điểm % tỷ lệ ra thẻ từ Tinh Anh trở lên ở mọi gói (lấy bớt từ thẻ Thường).
-- Tỷ lệ giữa Tinh Anh / Biểu Tượng / Thần Thoại giữ nguyên. Kiểm tra bằng: npm run sim
UPDATE pack_rarity_weights w JOIN (
  SELECT 'rookie' p, 4.431 e, 0.7444 i, 0.1418 m UNION ALL
  SELECT 'street', 6.0865, 1.1134, 0.2227 UNION ALL
  SELECT 'derby', 9.8411, 2.271, 0.5047 UNION ALL
  SELECT 'gold', 13.8774, 3.881, 1.0584 UNION ALL
  SELECT 'champions', 17.0206, 6.5813, 2.4964 UNION ALL
  SELECT 'elite', 24.0189, 10.0442, 4.1487 UNION ALL
  SELECT 'legend', 28.5852, 21.1742, 10.5871 UNION ALL
  SELECT 'dynasty', 29.3998, 29.3998, 18.8999
) n ON n.p = w.pack_id
SET w.weight = CASE w.rarity_id WHEN 'Elite' THEN n.e WHEN 'Icon' THEN n.i WHEN 'Mythic' THEN n.m ELSE w.weight END
WHERE w.rarity_id IN ('Elite', 'Icon', 'Mythic');
