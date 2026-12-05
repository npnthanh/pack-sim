-- Thêm 100 cầu thủ: 30 huyền thoại, 70 cầu thủ đang thi đấu (gồm 8 tuyển thủ Việt Nam).
-- Ảnh, ảnh tách nền, cờ và logo: chạy npm run db:images, db:cutouts, db:badges sau khi migrate.

INSERT INTO nations (name, code, flag_file) VALUES
  ('Ukraine', 'UKR', 'Flag of Ukraine.svg'),
  ('Áo', 'AUT', 'Flag of Austria.svg'),
  ('Mexico', 'MEX', 'Flag of Mexico.svg'),
  ('Bulgaria', 'BUL', 'Flag of Bulgaria.svg');

INSERT INTO clubs (name, market_modifier, logo_search) VALUES
  ('Eintracht Frankfurt', 0.1, 'Eintracht Frankfurt'),
  ('Feyenoord', 0.1, 'Feyenoord'),
  ('Thể Công Viettel', -0.1, 'Viettel');

INSERT INTO players (name, wiki_title, nation_id, club_id, position, base_overall, pull_weight, value_factor, fan_boost, is_icon, face, aura, photo_position)
SELECT p.name, p.wiki, n.id, c.id, p.pos, p.ovr, p.pw, p.vf, p.fan, p.icon, p.face, p.aura, p.anchor
FROM (
  SELECT 'Alfredo Di Stefano' AS name, 'Alfredo Di Stéfano' AS wiki, 'Argentina' AS nation, 'Icon' AS club, 'CF' AS pos, 95 AS ovr, 0.11 AS pw, 2.02 AS vf, 0.25 AS fan, 1 AS icon, 'AD' AS face, 'linear-gradient(135deg, #2b1846, #572b87)' AS aura, 'center 10%' AS anchor UNION ALL
  SELECT 'Gerd Muller', 'Gerd Müller', 'Đức', 'Icon', 'ST', 94, 0.2, 1.81, 0.2, 1, 'GM', 'linear-gradient(135deg, #2b1846, #572b87)', 'center 10%' UNION ALL
  SELECT 'Michel Platini', 'Michel Platini', 'Pháp', 'Icon', 'CAM', 94, 0.21, 1.82, 0.25, 1, 'MP', 'linear-gradient(135deg, #2b1846, #572b87)', 'center 12%' UNION ALL
  SELECT 'Bobby Charlton', 'Bobby Charlton', 'Anh', 'Icon', 'CAM', 93, 0.28, 1.75, 0.18, 1, 'BC', 'linear-gradient(135deg, #1e1842, #3c3185)', 'center 12%' UNION ALL
  SELECT 'Romario', 'Romário', 'Brazil', 'Icon', 'ST', 93, 0.27, 1.74, 0.22, 1, 'R', 'linear-gradient(135deg, #1e1842, #3c3185)', 'center 10%' UNION ALL
  SELECT 'Zico', 'Zico (footballer)', 'Brazil', 'Icon', 'CAM', 93, 0.29, 1.76, 0.2, 1, 'Z', 'linear-gradient(135deg, #0e3836, #1a6b64)', 'center 12%' UNION ALL
  SELECT 'Fabio Cannavaro', 'Fabio Cannavaro', 'Ý', 'Icon', 'CB', 93, 0.29, 1.76, 0.18, 1, 'FC', 'linear-gradient(135deg, #0d3242, #1b6382)', 'center 12%' UNION ALL
  SELECT 'Bobby Moore', 'Bobby Moore', 'Anh', 'Icon', 'CB', 92, 0.35, 1.67, 0.15, 1, 'BM', 'linear-gradient(135deg, #382a10, #7a591c)', 'center 12%' UNION ALL
  SELECT 'Andriy Shevchenko', 'Andriy Shevchenko', 'Ukraine', 'Icon', 'ST', 92, 0.36, 1.68, 0.18, 1, 'AS', 'linear-gradient(135deg, #2b1846, #572b87)', 'center 10%' UNION ALL
  SELECT 'Pavel Nedved', 'Pavel Nedvěd', 'Séc', 'Icon', 'CM', 92, 0.34, 1.66, 0.15, 1, 'PN', 'linear-gradient(135deg, #0e3836, #1a6b64)', 'center 12%' UNION ALL
  SELECT 'Karl-Heinz Rummenigge', 'Karl-Heinz Rummenigge', 'Đức', 'Icon', 'ST', 91, 0.42, 1.61, 0.1, 1, 'KR', 'linear-gradient(135deg, #0d2b4e, #1a528a)', 'center 10%' UNION ALL
  SELECT 'Socrates', 'Sócrates', 'Brazil', 'Icon', 'CAM', 91, 0.41, 1.6, 0.15, 1, 'S', 'linear-gradient(135deg, #0d3242, #1b6382)', 'center 12%' UNION ALL
  SELECT 'Paolo Rossi', 'Paolo Rossi', 'Ý', 'Icon', 'ST', 91, 0.41, 1.6, 0.12, 1, 'PR', 'linear-gradient(135deg, #1e1842, #3c3185)', 'center 10%' UNION ALL
  SELECT 'Frank Rijkaard', 'Frank Rijkaard', 'Hà Lan', 'Icon', 'CDM', 91, 0.4, 1.59, 0.12, 1, 'FR', 'linear-gradient(135deg, #12243b, #294c7a)', 'center 12%' UNION ALL
  SELECT 'Michael Laudrup', 'Michael Laudrup', 'Đan Mạch', 'Icon', 'CAM', 91, 0.4, 1.59, 0.12, 1, 'ML', 'linear-gradient(135deg, #3f1d24, #7c2b38)', 'center 12%' UNION ALL
  SELECT 'Kenny Dalglish', 'Kenny Dalglish', 'Scotland', 'Icon', 'CF', 91, 0.42, 1.61, 0.12, 1, 'KD', 'linear-gradient(135deg, #0d2b4e, #1a528a)', 'center 10%' UNION ALL
  SELECT 'Sergio Aguero', 'Sergio Agüero', 'Argentina', 'Icon', 'ST', 91, 0.4, 1.59, 0.2, 1, 'SA', 'linear-gradient(135deg, #0d3242, #1b6382)', 'center 10%' UNION ALL
  SELECT 'Alan Shearer', 'Alan Shearer', 'Anh', 'Icon', 'ST', 91, 0.42, 1.61, 0.15, 1, 'AS', 'linear-gradient(135deg, #2b1846, #572b87)', 'center 10%' UNION ALL
  SELECT 'Hristo Stoichkov', 'Hristo Stoichkov', 'Bulgaria', 'Icon', 'LW', 91, 0.41, 1.6, 0.12, 1, 'HS', 'linear-gradient(135deg, #1e1842, #3c3185)', 'center 10%' UNION ALL
  SELECT 'Ronald Koeman', 'Ronald Koeman', 'Hà Lan', 'Icon', 'CB', 90, 0.46, 1.55, 0.1, 1, 'RK', 'linear-gradient(135deg, #12243b, #294c7a)', 'center 12%' UNION ALL
  SELECT 'Rui Costa', 'Rui Costa', 'Bồ Đào Nha', 'Icon', 'CAM', 90, 0.46, 1.55, 0.1, 1, 'RC', 'linear-gradient(135deg, #382a10, #7a591c)', 'center 12%' UNION ALL
  SELECT 'Xabi Alonso', 'Xabi Alonso', 'Tây Ban Nha', 'Icon', 'CM', 90, 0.46, 1.55, 0.15, 1, 'XA', 'linear-gradient(135deg, #0e3836, #1a6b64)', 'center 12%' UNION ALL
  SELECT 'Fernando Hierro', 'Fernando Hierro', 'Tây Ban Nha', 'Icon', 'CB', 90, 0.47, 1.56, 0.1, 1, 'FH', 'linear-gradient(135deg, #0d2b4e, #1a528a)', 'center 12%' UNION ALL
  SELECT 'Hernan Crespo', 'Hernán Crespo', 'Argentina', 'Icon', 'ST', 90, 0.46, 1.55, 0.1, 1, 'HC', 'linear-gradient(135deg, #0e3836, #1a6b64)', 'center 10%' UNION ALL
  SELECT 'Wesley Sneijder', 'Wesley Sneijder', 'Hà Lan', 'Icon', 'CAM', 90, 0.45, 1.54, 0.12, 1, 'WS', 'linear-gradient(135deg, #0d3242, #1b6382)', 'center 12%' UNION ALL
  SELECT 'Michael Ballack', 'Michael Ballack', 'Đức', 'Icon', 'CM', 90, 0.47, 1.56, 0.12, 1, 'MB', 'linear-gradient(135deg, #0d3242, #1b6382)', 'center 12%' UNION ALL
  SELECT 'Miroslav Klose', 'Miroslav Klose', 'Đức', 'Icon', 'ST', 90, 0.45, 1.54, 0.12, 1, 'MK', 'linear-gradient(135deg, #12243b, #294c7a)', 'center 10%' UNION ALL
  SELECT 'Michael Owen', 'Michael Owen', 'Anh', 'Icon', 'ST', 90, 0.47, 1.56, 0.15, 1, 'MO', 'linear-gradient(135deg, #1e1842, #3c3185)', 'center 10%' UNION ALL
  SELECT 'Deco', 'Deco', 'Bồ Đào Nha', 'Icon', 'CAM', 89, 0.47, 1.55, 0.08, 1, 'D', 'linear-gradient(135deg, #382a10, #7a591c)', 'center 12%' UNION ALL
  SELECT 'Ian Rush', 'Ian Rush', 'Wales', 'Icon', 'ST', 89, 0.48, 1.56, 0.08, 1, 'IR', 'linear-gradient(135deg, #3f1d24, #7c2b38)', 'center 10%' UNION ALL
  SELECT 'Joao Pedro', 'João Pedro (footballer, born 2001)', 'Brazil', 'Chelsea', 'ST', 83, 5.62, 1.03, 0, 0, 'JP', 'linear-gradient(135deg, #1e1842, #3c3185)', 'center 10%' UNION ALL
  SELECT 'Estevao', 'Estêvão (footballer, born 2007)', 'Brazil', 'Chelsea', 'RW', 80, 8.24, 1.07, 0, 0, 'E', 'linear-gradient(135deg, #0d3242, #1b6382)', 'center 10%' UNION ALL
  SELECT 'Liam Delap', 'Liam Delap', 'Anh', 'Chelsea', 'ST', 79, 8.56, 1.05, 0, 0, 'LD', 'linear-gradient(135deg, #0d2b4e, #1a528a)', 'center 10%' UNION ALL
  SELECT 'Marc Cucurella', 'Marc Cucurella', 'Tây Ban Nha', 'Chelsea', 'LB', 84, 5.01, 1.05, 0, 0, 'MC', 'linear-gradient(135deg, #0d3242, #1b6382)', 'center 12%' UNION ALL
  SELECT 'Levi Colwill', 'Levi Colwill', 'Anh', 'Chelsea', 'CB', 82, 6.61, 1.02, 0, 0, 'LC', 'linear-gradient(135deg, #0d2b4e, #1a528a)', 'center 12%' UNION ALL
  SELECT 'Hugo Ekitike', 'Hugo Ekitike', 'Pháp', 'Liverpool', 'ST', 84, 5.06, 1.05, 0, 0, 'HE', 'linear-gradient(135deg, #12243b, #294c7a)', 'center 10%' UNION ALL
  SELECT 'Milos Kerkez', 'Miloš Kerkez', 'Hungary', 'Liverpool', 'LB', 82, 6.81, 1.03, 0, 0, 'MK', 'linear-gradient(135deg, #0e3836, #1a6b64)', 'center 12%' UNION ALL
  SELECT 'Federico Chiesa', 'Federico Chiesa', 'Ý', 'Liverpool', 'RW', 79, 8.48, 1.04, 0, 0, 'FC', 'linear-gradient(135deg, #12243b, #294c7a)', 'center 10%' UNION ALL
  SELECT 'Andy Robertson', 'Andrew Robertson', 'Scotland', 'Liverpool', 'LB', 82, 6.41, 1.01, 0, 0, 'AR', 'linear-gradient(135deg, #382a10, #7a591c)', 'center 12%' UNION ALL
  SELECT 'Curtis Jones', 'Curtis Jones (footballer, born 2001)', 'Anh', 'Liverpool', 'CM', 80, 7.84, 1.05, 0, 0, 'CJ', 'linear-gradient(135deg, #2b1846, #572b87)', 'center 12%' UNION ALL
  SELECT 'Giorgi Mamardashvili', 'Giorgi Mamardashvili', 'Georgia', 'Liverpool', 'GK', 82, 6.81, 1.03, 0, 0, 'GM', 'linear-gradient(135deg, #12243b, #294c7a)', 'center 12%' UNION ALL
  SELECT 'Dean Huijsen', 'Dean Huijsen', 'Tây Ban Nha', 'Real Madrid', 'CB', 83, 5.62, 1.03, 0, 0, 'DH', 'linear-gradient(135deg, #2b1846, #572b87)', 'center 12%' UNION ALL
  SELECT 'Franco Mastantuono', 'Franco Mastantuono', 'Argentina', 'Real Madrid', 'RW', 78, 9.42, 1.05, 0, 0, 'FM', 'linear-gradient(135deg, #0d2b4e, #1a528a)', 'center 10%' UNION ALL
  SELECT 'Ferran Torres', 'Ferran Torres', 'Tây Ban Nha', 'Barcelona', 'ST', 82, 6.61, 1.02, 0, 0, 'FT', 'linear-gradient(135deg, #0d3242, #1b6382)', 'center 10%' UNION ALL
  SELECT 'Joan Garcia', 'Joan García (footballer)', 'Tây Ban Nha', 'Barcelona', 'GK', 82, 6.81, 1.03, 0, 0, 'JG', 'linear-gradient(135deg, #2b1846, #572b87)', 'center 12%' UNION ALL
  SELECT 'Serge Gnabry', 'Serge Gnabry', 'Đức', 'Bayern Munich', 'RW', 82, 6.68, 1.02, 0, 0, 'SG', 'linear-gradient(135deg, #3f1d24, #7c2b38)', 'center 10%' UNION ALL
  SELECT 'Konrad Laimer', 'Konrad Laimer', 'Áo', 'Bayern Munich', 'CM', 82, 6.54, 1.02, 0, 0, 'KL', 'linear-gradient(135deg, #3f1d24, #7c2b38)', 'center 12%' UNION ALL
  SELECT 'Leon Goretzka', 'Leon Goretzka', 'Đức', 'Bayern Munich', 'CM', 82, 6.54, 1.02, 0, 0, 'LG', 'linear-gradient(135deg, #0d3242, #1b6382)', 'center 12%' UNION ALL
  SELECT 'Hiroki Ito', 'Hiroki Itō (footballer, born 1999)', 'Nhật Bản', 'Bayern Munich', 'CB', 79, 8.48, 1.04, 0, 0, 'HI', 'linear-gradient(135deg, #2b1846, #572b87)', 'center 12%' UNION ALL
  SELECT 'Fabian Ruiz', 'Fabián Ruiz', 'Tây Ban Nha', 'Paris Saint-Germain', 'CM', 84, 5.16, 1.06, 0, 0, 'FR', 'linear-gradient(135deg, #0d3242, #1b6382)', 'center 12%' UNION ALL
  SELECT 'Goncalo Ramos', 'Gonçalo Ramos', 'Bồ Đào Nha', 'Paris Saint-Germain', 'ST', 80, 7.76, 1.05, 0, 0, 'GR', 'linear-gradient(135deg, #12243b, #294c7a)', 'center 10%' UNION ALL
  SELECT 'Lucas Chevalier', 'Lucas Chevalier', 'Pháp', 'Paris Saint-Germain', 'GK', 82, 6.54, 1.02, 0, 0, 'LC', 'linear-gradient(135deg, #12243b, #294c7a)', 'center 12%' UNION ALL
  SELECT 'Illia Zabarnyi', 'Illia Zabarnyi', 'Ukraine', 'Paris Saint-Germain', 'CB', 81, 7.33, 1.01, 0, 0, 'IZ', 'linear-gradient(135deg, #382a10, #7a591c)', 'center 12%' UNION ALL
  SELECT 'Matheus Nunes', 'Matheus Nunes', 'Bồ Đào Nha', 'Man City', 'RB', 81, 7.48, 1.02, 0, 0, 'MN', 'linear-gradient(135deg, #2b1846, #572b87)', 'center 12%' UNION ALL
  SELECT 'Noni Madueke', 'Noni Madueke', 'Anh', 'Arsenal', 'RW', 81, 7.19, 1.01, 0, 0, 'NM', 'linear-gradient(135deg, #2b1846, #572b87)', 'center 10%' UNION ALL
  SELECT 'Riccardo Calafiori', 'Riccardo Calafiori', 'Ý', 'Arsenal', 'CB', 81, 7.19, 1.01, 0, 0, 'RC', 'linear-gradient(135deg, #0e3836, #1a6b64)', 'center 12%' UNION ALL
  SELECT 'Leandro Trossard', 'Leandro Trossard', 'Bỉ', 'Arsenal', 'LW', 81, 7.19, 1.01, 0, 0, 'LT', 'linear-gradient(135deg, #0d2b4e, #1a528a)', 'center 10%' UNION ALL
  SELECT 'Gabriel Martinelli', 'Gabriel Martinelli', 'Brazil', 'Arsenal', 'LW', 82, 6.61, 1.02, 0, 0, 'GM', 'linear-gradient(135deg, #2b1846, #572b87)', 'center 10%' UNION ALL
  SELECT 'Ethan Nwaneri', 'Ethan Nwaneri', 'Anh', 'Arsenal', 'CAM', 78, 9.61, 1.06, 0, 0, 'EN', 'linear-gradient(135deg, #0e3836, #1a6b64)', 'center 12%' UNION ALL
  SELECT 'Leny Yoro', 'Leny Yoro', 'Pháp', 'Manchester United', 'CB', 79, 8.74, 1.05, 0, 0, 'LY', 'linear-gradient(135deg, #0d2b4e, #1a528a)', 'center 12%' UNION ALL
  SELECT 'Patrick Dorgu', 'Patrick Dorgu', 'Đan Mạch', 'Manchester United', 'LB', 78, 9.33, 1.05, 0, 0, 'PD', 'linear-gradient(135deg, #12243b, #294c7a)', 'center 12%' UNION ALL
  SELECT 'Manuel Ugarte', 'Manuel Ugarte (footballer)', 'Uruguay', 'Manchester United', 'CDM', 80, 8.16, 1.07, 0, 0, 'MU', 'linear-gradient(135deg, #0e3836, #1a6b64)', 'center 12%' UNION ALL
  SELECT 'Pedro Porro', 'Pedro Porro', 'Tây Ban Nha', 'Tottenham Hotspur', 'RB', 82, 6.68, 1.02, 0, 0, 'PP', 'linear-gradient(135deg, #1e1842, #3c3185)', 'center 12%' UNION ALL
  SELECT 'Guglielmo Vicario', 'Guglielmo Vicario', 'Ý', 'Tottenham Hotspur', 'GK', 82, 6.54, 1.02, 0, 0, 'GV', 'linear-gradient(135deg, #382a10, #7a591c)', 'center 12%' UNION ALL
  SELECT 'Joao Palhinha', 'João Palhinha', 'Bồ Đào Nha', 'Tottenham Hotspur', 'CDM', 82, 6.74, 1.03, 0, 0, 'JP', 'linear-gradient(135deg, #0d2b4e, #1a528a)', 'center 12%' UNION ALL
  SELECT 'Nick Woltemade', 'Nick Woltemade', 'Đức', 'Newcastle United', 'ST', 80, 7.76, 1.05, 0, 0, 'NW', 'linear-gradient(135deg, #0d3242, #1b6382)', 'center 10%' UNION ALL
  SELECT 'Sven Botman', 'Sven Botman', 'Hà Lan', 'Newcastle United', 'CB', 80, 8, 1.06, 0, 0, 'SB', 'linear-gradient(135deg, #12243b, #294c7a)', 'center 12%' UNION ALL
  SELECT 'Ezri Konsa', 'Ezri Konsa', 'Anh', 'Aston Villa', 'CB', 81, 7.41, 1.02, 0, 0, 'EK', 'linear-gradient(135deg, #0d3242, #1b6382)', 'center 12%' UNION ALL
  SELECT 'Boubacar Kamara', 'Boubacar Kamara', 'Pháp', 'Aston Villa', 'CDM', 82, 6.81, 1.03, 0, 0, 'BK', 'linear-gradient(135deg, #1e1842, #3c3185)', 'center 12%' UNION ALL
  SELECT 'Amadou Onana', 'Amadou Onana', 'Bỉ', 'Aston Villa', 'CDM', 81, 7.33, 1.01, 0, 0, 'AO', 'linear-gradient(135deg, #12243b, #294c7a)', 'center 12%' UNION ALL
  SELECT 'Daichi Kamada', 'Daichi Kamada', 'Nhật Bản', 'Crystal Palace', 'CM', 79, 8.56, 1.05, 0, 0, 'DK', 'linear-gradient(135deg, #0d2b4e, #1a528a)', 'center 12%' UNION ALL
  SELECT 'Francesco Acerbi', 'Francesco Acerbi', 'Ý', 'Inter Milan', 'CB', 80, 8.08, 1.06, 0, 0, 'FA', 'linear-gradient(135deg, #0e3836, #1a6b64)', 'center 12%' UNION ALL
  SELECT 'Piotr Zielinski', 'Piotr Zieliński', 'Ba Lan', 'Inter Milan', 'CM', 81, 7.48, 1.02, 0, 0, 'PZ', 'linear-gradient(135deg, #2b1846, #572b87)', 'center 12%' UNION ALL
  SELECT 'Youssouf Fofana', 'Youssouf Fofana (footballer, born 1999)', 'Pháp', 'AC Milan', 'CDM', 80, 8.16, 1.07, 0, 0, 'YF', 'linear-gradient(135deg, #0d2b4e, #1a528a)', 'center 12%' UNION ALL
  SELECT 'Santiago Gimenez', 'Santiago Giménez', 'Mexico', 'AC Milan', 'ST', 80, 8.16, 1.07, 0, 0, 'SG', 'linear-gradient(135deg, #12243b, #294c7a)', 'center 10%' UNION ALL
  SELECT 'Manuel Locatelli', 'Manuel Locatelli', 'Ý', 'Juventus', 'CDM', 81, 7.19, 1.01, 0, 0, 'ML', 'linear-gradient(135deg, #382a10, #7a591c)', 'center 12%' UNION ALL
  SELECT 'Andrea Cambiaso', 'Andrea Cambiaso', 'Ý', 'Juventus', 'LB', 80, 8.08, 1.06, 0, 0, 'AC', 'linear-gradient(135deg, #0e3836, #1a6b64)', 'center 12%' UNION ALL
  SELECT 'Francisco Conceicao', 'Francisco Conceição', 'Bồ Đào Nha', 'Juventus', 'RW', 80, 8.08, 1.06, 0, 0, 'FC', 'linear-gradient(135deg, #382a10, #7a591c)', 'center 10%' UNION ALL
  SELECT 'Alessandro Buongiorno', 'Alessandro Buongiorno', 'Ý', 'Napoli', 'CB', 81, 7.41, 1.02, 0, 0, 'AB', 'linear-gradient(135deg, #0d3242, #1b6382)', 'center 12%' UNION ALL
  SELECT 'Giovanni Di Lorenzo', 'Giovanni Di Lorenzo', 'Ý', 'Napoli', 'RB', 81, 7.26, 1.01, 0, 0, 'GD', 'linear-gradient(135deg, #0e3836, #1a6b64)', 'center 12%' UNION ALL
  SELECT 'Koke', 'Koke (footballer, born 1992)', 'Tây Ban Nha', 'Atletico Madrid', 'CM', 82, 6.54, 1.02, 0, 0, 'K', 'linear-gradient(135deg, #382a10, #7a591c)', 'center 12%' UNION ALL
  SELECT 'Giuliano Simeone', 'Giuliano Simeone', 'Argentina', 'Atletico Madrid', 'RW', 78, 9.14, 1.04, 0, 0, 'GS', 'linear-gradient(135deg, #1e1842, #3c3185)', 'center 10%' UNION ALL
  SELECT 'Robin Le Normand', 'Robin Le Normand', 'Tây Ban Nha', 'Atletico Madrid', 'CB', 81, 7.26, 1.01, 0, 0, 'RL', 'linear-gradient(135deg, #3f1d24, #7c2b38)', 'center 12%' UNION ALL
  SELECT 'Conor Gallagher', 'Conor Gallagher', 'Anh', 'Atletico Madrid', 'CM', 81, 7.48, 1.02, 0, 0, 'CG', 'linear-gradient(135deg, #2b1846, #572b87)', 'center 12%' UNION ALL
  SELECT 'Patrik Schick', 'Patrik Schick', 'Séc', 'Bayer Leverkusen', 'ST', 81, 7.19, 1.01, 0, 0, 'PS', 'linear-gradient(135deg, #2b1846, #572b87)', 'center 10%' UNION ALL
  SELECT 'Exequiel Palacios', 'Exequiel Palacios', 'Argentina', 'Bayer Leverkusen', 'CM', 81, 7.41, 1.02, 0, 0, 'EP', 'linear-gradient(135deg, #0d3242, #1b6382)', 'center 12%' UNION ALL
  SELECT 'Ritsu Doan', 'Ritsu Dōan', 'Nhật Bản', 'Eintracht Frankfurt', 'RW', 79, 8.48, 1.04, 0, 0, 'RD', 'linear-gradient(135deg, #0d2b4e, #1a528a)', 'center 10%' UNION ALL
  SELECT 'Hwang In-beom', 'Hwang In-beom', 'Hàn Quốc', 'Feyenoord', 'CM', 79, 8.74, 1.05, 0, 0, 'HI', 'linear-gradient(135deg, #3f1d24, #7c2b38)', 'center 12%' UNION ALL
  SELECT 'Francisco Trincao', 'Francisco Trincão', 'Bồ Đào Nha', 'Sporting CP', 'RW', 81, 7.48, 1.02, 0, 0, 'FT', 'linear-gradient(135deg, #2b1846, #572b87)', 'center 10%' UNION ALL
  SELECT 'Joao Felix', 'João Félix', 'Bồ Đào Nha', 'Al Nassr', 'CAM', 80, 8.16, 1.07, 0, 0, 'JF', 'linear-gradient(135deg, #2b1846, #572b87)', 'center 12%' UNION ALL
  SELECT 'Kingsley Coman', 'Kingsley Coman', 'Pháp', 'Al Nassr', 'LW', 81, 7.48, 1.02, 0, 0, 'KC', 'linear-gradient(135deg, #12243b, #294c7a)', 'center 10%' UNION ALL
  SELECT 'Inigo Martinez', 'Iñigo Martínez', 'Tây Ban Nha', 'Al Nassr', 'CB', 80, 8.08, 1.06, 0, 0, 'IM', 'linear-gradient(135deg, #0d2b4e, #1a528a)', 'center 12%' UNION ALL
  SELECT 'Nguyen Van Quyet', 'Nguyễn Văn Quyết', 'Việt Nam', 'Hà Nội FC', 'CF', 77, 9.94, 1.04, 0, 0, 'NV', 'linear-gradient(135deg, #0d2b4e, #1a528a)', 'center 10%' UNION ALL
  SELECT 'Nguyen Hai Long', 'Nguyễn Hai Long', 'Việt Nam', 'Hà Nội FC', 'CM', 76, 10.2, 1.03, 0, 0, 'NH', 'linear-gradient(135deg, #382a10, #7a591c)', 'center 12%' UNION ALL
  SELECT 'Do Duy Manh', 'Đỗ Duy Mạnh', 'Việt Nam', 'Hà Nội FC', 'CB', 75, 10.81, 1.04, 0, 0, 'DD', 'linear-gradient(135deg, #382a10, #7a591c)', 'center 12%' UNION ALL
  SELECT 'Bui Tien Dung', 'Bùi Tiến Dũng (footballer, born 1995)', 'Việt Nam', 'Công An Hà Nội', 'CB', 75, 10.39, 1.03, 0, 0, 'BT', 'linear-gradient(135deg, #2b1846, #572b87)', 'center 12%' UNION ALL
  SELECT 'Vu Van Thanh', 'Vũ Văn Thanh', 'Việt Nam', 'Công An Hà Nội', 'RB', 75, 10.39, 1.03, 0, 0, 'VV', 'linear-gradient(135deg, #1e1842, #3c3185)', 'center 12%' UNION ALL
  SELECT 'Nguyen Dinh Bac', 'Nguyễn Đình Bắc', 'Việt Nam', 'Công An Hà Nội', 'LW', 75, 10.81, 1.04, 0, 0, 'ND', 'linear-gradient(135deg, #0e3836, #1a6b64)', 'center 10%' UNION ALL
  SELECT 'Bui Hoang Viet Anh', 'Bùi Hoàng Việt Anh', 'Việt Nam', 'Công An Hà Nội', 'CB', 74, 10.8, 1.02, 0, 0, 'BH', 'linear-gradient(135deg, #1e1842, #3c3185)', 'center 12%' UNION ALL
  SELECT 'Khuat Van Khang', 'Khuất Văn Khang', 'Việt Nam', 'Thể Công Viettel', 'CM', 75, 10.61, 1.03, 0, 0, 'KV', 'linear-gradient(135deg, #1e1842, #3c3185)', 'center 12%'
) p
JOIN nations n ON n.name = p.nation
JOIN clubs c ON c.name = p.club;

-- Đã soát bằng mắt: ảnh Wikipedia của Bobby Moore là bức tượng ở Wembley, dùng ảnh chân dung năm 1966 thay thế.
UPDATE players SET photo_source_url = 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Bobby_Moore_en_1966.jpg' WHERE name = 'Bobby Moore';
-- Ảnh toàn thân, tách nền ra người quá nhỏ: giữ ảnh gốc.
UPDATE players SET image_style = 'photo' WHERE name = 'Khuat Van Khang';
