-- 0022_screening_instruments.sql
-- Additive seed for BAT-23, DASS-42, HAM-A, and SRQ-20.
-- Additive only: new column, new table, and inserts. Existing rows are left untouched.

ALTER TABLE master_tests
  ADD COLUMN IF NOT EXISTS administration_mode VARCHAR(20) NOT NULL DEFAULT 'self';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'master_tests_administration_mode_check'
  ) THEN
    ALTER TABLE master_tests
      ADD CONSTRAINT master_tests_administration_mode_check
      CHECK (administration_mode IN ('self', 'clinician'));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS screening_alerts (
  id BIGSERIAL PRIMARY KEY,
  participant_id BIGINT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  campaign_id BIGINT REFERENCES campaigns(id) ON DELETE SET NULL,
  test_code VARCHAR(50) NOT NULL,
  flag_code VARCHAR(50) NOT NULL,
  item_number INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMPTZ,
  last_attempt_at TIMESTAMPTZ,
  last_error TEXT,
  CONSTRAINT screening_alerts_flag_check CHECK (flag_code IN ('critical_self_harm')),
  CONSTRAINT screening_alerts_participant_flag_uq UNIQUE (participant_id, flag_code)
);

CREATE INDEX IF NOT EXISTS idx_screening_alerts_participant
  ON screening_alerts (participant_id);

INSERT INTO master_tests (
  code, name, category, description, duration_sec, price, instructions, is_active, administration_mode
) VALUES
  ('bat23', 'Burnout Assessment Tool (BAT-23)', 'SCREENING', $scr$Skrining kelelahan kerja 23 butir. Skor aspek dan total adalah rata-rata. Bukan diagnosis klinis.$scr$, 0, 15000.00, $scr$Pernyataan di bawah ini berkaitan dengan pengalaman Anda dalam pekerjaan dan perasaan Anda tentangnya. Tunjukkan seberapa sering Anda mengalami setiap pernyataan dengan mencentang jawaban yang paling tepat.$scr$, TRUE, 'self'),
  ('dass42', 'Depression Anxiety Stress Scales (DASS-42)', 'SCREENING', $scr$Skrining depresi, kecemasan, dan stres 42 butir selama seminggu terakhir. Skor adalah jumlah. Bukan diagnosis klinis.$scr$, 0, 15000.00, $scr$Silakan baca setiap pernyataan dan tuliskan pilihan yang menunjukkan seberapa sering pernyataan tersebut Anda alami selama seminggu terakhir.$scr$, TRUE, 'self'),
  ('hama', 'Hamilton Anxiety Rating Scale (HAM-A)', 'SCREENING', $scr$Skrining kecemasan 14 butir yang diisi lewat skor klinisi, bukan oleh kandidat. Bukan diagnosis klinis.$scr$, 0, 15000.00, $scr$Terdapat empat belas frasa yang menggambarkan kondisi maupun perasaan tertentu yang dialami seseorang. Berikan nilai 0–4 berdasarkan sejauh mana Anda/pasien mengalami kondisi dan perasaan tersebut.$scr$, TRUE, 'clinician'),
  ('srq20', 'Self-Reporting Questionnaire (SRQ-20)', 'SCREENING', $scr$Skrining 20 butir Ya/Tidak untuk 30 hari terakhir. Butir 17 menyimpan flag kritis. Bukan diagnosis klinis.$scr$, 0, 15000.00, $scr$Berikut adalah beberapa pertanyaan yang terkait dengan kondisi sakit dan masalah kesehatan tertentu yang mungkin mempengaruhi Anda dalam 30 hari terakhir. Jika Anda mengalami kondisi tersebut, tandai opsi "YA". Namun, jika Anda tidak mengalami kondisi tersebut, tandai opsi "TIDAK".$scr$, TRUE, 'self')
ON CONFLICT (code) DO NOTHING;

INSERT INTO question_banks (test_id, question_type, question_data, order_number)
SELECT mt.id, v.question_type, v.question_data::jsonb, v.order_number
FROM master_tests mt
JOIN (
  VALUES
    ('bat23', 'scale', $scr${"text":"Di tempat kerja, saya merasa lelah secara mental","aspect":"exhaustion","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 1),
    ('bat23', 'scale', $scr${"text":"Setelah seharian bekerja, saya merasa sulit untuk memulihkan energi saya","aspect":"exhaustion","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 2),
    ('bat23', 'scale', $scr${"text":"Ketika saya bekerja di tempat kerja, saya cepat lelah","aspect":"exhaustion","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 3),
    ('bat23', 'scale', $scr${"text":"Di akhir hari kerja, saya merasa lelah secara mental dan energi saya terkuras","aspect":"exhaustion","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 4),
    ('bat23', 'scale', $scr${"text":"Semua yang saya lakukan di tempat kerja membutuhkan banyak usaha","aspect":"exhaustion","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 5),
    ('bat23', 'scale', $scr${"text":"Saya ingin aktif di tempat kerja, tetapi entah bagaimana saya tidak dapat mengaturnya","aspect":"exhaustion","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 6),
    ('bat23', 'scale', $scr${"text":"Ketika saya bangun di pagi hari, saya kekurangan energi untuk memulai hari baru menuju tempat kerja","aspect":"exhaustion","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 7),
    ('bat23', 'scale', $scr${"text":"Di tempat kerja, saya merasa lelah secara fisik","aspect":"exhaustion","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 8),
    ('bat23', 'scale', $scr${"text":"Saya merasa ragu tentang arti pekerjaan saya bagi orang lain","aspect":"mental_distance","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 9),
    ('bat23', 'scale', $scr${"text":"Saya merasa acuh tak acuh tentang pekerjaan saya","aspect":"mental_distance","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 10),
    ('bat23', 'scale', $scr${"text":"Di tempat kerja, saya tidak terlalu memikirkan apa yang saya lakukan dan saya melakukannya secara otomatis","aspect":"mental_distance","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 11),
    ('bat23', 'scale', $scr${"text":"Saya merasakan keengganan yang kuat terhadap pekerjaan saya","aspect":"mental_distance","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 12),
    ('bat23', 'scale', $scr${"text":"Saya berjuang untuk menemukan antusiasme pada pekerjaan saya","aspect":"mental_distance","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 13),
    ('bat23', 'scale', $scr${"text":"Saya pelupa dan mudah terganggu di tempat kerja","aspect":"cognitive_impairment","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 14),
    ('bat23', 'scale', $scr${"text":"Di tempat kerja, saya kesulitan untuk tetap fokus","aspect":"cognitive_impairment","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 15),
    ('bat23', 'scale', $scr${"text":"Ketika saya bekerja, saya kesulitan berkonsentrasi","aspect":"cognitive_impairment","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 16),
    ('bat23', 'scale', $scr${"text":"Saya membuat kesalahan dalam pekerjaan saya karena pikiran saya melayang pada hal-hal lain","aspect":"cognitive_impairment","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 17),
    ('bat23', 'scale', $scr${"text":"Di tempat kerja, saya kesulitan untuk berpikir jernih","aspect":"cognitive_impairment","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 18),
    ('bat23', 'scale', $scr${"text":"Di tempat kerja, saya mungkin bereaksi berlebihan secara tidak sengaja","aspect":"emotional_impairment","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 19),
    ('bat23', 'scale', $scr${"text":"Saya merasa aneh dengan cara saya bereaksi secara emosional di tempat kerja","aspect":"emotional_impairment","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 20),
    ('bat23', 'scale', $scr${"text":"Di tempat kerja, saya merasa tidak mampu mengendalikan emosi","aspect":"emotional_impairment","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 21),
    ('bat23', 'scale', $scr${"text":"Selama bekerja, saya menjadi mudah tersinggung ketika segala sesuatunya tidak berjalan sesuai dengan keinginan","aspect":"emotional_impairment","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 22),
    ('bat23', 'scale', $scr${"text":"Saya sering merasa kesal atau sedih di tempat kerja tanpa tahu alasannya","aspect":"emotional_impairment","options":["Tidak pernah","Jarang","Kadang-kadang","Sering","Selalu"]}$scr$, 23),
    ('dass42', 'scale', $scr${"text":"Saya mendapati diri saya mudah kesal karena hal-hal yang sepele.","aspect":"stress","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 1),
    ('dass42', 'scale', $scr${"text":"Saya menyadari mulut saya terasa kering.","aspect":"anxiety","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 2),
    ('dass42', 'scale', $scr${"text":"Saya merasa tidak bisa merasakan perasaan positif sama sekali.","aspect":"depression","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 3),
    ('dass42', 'scale', $scr${"text":"Saya mengalami kesulitan bernapas (misalnya, napas terlalu cepat, sesak napas tanpa aktivitas fisik).","aspect":"anxiety","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 4),
    ('dass42', 'scale', $scr${"text":"Saya merasa sulit untuk memulai sesuatu.","aspect":"depression","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 5),
    ('dass42', 'scale', $scr${"text":"Saya cenderung bereaksi berlebihan terhadap situasi.","aspect":"stress","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 6),
    ('dass42', 'scale', $scr${"text":"Saya merasakan tubuh gemetar (misalnya, hingga membuat kaki terasa lemas seperti akan ambruk).","aspect":"anxiety","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 7),
    ('dass42', 'scale', $scr${"text":"Saya merasa sulit untuk bersantai.","aspect":"stress","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 8),
    ('dass42', 'scale', $scr${"text":"Saya mendapati diri saya berada dalam situasi yang membuat saya sangat cemas hingga merasa lega saat situasi itu berakhir.","aspect":"anxiety","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 9),
    ('dass42', 'scale', $scr${"text":"Saya merasa tidak memiliki sesuatu yang bisa dinantikan.","aspect":"depression","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 10),
    ('dass42', 'scale', $scr${"text":"Saya merasa mudah tersinggung.","aspect":"stress","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 11),
    ('dass42', 'scale', $scr${"text":"Saya merasa menggunakan banyak energi karena gugup.","aspect":"stress","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 12),
    ('dass42', 'scale', $scr${"text":"Saya merasa sedih dan tertekan.","aspect":"depression","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 13),
    ('dass42', 'scale', $scr${"text":"Saya merasa tidak sabar ketika mengalami keterlambatan dalam bentuk apa pun (misalnya, menunggu lift, lampu lalu lintas, atau saat ditahan menunggu).","aspect":"stress","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 14),
    ('dass42', 'scale', $scr${"text":"Saya merasa pusing atau hampir pingsan.","aspect":"anxiety","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 15),
    ('dass42', 'scale', $scr${"text":"Saya merasa kehilangan minat terhadap hampir semua hal.","aspect":"depression","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 16),
    ('dass42', 'scale', $scr${"text":"Saya merasa tidak berharga sebagai seorang individu.","aspect":"depression","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 17),
    ('dass42', 'scale', $scr${"text":"Saya merasa lebih sensitif daripada biasanya.","aspect":"stress","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 18),
    ('dass42', 'scale', $scr${"text":"Saya berkeringat berlebihan (misalnya, tangan berkeringat) meskipun tidak berada dalam suhu tinggi atau melakukan aktivitas fisik.","aspect":"anxiety","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 19),
    ('dass42', 'scale', $scr${"text":"Saya merasa takut tanpa alasan yang jelas.","aspect":"anxiety","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 20),
    ('dass42', 'scale', $scr${"text":"Saya merasa hidup ini tidak berharga.","aspect":"depression","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 21),
    ('dass42', 'scale', $scr${"text":"Saya merasa sulit untuk menenangkan diri.","aspect":"stress","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 22),
    ('dass42', 'scale', $scr${"text":"Saya mengalami kesulitan menelan.","aspect":"anxiety","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 23),
    ('dass42', 'scale', $scr${"text":"Saya tidak bisa merasakan kesenangan dalam hal-hal yang saya lakukan.","aspect":"depression","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 24),
    ('dass42', 'scale', $scr${"text":"Saya menyadari detak jantung saya tanpa melakukan aktivitas fisik (misalnya, merasa jantung berdetak lebih cepat atau seperti berhenti sejenak).","aspect":"anxiety","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 25),
    ('dass42', 'scale', $scr${"text":"Saya merasa sedih dan murung.","aspect":"depression","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 26),
    ('dass42', 'scale', $scr${"text":"Saya merasa sangat mudah marah.","aspect":"stress","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 27),
    ('dass42', 'scale', $scr${"text":"Saya merasa hampir panik.","aspect":"anxiety","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 28),
    ('dass42', 'scale', $scr${"text":"Saya merasa sulit untuk menenangkan diri setelah sesuatu membuat saya kesal.","aspect":"stress","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 29),
    ('dass42', 'scale', $scr${"text":"Saya takut tidak bisa menangani tugas kecil yang tidak biasa bagi saya.","aspect":"anxiety","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 30),
    ('dass42', 'scale', $scr${"text":"Saya merasa tidak bisa bersemangat terhadap apa pun.","aspect":"depression","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 31),
    ('dass42', 'scale', $scr${"text":"Saya merasa sulit menoleransi gangguan saat sedang melakukan sesuatu.","aspect":"stress","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 32),
    ('dass42', 'scale', $scr${"text":"Saya merasa dalam keadaan tegang.","aspect":"stress","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 33),
    ('dass42', 'scale', $scr${"text":"Saya merasa diri saya tidak berharga.","aspect":"depression","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 34),
    ('dass42', 'scale', $scr${"text":"Saya tidak tahan dengan hal-hal yang menghambat pekerjaan saya.","aspect":"stress","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 35),
    ('dass42', 'scale', $scr${"text":"Saya merasa sangat ketakutan.","aspect":"anxiety","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 36),
    ('dass42', 'scale', $scr${"text":"Saya tidak melihat harapan apa pun di masa depan.","aspect":"depression","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 37),
    ('dass42', 'scale', $scr${"text":"Saya merasa hidup ini tidak memiliki makna.","aspect":"depression","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 38),
    ('dass42', 'scale', $scr${"text":"Saya merasa gelisah.","aspect":"stress","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 39),
    ('dass42', 'scale', $scr${"text":"Saya khawatir akan berada dalam situasi di mana saya bisa panik dan mempermalukan diri sendiri.","aspect":"anxiety","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 40),
    ('dass42', 'scale', $scr${"text":"Saya mengalami gemetar (misalnya, di tangan).","aspect":"anxiety","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 41),
    ('dass42', 'scale', $scr${"text":"Saya merasa sulit untuk memulai sesuatu atau mengambil inisiatif.","aspect":"depression","options":["Tidak pernah","Kadang-kadang","Cukup sering","Sangat sering"]}$scr$, 42),
    ('hama', 'clinician_scale', $scr${"text":"Perasaan cemas: Mudah takut, memiliki antisipasi yang buruk, memiliki antisipasi yang penuh ketakutan, dan mudah tersinggung.","aspect":"MA","options":["0 Tidak ada","1 Ringan","2 Sedang","3 Berat","4 Sangat Berat"]}$scr$, 1),
    ('hama', 'clinician_scale', $scr${"text":"Ketegangan: Merasa tegang, mudah lelah, mudah terkejut, sering menangis, gemetar, merasa gelisah, dan sulit untuk merasa rileks.","aspect":"MA","options":["0 Tidak ada","1 Ringan","2 Sedang","3 Berat","4 Sangat Berat"]}$scr$, 2),
    ('hama', 'clinician_scale', $scr${"text":"Ketakutan: Takut terhadap gelap, orang asing, ditinggal sendiri, hewan-hewan, lalu lintas, keramaian.","aspect":"MA","options":["0 Tidak ada","1 Ringan","2 Sedang","3 Berat","4 Sangat Berat"]}$scr$, 3),
    ('hama', 'clinician_scale', $scr${"text":"Insomnia: Sulit tidur, terbangun di malam hari, tidur tidak nyenyak, merasa lelah saat bangun, sering mengalami mimpi buruk, dan mengalami serangan panik saat tidur.","aspect":"MA","options":["0 Tidak ada","1 Ringan","2 Sedang","3 Berat","4 Sangat Berat"]}$scr$, 4),
    ('hama', 'clinician_scale', $scr${"text":"Intelektual: Sulit berkonsentrasi, memiliki ingatan buruk.","aspect":"MA","options":["0 Tidak ada","1 Ringan","2 Sedang","3 Berat","4 Sangat Berat"]}$scr$, 5),
    ('hama', 'clinician_scale', $scr${"text":"Perasaan depresi: Tidak tertarik dengan apapun, tidak menikmati aktivitas yang biasa disukai, depresi, bangun tidur terlalu awal, suasana hati berubah-ubah.","aspect":"MA","options":["0 Tidak ada","1 Ringan","2 Sedang","3 Berat","4 Sangat Berat"]}$scr$, 6),
    ('hama', 'clinician_scale', $scr${"text":"Somatik (otot): Merasakan nyeri dan sakit, kejang, tubuh kaku, otot bergerak secara tidak sengaja, gigi menggigil, suara tidak stabil, serta peningkatan tegangan otot.","aspect":"SA","options":["0 Tidak ada","1 Ringan","2 Sedang","3 Berat","4 Sangat Berat"]}$scr$, 7),
    ('hama', 'clinician_scale', $scr${"text":"Somatik (sensori): Sensasi berdengung di telinga atau kepala, penglihatan kabur, sensasi panas dan dingin, perasaan lemah, sensasi tertusuk.","aspect":"SA","options":["0 Tidak ada","1 Ringan","2 Sedang","3 Berat","4 Sangat Berat"]}$scr$, 8),
    ('hama', 'clinician_scale', $scr${"text":"Gejala kardiovaskular: Jantung berdetak lebih cepat, lebih kuat, atau di luar kewajaran, nyeri dada, denyut pada pembuluh darah, sensasi ingin pingsan, mengalami masalah irama jantung.","aspect":"SA","options":["0 Tidak ada","1 Ringan","2 Sedang","3 Berat","4 Sangat Berat"]}$scr$, 9),
    ('hama', 'clinician_scale', $scr${"text":"Gejala pernapasan: Penyempitan atau tekanan di dada, rasa sulit bernafas, sering mengambil nafas dalam-dalam.","aspect":"SA","options":["0 Tidak ada","1 Ringan","2 Sedang","3 Berat","4 Sangat Berat"]}$scr$, 10),
    ('hama', 'clinician_scale', $scr${"text":"Gejala gastrointestinal: Sulit menelan, nyeri perut, sensasi terbakar di perut, perut terasa penuh, merasa mual, muntah, perut berbunyi, perut kembung, berat badan turun, susah buang air besar.","aspect":"SA","options":["0 Tidak ada","1 Ringan","2 Sedang","3 Berat","4 Sangat Berat"]}$scr$, 11),
    ('hama', 'clinician_scale', $scr${"text":"Gejala genitourinary: Sering buang air kecil, terburu-buru buang air kecil, amenorea, menometroragia, perkembangan frigiditas, ejakulasi yang terlalu cepat pada pria, hilangnya hasrat seksual, sulit melakukan ereksi.","aspect":"SA","options":["0 Tidak ada","1 Ringan","2 Sedang","3 Berat","4 Sangat Berat"]}$scr$, 12),
    ('hama', 'clinician_scale', $scr${"text":"Gejala otonom: Mulut kering, wajah merah, pucat, sering berkeringat, merasa pusing, kepala tegang, rambut berdiri.","aspect":"SA","options":["0 Tidak ada","1 Ringan","2 Sedang","3 Berat","4 Sangat Berat"]}$scr$, 13),
    ('hama', 'clinician_scale', $scr${"text":"Perilaku saat wawancara: Berjalan kesana kemari dengan gelisah, tangan tremor, kening berkerut, wajah tegang dan pucat, menelan dengan cepat, sering menghela nafas atau bernafas cepat ketika menghadapi wawancara.","aspect":"MA","options":["0 Tidak ada","1 Ringan","2 Sedang","3 Berat","4 Sangat Berat"]}$scr$, 14),
    ('srq20', 'yes_no', $scr${"text":"Apakah Anda sering sakit kepala?","aspect":"item","options":["YA","TIDAK"]}$scr$, 1),
    ('srq20', 'yes_no', $scr${"text":"Apakah nafsu makan Anda menurun?","aspect":"item","options":["YA","TIDAK"]}$scr$, 2),
    ('srq20', 'yes_no', $scr${"text":"Apakah Anda tidak bisa tidur nyenyak?","aspect":"item","options":["YA","TIDAK"]}$scr$, 3),
    ('srq20', 'yes_no', $scr${"text":"Apakah Anda mudah merasa takut?","aspect":"item","options":["YA","TIDAK"]}$scr$, 4),
    ('srq20', 'yes_no', $scr${"text":"Apakah tangan Anda gemetar?","aspect":"item","options":["YA","TIDAK"]}$scr$, 5),
    ('srq20', 'yes_no', $scr${"text":"Apakah Anda merasa cemas, tegang, atau khawatir?","aspect":"item","options":["YA","TIDAK"]}$scr$, 6),
    ('srq20', 'yes_no', $scr${"text":"Apakah pencernaan Anda buruk?","aspect":"item","options":["YA","TIDAK"]}$scr$, 7),
    ('srq20', 'yes_no', $scr${"text":"Apakah Anda mengalami kesulitan untuk berpikir jernih?","aspect":"item","options":["YA","TIDAK"]}$scr$, 8),
    ('srq20', 'yes_no', $scr${"text":"Apakah Anda merasa tidak bahagia?","aspect":"item","options":["YA","TIDAK"]}$scr$, 9),
    ('srq20', 'yes_no', $scr${"text":"Apakah Anda lebih sering menangis dari biasanya?","aspect":"item","options":["YA","TIDAK"]}$scr$, 10),
    ('srq20', 'yes_no', $scr${"text":"Apakah Anda sulit menikmati kegiatan sehari-hari?","aspect":"item","options":["YA","TIDAK"]}$scr$, 11),
    ('srq20', 'yes_no', $scr${"text":"Apakah Anda merasa kesulitan untuk mengambil keputusan?","aspect":"item","options":["YA","TIDAK"]}$scr$, 12),
    ('srq20', 'yes_no', $scr${"text":"Apakah hasil kerja sehari-hari Anda memburuk?","aspect":"item","options":["YA","TIDAK"]}$scr$, 13),
    ('srq20', 'yes_no', $scr${"text":"Apakah Anda merasa tidak bisa melakukan hal yang bermanfaat dalam hidup?","aspect":"item","options":["YA","TIDAK"]}$scr$, 14),
    ('srq20', 'yes_no', $scr${"text":"Apakah Anda kehilangan minat untuk melakukan berbagai macam hal?","aspect":"item","options":["YA","TIDAK"]}$scr$, 15),
    ('srq20', 'yes_no', $scr${"text":"Apakah Anda merasa sebagai orang yang tidak berharga?","aspect":"item","options":["YA","TIDAK"]}$scr$, 16),
    ('srq20', 'yes_no', $scr${"text":"Apakah Anda memiliki pemikiran untuk mengakhiri hidup?","aspect":"critical_self_harm","options":["YA","TIDAK"]}$scr$, 17),
    ('srq20', 'yes_no', $scr${"text":"Apakah Anda merasa lelah sepanjang waktu?","aspect":"item","options":["YA","TIDAK"]}$scr$, 18),
    ('srq20', 'yes_no', $scr${"text":"Apakah Anda merasakan perasaan tidak nyaman di perut?","aspect":"item","options":["YA","TIDAK"]}$scr$, 19),
    ('srq20', 'yes_no', $scr${"text":"Apakah Anda mudah merasa lelah?","aspect":"item","options":["YA","TIDAK"]}$scr$, 20)
) AS v(code, question_type, question_data, order_number)
  ON mt.code = v.code
WHERE NOT EXISTS (
  SELECT 1 FROM question_banks qb
  WHERE qb.test_id = mt.id AND qb.order_number = v.order_number
);

INSERT INTO scoring_configs (test_id, formula_type, config_data)
SELECT mt.id, v.formula_type, v.config_data::jsonb
FROM master_tests mt
JOIN (
  VALUES
    ('bat23', 'bat23_mean', $scr${"score":"bat23_mean","administration_mode":"self","norms":{"total":[{"max":1.6,"key":"rendah","label":"Rendah"},{"max":2.4,"key":"rata_rata","label":"Rata-rata"},{"max":3.29,"key":"tinggi","label":"Tinggi"},{"max":5,"key":"sangat_tinggi","label":"Sangat tinggi"}],"exhaustion":[{"max":1.75,"key":"rendah","label":"Rendah"},{"max":2.7,"key":"rata_rata","label":"Rata-rata"},{"max":3.74,"key":"tinggi","label":"Tinggi"},{"max":5,"key":"sangat_tinggi","label":"Sangat tinggi"}],"mental_distance":[{"max":1.2,"key":"rendah","label":"Rendah"},{"max":2.4,"key":"rata_rata","label":"Rata-rata"},{"max":3.59,"key":"tinggi","label":"Tinggi"},{"max":5,"key":"sangat_tinggi","label":"Sangat tinggi"}],"cognitive_impairment":[{"max":1.8,"key":"rendah","label":"Rendah"},{"max":2.59,"key":"rata_rata","label":"Rata-rata"},{"max":3.39,"key":"tinggi","label":"Tinggi"},{"max":5,"key":"sangat_tinggi","label":"Sangat tinggi"}],"emotional_impairment":[{"max":1.2,"key":"rendah","label":"Rendah"},{"max":2.19,"key":"rata_rata","label":"Rata-rata"},{"max":3.19,"key":"tinggi","label":"Tinggi"},{"max":5,"key":"sangat_tinggi","label":"Sangat tinggi"}]},"disclaimer":"Alat skrining tingkat keparahan gejala, bukan diagnosis klinis."}$scr$),
    ('dass42', 'dass42_sum', $scr${"score":"dass42_sum","administration_mode":"self","norms":{"depression":[{"max":9,"key":"normal","label":"Normal"},{"max":13,"key":"ringan","label":"Ringan"},{"max":20,"key":"sedang","label":"Sedang"},{"max":27,"key":"parah","label":"Parah"},{"max":42,"key":"sangat_parah","label":"Sangat parah"}],"anxiety":[{"max":7,"key":"normal","label":"Normal"},{"max":9,"key":"ringan","label":"Ringan"},{"max":14,"key":"sedang","label":"Sedang"},{"max":19,"key":"parah","label":"Parah"},{"max":42,"key":"sangat_parah","label":"Sangat parah"}],"stress":[{"max":14,"key":"normal","label":"Normal"},{"max":18,"key":"ringan","label":"Ringan"},{"max":25,"key":"sedang","label":"Sedang"},{"max":33,"key":"parah","label":"Parah"},{"max":42,"key":"sangat_parah","label":"Sangat parah"}],"total":[{"max":32,"key":"normal","label":"Normal"},{"max":39,"key":"ringan","label":"Ringan"},{"max":49,"key":"sedang","label":"Sedang"},{"max":57,"key":"parah","label":"Parah"},{"max":126,"key":"sangat_parah","label":"Sangat parah"}]},"disclaimer":"Alat skrining tingkat keparahan gejala, bukan diagnosis klinis."}$scr$),
    ('hama', 'hama_clinician_sum', $scr${"score":"hama_clinician_sum","administration_mode":"clinician","norms":[{"max":17,"key":"ringan","label":"Ringan (<30%)"},{"max":24,"key":"ringan_sedang","label":"Ringan hingga sedang (31%-43%)"},{"max":30,"key":"sedang_parah","label":"Sedang hingga parah (44%-54%)"},{"max":56,"key":"parah","label":"Parah (55%-100%)"}],"disclaimer":"Alat skrining tingkat keparahan gejala, bukan diagnosis klinis."}$scr$),
    ('srq20', 'srq20_sum', $scr${"score":"srq20_sum","administration_mode":"self","norms":[{"max":6,"key":"sehat_mental","label":"Sehat Mental"},{"max":20,"key":"kurang_sehat_mental","label":"Kurang Sehat Mental"}],"disclaimer":"Alat skrining tingkat keparahan gejala, bukan diagnosis klinis."}$scr$)
) AS v(code, formula_type, config_data)
  ON mt.code = v.code
WHERE NOT EXISTS (
  SELECT 1 FROM scoring_configs sc WHERE sc.test_id = mt.id
);
