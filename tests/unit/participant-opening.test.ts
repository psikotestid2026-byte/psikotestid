import { describe, expect, it } from 'vitest';
import {
  BIRTH_DATE_AGE_MESSAGE,
  BIRTH_DATE_FUTURE_MESSAGE,
  BIRTH_DATE_INVALID_MESSAGE,
  PHONE_REQUIRED_MESSAGE,
  POSITION_MAX_LENGTH,
  POSITION_REQUIRED_MESSAGE,
  birthDateInputValue,
  isValidParticipantBirthDate,
  isValidParticipantPhone,
  isValidParticipantPosition,
  normalizeParticipantPhone,
  openingFormErrors,
  openingNeedsAnswers,
  planWelcomeNext,
  redirectForMissingOpening,
  resolveOpeningProfile,
} from '@/lib/participantOpening';

const NOW = new Date('2026-12-01T00:00:00.000Z');
const VALID_BIRTH = '1990-05-15';

describe('participant phone validation', () => {
  it.each([
    '081234567890',
    '08123456789',
    '812345678',
    '123456789012345',
    '+6281234567890',
    '+628123456789',
    '+628123456',
    '+628123456789012',
    ' 081234567890 ',
    '0812-3456-7890',
    '0812.3456.7890',
    '+62 812-3456-7890',
    '+62 812 3456 7890',
  ])('accepts %j', (value) => {
    expect(isValidParticipantPhone(value)).toBe(true);
  });

  it.each([
    '',
    '   ',
    '12345678',
    '1234567890123456',
    '+6281234567890123',
    '+08123456789',
    '+08123456789',
    '+62',
    '+',
    'abc',
    '0812abc4567',
    '08 12 34',
    '++628123456789',
    '62812 3456 7890x',
  ])('rejects %j', (value) => {
    expect(isValidParticipantPhone(value)).toBe(false);
  });

  it('normalizes separators without dropping a leading plus', () => {
    expect(normalizeParticipantPhone('+62 812-3456.7890')).toBe('+6281234567890');
    expect(normalizeParticipantPhone('0812 3456 7890')).toBe('081234567890');
  });
});

describe('participant position validation', () => {
  it('requires free text and rejects a dash placeholder', () => {
    expect(isValidParticipantPosition('Supervisor Operasional')).toBe(true);
    expect(isValidParticipantPosition('  Staf Keuangan  ')).toBe(true);
    expect(isValidParticipantPosition('')).toBe(false);
    expect(isValidParticipantPosition('   ')).toBe(false);
    expect(isValidParticipantPosition('-')).toBe(false);
    expect(isValidParticipantPosition('---')).toBe(false);
    expect(isValidParticipantPosition('A'.repeat(POSITION_MAX_LENGTH))).toBe(true);
    expect(isValidParticipantPosition('A'.repeat(POSITION_MAX_LENGTH + 1))).toBe(false);
  });
});

describe('participant birth date validation', () => {
  it('accepts a real date whose age is between 10 and 100', () => {
    expect(isValidParticipantBirthDate('1990-05-15', NOW)).toBe(true);
    expect(isValidParticipantBirthDate('2016-12-01', NOW)).toBe(true);
    expect(isValidParticipantBirthDate('1926-12-01', NOW)).toBe(true);
    expect(isValidParticipantBirthDate('1925-12-02', NOW)).toBe(true);
    expect(birthDateInputValue('1992-08-19T17:00:00.000Z')).toBe('1992-08-20');
  });

  it('rejects an empty, impossible, future, or out-of-range date', () => {
    expect(isValidParticipantBirthDate('', NOW)).toBe(false);
    expect(isValidParticipantBirthDate('abc', NOW)).toBe(false);
    expect(isValidParticipantBirthDate('2026-02-31', NOW)).toBe(false);
    expect(isValidParticipantBirthDate('2026-13-01', NOW)).toBe(false);
    expect(isValidParticipantBirthDate('2026-12-02', NOW)).toBe(false);
    expect(isValidParticipantBirthDate('2016-12-02', NOW)).toBe(false);
    expect(isValidParticipantBirthDate('1925-12-01', NOW)).toBe(false);
    expect(isValidParticipantBirthDate('2026-12-01', NOW)).toBe(false);
  });
});

describe('opening profile resolution', () => {
  it('keeps a stored phone, position, and birth date instead of overwriting them', () => {
    const resolved = resolveOpeningProfile(
      { phone_number: '0812-3456-7890', position: 'Analis SDM', date_of_birth: '1992-08-19T17:00:00.000Z' },
      { phone: '+628000000000', position: 'Posisi Baru', birthDate: '2001-01-01' },
      NOW
    );
    expect(resolved).toEqual({
      ok: true,
      phone: '0812-3456-7890',
      position: 'Analis SDM',
      birthDate: '1992-08-20',
    });
  });

  it('fills only the missing field and normalizes the new answer', () => {
    const resolved = resolveOpeningProfile(
      { phone_number: '081234567890', position: '', date_of_birth: null },
      { phone: '000', position: '  Supervisor   Operasional ', birthDate: '1990-05-15' },
      NOW
    );
    expect(resolved).toEqual({
      ok: true,
      phone: '081234567890',
      position: 'Supervisor Operasional',
      birthDate: '1990-05-15',
    });
  });

  it('rejects an invalid new phone, a blank position, or a birth date outside 10 to 100 years', () => {
    expect(resolveOpeningProfile({}, { phone: '123', position: 'Staf', birthDate: VALID_BIRTH }, NOW)).toEqual({
      ok: false,
      error: PHONE_REQUIRED_MESSAGE,
    });
    expect(resolveOpeningProfile({}, { phone: '081234567890', position: '-', birthDate: VALID_BIRTH }, NOW)).toEqual({
      ok: false,
      error: POSITION_REQUIRED_MESSAGE,
    });
    expect(resolveOpeningProfile({}, { phone: '081234567890', position: 'Staf', birthDate: '' }, NOW)).toEqual({
      ok: false,
      error: BIRTH_DATE_INVALID_MESSAGE,
    });
    expect(resolveOpeningProfile({}, { phone: '081234567890', position: 'Staf', birthDate: '2026-02-31' }, NOW)).toEqual({
      ok: false,
      error: BIRTH_DATE_INVALID_MESSAGE,
    });
    expect(resolveOpeningProfile({}, { phone: '081234567890', position: 'Staf', birthDate: '2026-12-02' }, NOW)).toEqual({
      ok: false,
      error: BIRTH_DATE_FUTURE_MESSAGE,
    });
    expect(resolveOpeningProfile({}, { phone: '081234567890', position: 'Staf', birthDate: '2016-12-02' }, NOW)).toEqual({
      ok: false,
      error: BIRTH_DATE_AGE_MESSAGE,
    });
    expect(resolveOpeningProfile({}, { phone: '081234567890', position: 'Staf', birthDate: '1925-12-01' }, NOW)).toEqual({
      ok: false,
      error: BIRTH_DATE_AGE_MESSAGE,
    });
  });

  it('asks again only for fields that are missing or invalid', () => {
    expect(openingNeedsAnswers({ phone_number: '081234567890', position: 'Staf', date_of_birth: VALID_BIRTH }, NOW)).toBe(
      false
    );
    expect(openingNeedsAnswers({ phone_number: '081234567890', position: null, date_of_birth: VALID_BIRTH }, NOW)).toBe(
      true
    );
    expect(openingNeedsAnswers({ phone_number: 'abc', position: 'Staf', date_of_birth: VALID_BIRTH }, NOW)).toBe(true);
    expect(openingNeedsAnswers({ phone_number: '081234567890', position: 'Staf', date_of_birth: null }, NOW)).toBe(true);
    expect(
      openingFormErrors(
        {
          phone: '081234567890',
          position: '',
          birthDate: '',
          phoneLocked: true,
          positionLocked: false,
          birthDateLocked: false,
        },
        NOW
      )
    ).toEqual({ position: POSITION_REQUIRED_MESSAGE, birthDate: BIRTH_DATE_INVALID_MESSAGE });
  });
});

describe('opening flow decisions', () => {
  it('sends a new open-mode candidate to the biodata form', () => {
    expect(
      planWelcomeNext({
        isBundle: false,
        hasParticipant: false,
        phone_number: '',
        position: '',
        date_of_birth: '',
      })
    ).toBe('biodata');
  });

  it('skips the bundle form when phone, position, and birth date are already stored', () => {
    expect(
      planWelcomeNext({
        isBundle: true,
        hasParticipant: true,
        status: 'RUNNING',
        phone_number: '+6281234567890',
        position: 'Manajer Operasi',
        date_of_birth: VALID_BIRTH,
      })
    ).toBe('start_bundle');
  });

  it('asks a bundle participant only when an answer is missing', () => {
    expect(
      planWelcomeNext({
        isBundle: true,
        hasParticipant: true,
        status: 'RUNNING',
        phone_number: '',
        position: 'Manajer Operasi',
        date_of_birth: VALID_BIRTH,
      })
    ).toBe('opening');
    expect(
      planWelcomeNext({
        isBundle: true,
        hasParticipant: true,
        status: 'RUNNING',
        phone_number: '081234567890',
        position: 'Manajer Operasi',
        date_of_birth: null,
      })
    ).toBe('opening');
  });

  it('does not block a participant who already finished', () => {
    expect(
      planWelcomeNext({
        isBundle: true,
        hasParticipant: true,
        status: 'COMPLETED',
        phone_number: '',
        position: '',
      })
    ).toBe('already_completed');
    expect(
      planWelcomeNext({
        isBundle: false,
        hasParticipant: true,
        status: 'COMPLETED',
        phone_number: null,
        position: null,
      })
    ).toBe('already_completed');
    expect(
      redirectForMissingOpening({
        status: 'COMPLETED',
        stage: 'questions',
        isBundle: true,
        hasParticipant: true,
        phone_number: '',
        position: '',
      })
    ).toBeNull();
  });

  it('pulls an in-progress candidate back to the missing answers before the test continues', () => {
    expect(
      redirectForMissingOpening({
        status: 'RUNNING',
        stage: 'questions',
        isBundle: true,
        hasParticipant: true,
        phone_number: '081234567890',
        position: '',
        date_of_birth: VALID_BIRTH,
      })
    ).toEqual({ stage: 'opening', resumeStage: 'questions' });
    expect(
      redirectForMissingOpening({
        status: 'RUNNING',
        stage: 'questions',
        isBundle: true,
        hasParticipant: true,
        phone_number: '081234567890',
        position: 'Staf',
        date_of_birth: '',
      })
    ).toEqual({ stage: 'opening', resumeStage: 'questions' });
    expect(
      redirectForMissingOpening({
        status: 'RUNNING',
        stage: 'instruction',
        isBundle: false,
        hasParticipant: true,
        phone_number: '',
        position: '',
        date_of_birth: VALID_BIRTH,
      })
    ).toEqual({ stage: 'biodata', resumeStage: 'instruction' });
    expect(
      redirectForMissingOpening({
        status: 'RUNNING',
        stage: 'welcome',
        isBundle: true,
        hasParticipant: true,
        phone_number: '',
        position: '',
      })
    ).toBeNull();
  });
});
