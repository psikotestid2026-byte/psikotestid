-- 0028_test_display_names_prices.sql
-- Updates client-facing master_tests names and two catalog prices.
-- Also renames campaign 21 when it still has the old Math Endurance title.
-- Update-only. No INSERT, DELETE, DROP, or code changes. Safe to re-run.

UPDATE master_tests
SET name = 'Tes Kognitif'
WHERE code = 'wpt'
  AND name IS DISTINCT FROM 'Tes Kognitif';

UPDATE master_tests
SET name = 'DISC Test'
WHERE code = 'disc'
  AND name IS DISTINCT FROM 'DISC Test';

UPDATE master_tests
SET name = 'Sikap dan Kebutuhan Kerja'
WHERE code = 'papi'
  AND name IS DISTINCT FROM 'Sikap dan Kebutuhan Kerja';

UPDATE master_tests
SET name = 'Kepribadian Dasar'
WHERE code = 'bigfive'
  AND name IS DISTINCT FROM 'Kepribadian Dasar';

UPDATE master_tests
SET name = 'Modified Endurance Test'
WHERE code = 'math_endurance'
  AND name IS DISTINCT FROM 'Modified Endurance Test';

UPDATE master_tests
SET price = 20000
WHERE code = 'wpt'
  AND price IS DISTINCT FROM 20000;

UPDATE master_tests
SET price = 25000
WHERE code = 'disc'
  AND price IS DISTINCT FROM 25000;

UPDATE campaigns
SET title = 'TheAIM - Modified Endurance Test'
WHERE id = 21
  AND title = 'TheAIM - Math Endurance';
