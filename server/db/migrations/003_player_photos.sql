-- Ảnh đúng người cho 2 cầu thủ còn thiếu (Văn Toàn: Commons, Nguyen Van Toan in 2017.png).
UPDATE players SET photo_source_url = 'https://r2.thesportsdb.com/images/media/player/cutout/2fzbko1787727919.png' WHERE name = 'Jamie Gittens';
UPDATE players SET photo_source_url = 'https://upload.wikimedia.org/wikipedia/commons/7/75/Nguyen_Van_Toan_in_2017.png' WHERE name = 'Nguyen Van Toan';
