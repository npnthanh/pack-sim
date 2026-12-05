-- Tăng thêm 1 điểm % tỷ lệ ra thẻ từ Tinh Anh trở lên ở mọi gói (lần 2, sau 005). Kiểm tra bằng: npm run sim
UPDATE pack_rarity_weights w JOIN (
  SELECT 'rookie' p, 6.464 e, 1.0859 i, 0.2069 m UNION ALL
  SELECT 'street', 8.1604, 1.4928, 0.2986 UNION ALL
  SELECT 'derby', 11.9643, 2.761, 0.6136 UNION ALL
  SELECT 'gold', 16.0397, 4.4857, 1.2233 UNION ALL
  SELECT 'champions', 19.1083, 7.3885, 2.8026 UNION ALL
  SELECT 'elite', 26.1999, 10.9562, 4.5254 UNION ALL
  SELECT 'legend', 30.3141, 22.4549, 11.2274 UNION ALL
  SELECT 'dynasty', 30.7232, 30.7232, 19.7507
) n ON n.p = w.pack_id
SET w.weight = CASE w.rarity_id WHEN 'Elite' THEN n.e WHEN 'Icon' THEN n.i WHEN 'Mythic' THEN n.m ELSE w.weight END
WHERE w.rarity_id IN ('Elite', 'Icon', 'Mythic');
