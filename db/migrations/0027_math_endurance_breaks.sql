-- 0027_math_endurance_breaks.sql
-- Updates only the Math Endurance catalog rows for 5-second breaks between blocks 1-9.
-- Safe to re-run. Does not change other tests, and does not edit earlier migrations.

UPDATE master_tests
SET duration_sec = 345,
    instructions = $me$Kerjakan penjumlahan dua angka satuan. Jika hasil 10 atau lebih, masukkan hanya angka belakangnya. Tes terdiri dari 10 blok, masing-masing 30 detik. Setiap blok berjalan terus-menerus. Setelah blok 1 sampai 9 ada jeda 5 detik. Sesi dinilai berlangsung 5 menit 45 detik.$me$
WHERE code = 'math_endurance'
  AND (
    duration_sec IS DISTINCT FROM 345
    OR instructions IS DISTINCT FROM $me$Kerjakan penjumlahan dua angka satuan. Jika hasil 10 atau lebih, masukkan hanya angka belakangnya. Tes terdiri dari 10 blok, masing-masing 30 detik. Setiap blok berjalan terus-menerus. Setelah blok 1 sampai 9 ada jeda 5 detik. Sesi dinilai berlangsung 5 menit 45 detik.$me$
  );

UPDATE question_banks qb
SET question_data = qb.question_data
  || jsonb_build_object(
    'text', $me$Kerjakan penjumlahan dua angka satuan. Jika hasil 10 atau lebih, masukkan hanya angka belakangnya. Tes terdiri dari 10 blok, masing-masing 30 detik. Setiap blok berjalan terus-menerus. Setelah blok 1 sampai 9 ada jeda 5 detik. Sesi dinilai berlangsung 5 menit 45 detik.$me$,
    'break_duration_sec', 5,
    'break_count', 9
  )
FROM master_tests mt
WHERE qb.test_id = mt.id
  AND mt.code = 'math_endurance'
  AND qb.order_number = 1
  AND (
    qb.question_data->>'text' IS DISTINCT FROM $me$Kerjakan penjumlahan dua angka satuan. Jika hasil 10 atau lebih, masukkan hanya angka belakangnya. Tes terdiri dari 10 blok, masing-masing 30 detik. Setiap blok berjalan terus-menerus. Setelah blok 1 sampai 9 ada jeda 5 detik. Sesi dinilai berlangsung 5 menit 45 detik.$me$
    OR qb.question_data->>'break_duration_sec' IS DISTINCT FROM '5'
  );

UPDATE scoring_configs sc
SET config_data = sc.config_data
  || jsonb_build_object(
    'break_duration_sec', 5,
    'break_count', 9,
    'total_duration_sec', 345
  )
FROM master_tests mt
WHERE sc.test_id = mt.id
  AND mt.code = 'math_endurance'
  AND (
    sc.config_data->>'break_duration_sec' IS DISTINCT FROM '5'
    OR sc.config_data->>'total_duration_sec' IS DISTINCT FROM '345'
  );
