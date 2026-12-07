/**
 * Opening answers collected before a candidate starts a test.
 * Stored on participants.phone_number, participants.position, and participants.date_of_birth.
 */

import { ageInYears, compareCalendarDate, formatCalendarDateIso, parseCalendarDate, calendarDateInTimeZone } from '@/lib/calendarDate';

export const PHONE_REQUIRED_MESSAGE =
  'Nomor telepon tidak valid. Gunakan 9-15 digit, dan boleh diawali +62 atau 0.';

export const POSITION_REQUIRED_MESSAGE = 'Posisi wajib diisi.';

export const BIRTH_DATE_INVALID_MESSAGE = 'Tanggal lahir tidak valid.';

export const BIRTH_DATE_FUTURE_MESSAGE = 'Tanggal lahir tidak boleh di masa depan.';

export const BIRTH_DATE_AGE_MESSAGE = 'Usia harus antara 10 sampai 100 tahun.';

export const MIN_PARTICIPANT_AGE = 10;

export const MAX_PARTICIPANT_AGE = 100;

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

export function birthDateError(raw: unknown, now: Date = new Date()): string | null {
  const text = String(raw ?? '').trim();
  if (!text) return BIRTH_DATE_INVALID_MESSAGE;
  const birth = parseCalendarDate(text);
  if (!birth) return BIRTH_DATE_INVALID_MESSAGE;
  const today = calendarDateInTimeZone(now);
  if (!today) return BIRTH_DATE_INVALID_MESSAGE;
  if (compareCalendarDate(birth, today) > 0) return BIRTH_DATE_FUTURE_MESSAGE;
  const age = ageInYears(birth, today);
  if (age < MIN_PARTICIPANT_AGE || age > MAX_PARTICIPANT_AGE) return BIRTH_DATE_AGE_MESSAGE;
  return null;
}

export function isValidParticipantBirthDate(raw: unknown, now: Date = new Date()): boolean {
  return birthDateError(raw, now) == null;
}

/** Calendar day for a date input. Empty when the stored value is not a date. */
export function birthDateInputValue(raw: unknown): string {
  const parsed = parseCalendarDate(raw);
  return parsed ? formatCalendarDateIso(parsed) : '';
}

export function openingNeedsAnswers(
  stored: {
    phone_number?: string | null;
    position?: string | null;
    date_of_birth?: string | null;
  },
  now: Date = new Date()
): boolean {
  return (
    !isValidParticipantPhone(stored.phone_number || '') ||
    !isValidParticipantPosition(stored.position || '') ||
    !isValidParticipantBirthDate(stored.date_of_birth, now)
  );
}

export function openingFormErrors(
  input: {
    phone: string;
    position: string;
    birthDate: string;
    phoneLocked: boolean;
    positionLocked: boolean;
    birthDateLocked: boolean;
  },
  now: Date = new Date()
): { phone?: string; position?: string; birthDate?: string } {
  const errors: { phone?: string; position?: string; birthDate?: string } = {};
  if (!input.phoneLocked && !isValidParticipantPhone(input.phone)) {
    errors.phone = PHONE_REQUIRED_MESSAGE;
  }
  if (!input.positionLocked && !isValidParticipantPosition(input.position)) {
    errors.position = POSITION_REQUIRED_MESSAGE;
  }
  if (!input.birthDateLocked) {
    const birthError = birthDateError(input.birthDate, now);
    if (birthError) errors.birthDate = birthError;
  }
  return errors;
}

export type OpeningResolution =
  | { ok: true; phone: string; position: string; birthDate: string }
  | { ok: false; error: string };

/**
 * A valid stored value is kept. Only a missing or invalid value is replaced
 * by the candidate's new answer. A kept birth date is stored as its calendar day.
 */
export function resolveOpeningProfile(
  stored: { phone_number?: string | null; position?: string | null; date_of_birth?: string | null },
  incoming: { phone?: string | null; position?: string | null; birthDate?: string | null },
  now: Date = new Date()
): OpeningResolution {
  const storedPhone = String(stored.phone_number ?? '').trim();
  const storedPosition = String(stored.position ?? '').trim();
  const storedBirth = String(stored.date_of_birth ?? '').trim();
  const phone = isValidParticipantPhone(storedPhone)
    ? storedPhone
    : normalizeParticipantPhone(incoming.phone || '');
  const position = isValidParticipantPosition(storedPosition)
    ? storedPosition
    : normalizeParticipantPosition(incoming.position || '');
  const keptBirth = isValidParticipantBirthDate(storedBirth, now) ? parseCalendarDate(storedBirth) : null;
  const birth = keptBirth ?? parseCalendarDate(incoming.birthDate);
  const birthDate = birth ? formatCalendarDateIso(birth) : '';

  if (!isValidParticipantPhone(phone)) return { ok: false, error: PHONE_REQUIRED_MESSAGE };
  if (!isValidParticipantPosition(position)) return { ok: false, error: POSITION_REQUIRED_MESSAGE };
  const birthError = birthDateError(birthDate, now);
  if (birthError) return { ok: false, error: birthError };
  return { ok: true, phone, position, birthDate };
}

const OPENING_GUARD_STAGES = [...IN_TEST_STAGES, 'clinician_wait'] as const;

export function redirectForMissingOpening(input: {
  status?: string | null;
  stage: string;
  isBundle: boolean;
  hasParticipant: boolean;
  phone_number?: string | null;
  position?: string | null;
  date_of_birth?: string | null;
}): { stage: 'opening' | 'biodata'; resumeStage: string } | null {
  if (String(input.status || '').toUpperCase() === 'COMPLETED') return null;
  if (!(OPENING_GUARD_STAGES as readonly string[]).includes(input.stage)) return null;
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
  date_of_birth?: string | null;
}): 'already_completed' | 'opening' | 'biodata' | 'start_bundle' {
  if (String(input.status || '').toUpperCase() === 'COMPLETED') return 'already_completed';
  if (input.isBundle && input.hasParticipant) {
    return openingNeedsAnswers(input) ? 'opening' : 'start_bundle';
  }
  return 'biodata';
}
