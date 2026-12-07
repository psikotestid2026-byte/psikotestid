import { describe, expect, it } from 'vitest';
import {
  BIRTH_DATE_AGE_MESSAGE,
  BIRTH_DATE_FUTURE_MESSAGE,
  BIRTH_DATE_INVALID_MESSAGE,
  CITY_REQUIRED_MESSAGE,
  COMPANY_REQUIRED_MESSAGE,
  EMAIL_INVALID_MESSAGE,
  NAME_REQUIRED_MESSAGE,
  PHONE_REQUIRED_MESSAGE,
  POSITION_MAX_LENGTH,
  birthDateInputValue,
  isValidParticipantBirthDate,
  isValidParticipantPhone,
  isValidParticipantPosition,
  normalizeParticipantPhone,
  openingNeedsAnswers,
  planWelcomeNext,
  profileFormErrors,
  redirectForMissingOpening,
  resolveParticipantProfile,
} from '@/lib/participantOpening';

const NOW = new Date('2026-12-01T00:00:00.000Z');
const VALID_BIRTH = '1990-05-15';

const confirmed = {
  full_name: 'Sari Wulandari',
  email: 'sari@example.com',
  phone_number: '081234567890',
  position: '',
  company_name: 'PT Contoh',
  date_of_birth: VALID_BIRTH,
  city: 'Bandung',
  profile_confirmed_at: '2026-12-01T00:00:00.000Z',
};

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
  it('allows a blank posisi and rejects only an over-long value', () => {
    expect(isValidParticipantPosition('Supervisor Operasional')).toBe(true);
    expect(isValidParticipantPosition('  Staf Keuangan  ')).toBe(true);
    expect(isValidParticipantPosition('')).toBe(true);
    expect(isValidParticipantPosition('   ')).toBe(true);
    expect(isValidParticipantPosition('-')).toBe(true);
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

describe('data diri resolution', () => {
  it('keeps an edited phone, a blank posisi, and the company and city the participant confirmed', () => {
    const resolved = resolveParticipantProfile(
      {
        fullName: '  Sari   Wulandari ',
        email: 'Sari@Example.com',
        phone: '+62 812-3456-7890',
        position: '',
        company: '  PT Contoh ',
        birthDate: '1992-08-19T17:00:00.000Z',
        city: ' Bandung ',
      },
      NOW
    );
    expect(resolved).toEqual({
      ok: true,
      profile: {
        name: 'Sari Wulandari',
        email: 'sari@example.com',
        phone: '+6281234567890',
        position: '',
        company: 'PT Contoh',
        birthDate: '1992-08-20',
        city: 'Bandung',
      },
    });
  });

  it('rejects a bad email, phone, company, city, or birth date', () => {
    expect(resolveParticipantProfile({ ...confirmed, fullName: '  ', email: 'sari@example.com', phone: '081234567890', company: 'PT', birthDate: VALID_BIRTH, city: 'Bandung' }, NOW)).toEqual({
      ok: false,
      error: NAME_REQUIRED_MESSAGE,
    });
    expect(resolveParticipantProfile({ fullName: 'Sari', email: 'bukan-email', phone: '081234567890', company: 'PT', birthDate: VALID_BIRTH, city: 'Bandung' }, NOW)).toEqual({
      ok: false,
      error: EMAIL_INVALID_MESSAGE,
    });
    expect(resolveParticipantProfile({ fullName: 'Sari', email: 'sari@example.com', phone: '123', company: 'PT', birthDate: VALID_BIRTH, city: 'Bandung' }, NOW)).toEqual({
      ok: false,
      error: PHONE_REQUIRED_MESSAGE,
    });
    expect(resolveParticipantProfile({ fullName: 'Sari', email: 'sari@example.com', phone: '081234567890', company: ' ', birthDate: VALID_BIRTH, city: 'Bandung' }, NOW)).toEqual({
      ok: false,
      error: COMPANY_REQUIRED_MESSAGE,
    });
    expect(resolveParticipantProfile({ fullName: 'Sari', email: 'sari@example.com', phone: '081234567890', company: 'PT', birthDate: VALID_BIRTH, city: '' }, NOW)).toEqual({
      ok: false,
      error: CITY_REQUIRED_MESSAGE,
    });
    expect(resolveParticipantProfile({ fullName: 'Sari', email: 'sari@example.com', phone: '081234567890', company: 'PT', birthDate: '', city: 'Bandung' }, NOW)).toEqual({
      ok: false,
      error: BIRTH_DATE_INVALID_MESSAGE,
    });
    expect(resolveParticipantProfile({ fullName: 'Sari', email: 'sari@example.com', phone: '081234567890', company: 'PT', birthDate: '2026-12-02', city: 'Bandung' }, NOW)).toEqual({
      ok: false,
      error: BIRTH_DATE_FUTURE_MESSAGE,
    });
    expect(resolveParticipantProfile({ fullName: 'Sari', email: 'sari@example.com', phone: '081234567890', company: 'PT', birthDate: '2016-12-02', city: 'Bandung' }, NOW)).toEqual({
      ok: false,
      error: BIRTH_DATE_AGE_MESSAGE,
    });
    expect(resolveParticipantProfile({ fullName: 'Sari', email: 'sari@example.com', phone: '081234567890', company: 'PT', birthDate: '1925-12-01', city: 'Bandung' }, NOW)).toEqual({
      ok: false,
      error: BIRTH_DATE_AGE_MESSAGE,
    });
  });

  it('asks once: a confirmed complete profile is skipped, including a blank posisi', () => {
    expect(openingNeedsAnswers(confirmed, NOW)).toBe(false);
    expect(openingNeedsAnswers({ ...confirmed, position: null }, NOW)).toBe(false);
    expect(openingNeedsAnswers({ ...confirmed, profile_confirmed_at: null }, NOW)).toBe(true);
    expect(openingNeedsAnswers({ ...confirmed, phone_number: 'abc' }, NOW)).toBe(true);
    expect(openingNeedsAnswers({ ...confirmed, city: '' }, NOW)).toBe(true);
    expect(
      profileFormErrors(
        {
          fullName: 'Sari',
          email: 'sari@example.com',
          phone: '081234567890',
          position: '',
          company: '',
          birthDate: '',
          city: 'Bandung',
        },
        NOW
      )
    ).toEqual({ company: COMPANY_REQUIRED_MESSAGE, birthDate: BIRTH_DATE_INVALID_MESSAGE });
  });
});

describe('opening flow decisions', () => {
  it('sends every unconfirmed candidate to the single Data Diri step', () => {
    expect(
      planWelcomeNext({
        isBundle: false,
        hasParticipant: false,
        ...confirmed,
        profile_confirmed_at: null,
      })
    ).toBe('biodata');
    expect(
      planWelcomeNext({
        isBundle: true,
        hasParticipant: true,
        status: 'RUNNING',
        ...confirmed,
        profile_confirmed_at: null,
      })
    ).toBe('biodata');
  });

  it('asks only once inside a bundle after Data Diri is confirmed', () => {
    expect(
      planWelcomeNext({
        isBundle: true,
        hasParticipant: true,
        status: 'RUNNING',
        ...confirmed,
      })
    ).toBe('start_bundle');
    expect(
      planWelcomeNext({
        isBundle: false,
        hasParticipant: true,
        status: 'RUNNING',
        ...confirmed,
      })
    ).toBe('continue');
  });

  it('does not block a participant who already finished', () => {
    expect(
      planWelcomeNext({
        isBundle: true,
        hasParticipant: true,
        status: 'COMPLETED',
        profile_confirmed_at: null,
      })
    ).toBe('already_completed');
    expect(
      redirectForMissingOpening({
        status: 'COMPLETED',
        stage: 'questions',
        isBundle: true,
        hasParticipant: true,
        profile_confirmed_at: null,
      })
    ).toBeNull();
  });

  it('pulls an in-progress candidate back to Data Diri before the next question', () => {
    expect(
      redirectForMissingOpening({
        status: 'RUNNING',
        stage: 'questions',
        isBundle: true,
        hasParticipant: true,
        ...confirmed,
        profile_confirmed_at: null,
      })
    ).toEqual({ stage: 'biodata', resumeStage: 'questions' });
    expect(
      redirectForMissingOpening({
        status: 'RUNNING',
        stage: 'instruction',
        isBundle: false,
        hasParticipant: true,
        ...confirmed,
      })
    ).toBeNull();
    expect(
      redirectForMissingOpening({
        status: 'RUNNING',
        stage: 'clinician_wait',
        isBundle: true,
        hasParticipant: true,
        profile_confirmed_at: null,
      })
    ).toEqual({ stage: 'biodata', resumeStage: 'clinician_wait' });
    expect(
      redirectForMissingOpening({
        status: 'RUNNING',
        stage: 'welcome',
        isBundle: true,
        hasParticipant: true,
        profile_confirmed_at: null,
      })
    ).toBeNull();
  });
});
