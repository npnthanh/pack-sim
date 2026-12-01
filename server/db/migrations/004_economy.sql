-- Cân bằng kinh tế: mở pack lỗ là chính, thẻ hiếm mới gỡ lại vốn.
-- value_scale được hiệu chỉnh bằng mô phỏng (npm run sim) để mỗi gói thu hồi trung bình ~78% giá mua theo định giá thẻ.
ALTER TABLE packs ADD COLUMN value_scale DOUBLE NOT NULL DEFAULT 1;
ALTER TABLE user_states ADD COLUMN last_relief_at BIGINT UNSIGNED NOT NULL DEFAULT 0 AFTER last_manual_at;

UPDATE packs SET value_scale = CASE id
  WHEN 'rookie' THEN 0.2968 WHEN 'street' THEN 0.3656 WHEN 'derby' THEN 0.4288 WHEN 'gold' THEN 0.5035
  WHEN 'champions' THEN 0.5717 WHEN 'elite' THEN 0.58 WHEN 'legend' THEN 0.4186 WHEN 'dynasty' THEN 0.3035 ELSE 1 END;

UPDATE packs SET flair = 'Chỉ số cao, nhưng phần lớn lá vẫn dưới giá vốn. Cần một ngôi sao để có lãi.' WHERE id = 'elite';
UPDATE packs SET flair = 'Tầng giá cao cho tay chơi săn lớn: thua đau thường xuyên, trúng thì rất đậm.' WHERE id = 'legend';
UPDATE packs SET flair = 'Đắt nhất và liều nhất. Cơ hội chạm siêu phẩm cao nhất, cái giá phải trả cũng cao nhất.' WHERE id = 'dynasty';
UPDATE packs SET flair = 'Tỷ lệ khá hơn gói rẻ, 2 lá cuối là nơi dễ ra thẻ ngon nhất.' WHERE id = 'gold';

UPDATE rarities SET value_multiplier = CASE id
    WHEN 'Common' THEN 0.25 WHEN 'Rare' THEN 0.5 WHEN 'Elite' THEN 1.6 WHEN 'Icon' THEN 7 ELSE 20 END,
  ask_multiplier = CASE id
    WHEN 'Common' THEN 0.97 WHEN 'Rare' THEN 0.98 WHEN 'Elite' THEN 1 WHEN 'Icon' THEN 1.01 ELSE 1.02 END;

INSERT INTO game_settings (name, value) VALUES
  ('marketFee', 0.1), ('askMinRatio', 0.5), ('askMaxRatio', 1.05),
  ('offerMinPercent', 92), ('offerMaxPercent', 125),
  ('reliefAmount', 1000000), ('reliefCooldownMs', 600000);
UPDATE game_settings SET value = 0.72 WHERE name = 'listedSellRatio';

-- Lời mời cũ mang giá của nền kinh tế cũ; chợ tự sinh lại lời mời mới.
DELETE FROM market_offers;
-- Giá rao đã đặt trước đó được đưa về trong trần mới.
UPDATE user_cards SET ask_price = ROUND(value * 1.05, -3) WHERE listed = 1 AND ask_price > value * 1.05;
