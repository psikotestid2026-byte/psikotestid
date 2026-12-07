/**
 * Data Diri collected once before the first question of a session or bundle.
 * Stored on the participant row. A later test in the same participation does not ask again.
 */

import { ageInYears, compareCalendarDate, formatCalendarDateIso, parseCalendarDate, calendarDateInTimeZone } from '@/lib/calendarDate';

export const PHONE_REQUIRED_MESSAGE =
  'Nomor telepon tidak valid. Gunakan 9-15 digit, dan boleh diawali +62 atau 0.';

export const NAME_REQUIRED_MESSAGE = 'Nama wajib diisi.';

export const EMAIL_INVALID_MESSAGE = 'Email tidak valid. Gunakan format nama@domain.com.';

export const COMPANY_REQUIRED_MESSAGE = 'Perusahaan wajib diisi.';

export const CITY_REQUIRED_MESSAGE = 'Kota Domisili wajib diisi.';

export const POSITION_TOO_LONG_MESSAGE = 'Posisi terlalu panjang. Maksimal 255 karakter.';

export const BIRTH_DATE_INVALID_MESSAGE = 'Tanggal lahir tidak valid.';

export const BIRTH_DATE_FUTURE_MESSAGE = 'Tanggal lahir tidak boleh di masa depan.';

export const BIRTH_DATE_AGE_MESSAGE = 'Usia harus antara 10 sampai 100 tahun.';

export const MIN_PARTICIPANT_AGE = 10;

export const MAX_PARTICIPANT_AGE = 100;

export const POSITION_MAX_LENGTH = 255;

export const PROFILE_TEXT_MAX_LENGTH = 255;

export const IN_TEST_STAGES = ['instruction', 'questions', 'transition'] as const;

/** Stages that already passed the welcome screen and must not show questions before Data Diri. */
export const PROFILE_GUARD_STAGES = [...IN_TEST_STAGES, 'clinician_wait'] as const;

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

export function normalizeParticipantText(raw: string): string {
  return String(raw ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeParticipantPosition(raw: string): string {
  return normalizeParticipantText(raw);
}

/** Posisi is optional. A blank value is valid. A filled value must fit the column. */
export function isValidParticipantPosition(raw: string): boolean {
  const value = normalizeParticipantPosition(raw);
  return value.length <= POSITION_MAX_LENGTH;
}

export function isValidParticipantName(raw: string): boolean {
  const value = normalizeParticipantText(raw);
  return value.length > 0 && value.length <= PROFILE_TEXT_MAX_LENGTH;
}

export function isValidParticipantEmail(raw: string): boolean {
  const value = String(raw ?? '').trim().toLowerCase();
  if (!value || value.length > PROFILE_TEXT_MAX_LENGTH) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isValidRequiredProfileText(raw: string): boolean {
  const value = normalizeParticipantText(raw);
  return value.length > 0 && value.length <= PROFILE_TEXT_MAX_LENGTH;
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

export type StoredParticipantProfile = {
  full_name?: string | null;
  email?: string | null;
  phone_number?: string | null;
  position?: string | null;
  company_name?: string | null;
  date_of_birth?: string | null;
  city?: string | null;
  profile_confirmed_at?: string | null;
};

export type IncomingParticipantProfile = {
  fullName?: string | null;
  email?: string | null;
  phone?: string | null;
  position?: string | null;
  company?: string | null;
  birthDate?: string | null;
  city?: string | null;
};

export type ResolvedParticipantProfile = {
  name: string;
  email: string;
  phone: string;
  position: string;
  company: string;
  birthDate: string;
  city: string;
};

export function profileIsComplete(stored: StoredParticipantProfile, now: Date = new Date()): boolean {
  return (
    isValidParticipantName(stored.full_name || '') &&
    isValidParticipantEmail(stored.email || '') &&
    isValidParticipantPhone(stored.phone_number || '') &&
    isValidParticipantPosition(stored.position || '') &&
    isValidRequiredProfileText(stored.company_name || '') &&
    isValidParticipantBirthDate(stored.date_of_birth, now) &&
    isValidRequiredProfileText(stored.city || '')
  );
}

/**
 * Data Diri is shown until the participant confirms it once.
 * A confirmed row is shown again only when a required field is no longer valid.
 */
export function openingNeedsAnswers(stored: StoredParticipantProfile, now: Date = new Date()): boolean {
  if (!stored.profile_confirmed_at) return true;
  return !profileIsComplete(stored, now);
}

export function profileFormErrors(
  input: IncomingParticipantProfile,
  now: Date = new Date()
): Partial<Record<'name' | 'email' | 'phone' | 'position' | 'company' | 'birthDate' | 'city', string>> {
  const errors: Partial<Record<'name' | 'email' | 'phone' | 'position' | 'company' | 'birthDate' | 'city', string>> = {};
  if (!isValidParticipantName(input.fullName || '')) errors.name = NAME_REQUIRED_MESSAGE;
  if (!isValidParticipantEmail(input.email || '')) errors.email = EMAIL_INVALID_MESSAGE;
  if (!isValidParticipantPhone(input.phone || '')) errors.phone = PHONE_REQUIRED_MESSAGE;
  if (!isValidParticipantPosition(input.position || '')) errors.position = POSITION_TOO_LONG_MESSAGE;
  if (!isValidRequiredProfileText(input.company || '')) errors.company = COMPANY_REQUIRED_MESSAGE;
  const birthError = birthDateError(input.birthDate, now);
  if (birthError) errors.birthDate = birthError;
  if (!isValidRequiredProfileText(input.city || '')) errors.city = CITY_REQUIRED_MESSAGE;
  return errors;
}

export type ProfileResolution =
  | { ok: true; profile: ResolvedParticipantProfile }
  | { ok: false; error: string };

/** The submitted Data Diri replaces the stored values. The participant is confirming or editing them. */
export function resolveParticipantProfile(
  incoming: IncomingParticipantProfile,
  now: Date = new Date()
): ProfileResolution {
  const errors = profileFormErrors(incoming, now);
  const first =
    errors.name || errors.email || errors.phone || errors.position || errors.company || errors.birthDate || errors.city;
  if (first) return { ok: false, error: first };
  const birth = parseCalendarDate(incoming.birthDate);
  return {
    ok: true,
    profile: {
      name: normalizeParticipantText(incoming.fullName || ''),
      email: String(incoming.email || '').trim().toLowerCase(),
      phone: normalizeParticipantPhone(incoming.phone || ''),
      position: normalizeParticipantPosition(incoming.position || ''),
      company: normalizeParticipantText(incoming.company || ''),
      birthDate: birth ? formatCalendarDateIso(birth) : '',
      city: normalizeParticipantText(incoming.city || ''),
    },
  };
}

export function redirectForMissingOpening(input: StoredParticipantProfile & {
  status?: string | null;
  stage: string;
  isBundle: boolean;
  hasParticipant: boolean;
}): { stage: 'biodata'; resumeStage: string } | null {
  if (String(input.status || '').toUpperCase() === 'COMPLETED') return null;
  if (!(PROFILE_GUARD_STAGES as readonly string[]).includes(input.stage)) return null;
  if (!openingNeedsAnswers(input)) return null;
  return { stage: 'biodata', resumeStage: input.stage };
}

export function planWelcomeNext(
  input: StoredParticipantProfile & {
    isBundle: boolean;
    hasParticipant: boolean;
    status?: string | null;
  },
  now: Date = new Date()
): 'already_completed' | 'biodata' | 'start_bundle' | 'continue' {
  if (String(input.status || '').toUpperCase() === 'COMPLETED') return 'already_completed';
  if (openingNeedsAnswers(input, now)) return 'biodata';
  if (input.isBundle && input.hasParticipant) return 'start_bundle';
  return 'continue';
}
