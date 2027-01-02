import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TEST_DISPLAY_NAMES, testDisplayInitial, testDisplayName, testShortLabel } from '@/lib/testDisplayNames';
import { summaryTitle } from '@/lib/reportTemplateV3';
import { MATH_ENDURANCE_TEST_NAME } from '@/lib/scoring/mathEndurance';

describe('test display names', () => {
  it('maps renamed instruments by code, not by the old catalog name', () => {
    expect(testDisplayName('wpt', 'Wonderlic Personnel Test (WPT)')).toBe('Tes Kognitif');
    expect(testDisplayName('DISC', 'DISC Personality Assessment')).toBe('DISC Test');
    expect(testDisplayName('papi', 'PAPI Kostick Personality')).toBe('Sikap dan Kebutuhan Kerja');
    expect(testDisplayName('bigfive', 'Big Five Personality (OCEAN)')).toBe('Kepribadian Dasar');
    expect(testDisplayName('math_endurance', 'Math Endurance')).toBe('Modified Endurance Test');
    expect(testDisplayName('msdt', 'Management Style Diagnostic Test')).toBe(
      'Management Style Diagnostic Test'
    );
    expect(testShortLabel('msdt', 'Management Style Diagnostic Test')).toBe('MSDT');
    expect(testShortLabel('wpt')).toBe('Tes Kognitif');
    expect(testDisplayName('mbti', 'Myers-Briggs Type Indicator (MBTI)')).toBe(
      'Myers-Briggs Type Indicator (MBTI)'
    );
    expect(testDisplayInitial('wpt')).toBe('T');
    expect(testDisplayInitial('papi')).toBe('S');
  });

  it('uses the new names on combined-report summary titles', () => {
    expect(summaryTitle('wpt', 'Wonderlic Personnel Test (WPT)')).toBe('Tes Kognitif');
    expect(summaryTitle('disc')).toBe('DISC Test');
    expect(summaryTitle('papi')).toBe('Sikap dan Kebutuhan Kerja');
    expect(summaryTitle('bigfive')).toBe('Kepribadian Dasar');
    expect(summaryTitle('math_endurance', 'Math Endurance')).toBe('Modified Endurance Test');
    expect(summaryTitle('msdt')).toBe('Management Style Diagnostic Test');
    expect(MATH_ENDURANCE_TEST_NAME).toBe('Modified Endurance Test');
    expect(TEST_DISPLAY_NAMES.wpt).toBe('Tes Kognitif');
  });

  it('updates catalog names and prices by code only', () => {
    const sql = readFileSync('db/migrations/0028_test_display_names_prices.sql', 'utf8');
    expect(sql).toContain("WHERE code = 'wpt'");
    expect(sql).toContain("SET name = 'Tes Kognitif'");
    expect(sql).toContain("SET name = 'DISC Test'");
    expect(sql).toContain("SET name = 'Sikap dan Kebutuhan Kerja'");
    expect(sql).toContain("SET name = 'Kepribadian Dasar'");
    expect(sql).toContain("SET name = 'Modified Endurance Test'");
    expect(sql).toContain('SET price = 20000');
    expect(sql).toContain('SET price = 25000');
    expect(sql).toContain("title = 'TheAIM - Modified Endurance Test'");
    expect(sql).toContain('WHERE id = 21');
    const statements = sql
      .split('\n')
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n');
    expect(statements).not.toMatch(/\b(DROP|DELETE|RENAME|TRUNCATE|INSERT)\b/i);
  });

  it('records the approved description updates without changing MSDT catalog name', () => {
    const sql = readFileSync('db/migrations/0029_description_display_names.sql', 'utf8');
    expect(sql).toContain("WHERE code = 'bundle_staff'");
    expect(sql).toContain("WHERE code = 'bundle_manager'");
    expect(sql).toContain("SET description = 'Asesmen 5 faktor kepribadian utama'");
    expect(sql).toContain('WHERE id = 15');
    expect(sql).toContain('WHERE id = 18');
    expect(sql).toContain('MSDT Kepemimpinan');
    expect(sql).not.toMatch(/UPDATE master_tests SET name/);
    const statements = sql
      .split('\n')
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n');
    expect(statements).not.toMatch(/\b(DROP|DELETE|RENAME|TRUNCATE|INSERT)\b/i);
  });
});
