/**
 * Client- and participant-facing test names, keyed by master_tests.code.
 * Internal scoring keys, test ids, and DB code values stay unchanged.
 */

export const TEST_DISPLAY_NAMES: Record<string, string> = {
  wpt: 'Tes Kognitif',
  disc: 'DISC Test',
  papi: 'Sikap dan Kebutuhan Kerja',
  bigfive: 'Kepribadian Dasar',
  math_endurance: 'Modified Endurance Test',
  msdt: 'Management Style Diagnostic Test',
};

export function testDisplayName(
  code: string | null | undefined,
  fallbackName?: string | null
): string {
  const key = String(code || '')
    .trim()
    .toLowerCase();
  if (key && TEST_DISPLAY_NAMES[key]) return TEST_DISPLAY_NAMES[key];
  const name = String(fallbackName || '').trim();
  if (name) return name;
  return key ? key.replace(/_/g, ' ').toUpperCase() : 'Tes';
}

/** Compact mark for small badges that cannot fit the full display name. */
export function testDisplayInitial(
  code: string | null | undefined,
  fallbackName?: string | null
): string {
  const label = testDisplayName(code, fallbackName);
  const letter = label.replace(/[^A-Za-z0-9]/g, '').charAt(0);
  return letter ? letter.toUpperCase() : 'T';
}
