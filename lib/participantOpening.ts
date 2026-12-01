/**
 * Opening answers collected before a candidate starts a test.
 * Stored on the existing participants.phone_number and participants.position columns.
 */

export const PHONE_REQUIRED_MESSAGE =
  'Nomor telepon tidak valid. Gunakan 9-15 digit, dan boleh diawali +62 atau 0.';

export const POSITION_REQUIRED_MESSAGE = 'Posisi wajib diisi.';

export const POSITION_MAX_LENGTH = 255;

export const IN_TEST_STAGES = ['instruction', 'questions', 'transition'] as const;

export function isInTestStage(stage: string): boolean {
  return (IN_TEST_STAGES as readonly string[]).includes(stage);
}

/** Drops spaces, hyphens, and dots. Keeps a leading plus. */
export function normalizeParticipantPhone(raw: string): string {
  return String(raw ?? '')
    .trim()
    .replace(/[\s.-]/g, '');
}

export function isValidParticipantPhone(raw: string): boolean {
  const value = normalizeParticipantPhone(raw);
  if (!value) return false;
  if (value.startsWith('+')) {
    if (!/^\+62\d+$/.test(value)) return false;
    const digits = value.slice(1);
    return digits.length >= 9 && digits.length <= 15;
  }
  return /^\d{9,15}$/.test(value);
}

export function normalizeParticipantPosition(raw: string): string {
  return String(raw ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isValidParticipantPosition(raw: string): boolean {
  const value = normalizeParticipantPosition(raw);
  if (!value || value.length > POSITION_MAX_LENGTH) return false;
  if (/^-+$/.test(value)) return false;
  return true;
}

export function openingNeedsAnswers(stored: {
  phone_number?: string | null;
  position?: string | null;
}): boolean {
  return !isValidParticipantPhone(stored.phone_number || '') || !isValidParticipantPosition(stored.position || '');
}

export function openingFormErrors(input: {
  phone: string;
  position: string;
  phoneLocked: boolean;
  positionLocked: boolean;
}): { phone?: string; position?: string } {
  const errors: { phone?: string; position?: string } = {};
  if (!input.phoneLocked && !isValidParticipantPhone(input.phone)) {
    errors.phone = PHONE_REQUIRED_MESSAGE;
  }
  if (!input.positionLocked && !isValidParticipantPosition(input.position)) {
    errors.position = POSITION_REQUIRED_MESSAGE;
  }
  return errors;
}

export type OpeningResolution =
  | { ok: true; phone: string; position: string }
  | { ok: false; error: string };

/**
 * A valid stored value is kept as-is. Only a missing or invalid value is replaced
 * by the candidate's new answer.
 */
export function resolveOpeningProfile(
  stored: { phone_number?: string | null; position?: string | null },
  incoming: { phone?: string | null; position?: string | null }
): OpeningResolution {
  const storedPhone = String(stored.phone_number ?? '').trim();
  const storedPosition = String(stored.position ?? '').trim();
  const phone = isValidParticipantPhone(storedPhone)
    ? storedPhone
    : normalizeParticipantPhone(incoming.phone || '');
  const position = isValidParticipantPosition(storedPosition)
    ? storedPosition
    : normalizeParticipantPosition(incoming.position || '');

  if (!isValidParticipantPhone(phone)) return { ok: false, error: PHONE_REQUIRED_MESSAGE };
  if (!isValidParticipantPosition(position)) return { ok: false, error: POSITION_REQUIRED_MESSAGE };
  return { ok: true, phone, position };
}

export function redirectForMissingOpening(input: {
  status?: string | null;
  stage: string;
  isBundle: boolean;
  hasParticipant: boolean;
  phone_number?: string | null;
  position?: string | null;
}): { stage: 'opening' | 'biodata'; resumeStage: string } | null {
  if (String(input.status || '').toUpperCase() === 'COMPLETED') return null;
  if (!isInTestStage(input.stage)) return null;
  if (!openingNeedsAnswers(input)) return null;
  return {
    stage: input.isBundle && input.hasParticipant ? 'opening' : 'biodata',
    resumeStage: input.stage,
  };
}

export function planWelcomeNext(input: {
  isBundle: boolean;
  hasParticipant: boolean;
  status?: string | null;
  phone_number?: string | null;
  position?: string | null;
}): 'already_completed' | 'opening' | 'biodata' | 'start_bundle' {
  if (String(input.status || '').toUpperCase() === 'COMPLETED') return 'already_completed';
  if (input.isBundle && input.hasParticipant) {
    return openingNeedsAnswers(input) ? 'opening' : 'start_bundle';
  }
  return 'biodata';
}
