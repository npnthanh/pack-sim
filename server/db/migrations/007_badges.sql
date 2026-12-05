-- Cờ quốc gia và logo CLB (dùng ở màn ra mắt thẻ). Ảnh nằm trong SQL như ảnh cầu thủ.
ALTER TABLE nations ADD COLUMN flag_file VARCHAR(120) NULL COMMENT 'Tên file cờ trên Wikimedia Commons';
ALTER TABLE clubs ADD COLUMN logo_search VARCHAR(80) NULL COMMENT "Tìm logo trên TheSportsDB: tên tìm|tên đội hoặc id:mã|tên đội; NULL = tự vẽ huy hiệu";

CREATE TABLE badge_images (
  kind ENUM('flag','crest') NOT NULL,
  owner_id SMALLINT UNSIGNED NOT NULL,
  hash CHAR(16) NOT NULL,
  is_generated TINYINT(1) NOT NULL DEFAULT 0,
  data MEDIUMBLOB NOT NULL,
  PRIMARY KEY (kind, owner_id),
  KEY idx_badges_hash (hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

UPDATE nations SET flag_file = CASE code
  WHEN 'BRA' THEN 'Flag of Brazil.svg' WHEN 'ARG' THEN 'Flag of Argentina.svg' WHEN 'POR' THEN 'Flag of Portugal.svg'
  WHEN 'FRA' THEN 'Flag of France.svg' WHEN 'NED' THEN 'Flag of the Netherlands.svg' WHEN 'GER' THEN 'Flag of Germany.svg'
  WHEN 'ITA' THEN 'Flag of Italy.svg' WHEN 'HUN' THEN 'Flag of Hungary.svg' WHEN 'URS' THEN 'Flag of the Soviet Union.svg'
  WHEN 'NIR' THEN 'Flag of Northern Ireland (1953–1972).svg' WHEN 'ESP' THEN 'Flag of Spain.svg' WHEN 'ENG' THEN 'Flag of England.svg'
  WHEN 'SWE' THEN 'Flag of Sweden.svg' WHEN 'DEN' THEN 'Flag of Denmark.svg' WHEN 'CIV' THEN 'Flag of Côte d''Ivoire.svg'
  WHEN 'CMR' THEN 'Flag of Cameroon.svg' WHEN 'WAL' THEN 'Flag of Wales.svg' WHEN 'BEL' THEN 'Flag of Belgium.svg'
  WHEN 'CZE' THEN 'Flag of the Czech Republic.svg' WHEN 'SRB' THEN 'Flag of Serbia.svg' WHEN 'URU' THEN 'Flag of Uruguay.svg'
  WHEN 'KOR' THEN 'Flag of South Korea.svg' WHEN 'NOR' THEN 'Flag of Norway.svg' WHEN 'EGY' THEN 'Flag of Egypt.svg'
  WHEN 'POL' THEN 'Flag of Poland.svg' WHEN 'CRO' THEN 'Flag of Croatia.svg' WHEN 'NGA' THEN 'Flag of Nigeria.svg'
  WHEN 'GEO' THEN 'Flag of Georgia.svg' WHEN 'MAR' THEN 'Flag of Morocco.svg' WHEN 'SVN' THEN 'Flag of Slovenia.svg'
  WHEN 'TUR' THEN 'Flag of Turkey.svg' WHEN 'SEN' THEN 'Flag of Senegal.svg' WHEN 'ALG' THEN 'Flag of Algeria.svg'
  WHEN 'COL' THEN 'Flag of Colombia.svg' WHEN 'CAN' THEN 'Flag of Canada (Pantone).svg' WHEN 'ECU' THEN 'Flag of Ecuador.svg'
  WHEN 'GHA' THEN 'Flag of Ghana.svg' WHEN 'USA' THEN 'Flag of the United States.svg' WHEN 'NZL' THEN 'Flag of New Zealand.svg'
  WHEN 'SUI' THEN 'Flag of Switzerland.svg' WHEN 'GUI' THEN 'Flag of Guinea.svg' WHEN 'SCO' THEN 'Flag of Scotland.svg'
  WHEN 'RUS' THEN 'Flag of Russia.svg' WHEN 'GRE' THEN 'Flag of Greece.svg' WHEN 'BIH' THEN 'Flag of Bosnia and Herzegovina.svg'
  WHEN 'JPN' THEN 'Flag of Japan.svg' WHEN 'IRN' THEN 'Flag of Iran.svg' WHEN 'VIE' THEN 'Flag of Vietnam.svg'
END;

-- Tên tìm kiếm khớp cách TheSportsDB đặt tên. 'Icon' (huyền thoại) không có CLB: game tự vẽ huy hiệu.
UPDATE clubs SET logo_search = CASE name
  WHEN 'Icon' THEN NULL WHEN 'Man City' THEN 'Manchester City' WHEN 'Inter Milan' THEN 'Inter Milan'
  WHEN 'Atletico Madrid' THEN 'Atletico Madrid' WHEN 'Paris Saint-Germain' THEN 'id:133714|Paris Saint-Germain' WHEN 'Nottingham Forest' THEN 'id:133720|Nottingham Forest'
  WHEN 'Al Hilal' THEN 'Al Hilal Saudi|Al-Hilal' WHEN 'Al Ahli' THEN 'Al Ahli Jeddah|Al-Ahli' WHEN 'Al Ittihad' THEN 'id:136018|Al-Ittihad'
  WHEN 'Lille' THEN 'Lille OSC|Lille' WHEN 'FC Porto' THEN 'Porto' WHEN 'AC Milan' THEN 'AC Milan'
  WHEN 'AS Roma' THEN 'Roma' WHEN 'Wolves' THEN 'Wolverhampton Wanderers' WHEN 'Bournemouth' THEN 'Bournemouth'
  WHEN 'AS Monaco' THEN 'Monaco' WHEN 'Brighton' THEN 'Brighton and Hove Albion' WHEN 'LAFC' THEN 'Los Angeles FC'
  WHEN 'Công An Hà Nội' THEN 'Cong An Ha Noi' WHEN 'Thép Xanh Nam Định' THEN 'Nam Dinh'
  WHEN 'Becamex Bình Dương' THEN 'Becamex Binh Duong' WHEN 'Phù Đổng Ninh Bình' THEN 'Ninh Binh|Ninh Bình'
  WHEN 'Hà Nội FC' THEN 'Ha Noi' WHEN 'Trường Tươi Bình Phước' THEN 'Binh Phuoc'
  ELSE name END;
