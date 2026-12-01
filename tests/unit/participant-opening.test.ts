import { describe, expect, it } from 'vitest';
import {
  PHONE_REQUIRED_MESSAGE,
  POSITION_MAX_LENGTH,
  POSITION_REQUIRED_MESSAGE,
  isValidParticipantPhone,
  isValidParticipantPosition,
  normalizeParticipantPhone,
  openingFormErrors,
  openingNeedsAnswers,
  planWelcomeNext,
  redirectForMissingOpening,
  resolveOpeningProfile,
} from '@/lib/participantOpening';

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

describe('opening profile resolution', () => {
  it('keeps a stored phone and position instead of overwriting them', () => {
    const resolved = resolveOpeningProfile(
      { phone_number: '0812-3456-7890', position: 'Analis SDM' },
      { phone: '+628000000000', position: 'Posisi Baru' }
    );
    expect(resolved).toEqual({ ok: true, phone: '0812-3456-7890', position: 'Analis SDM' });
  });

  it('fills only the missing field and normalizes the new answer', () => {
    const resolved = resolveOpeningProfile(
      { phone_number: '081234567890', position: '' },
      { phone: '000', position: '  Supervisor   Operasional ' }
    );
    expect(resolved).toEqual({
      ok: true,
      phone: '081234567890',
      position: 'Supervisor Operasional',
    });
  });

  it('rejects an invalid new phone or a blank position', () => {
    expect(resolveOpeningProfile({}, { phone: '123', position: 'Staf' })).toEqual({
      ok: false,
      error: PHONE_REQUIRED_MESSAGE,
    });
    expect(resolveOpeningProfile({}, { phone: '081234567890', position: '-' })).toEqual({
      ok: false,
      error: POSITION_REQUIRED_MESSAGE,
    });
  });

  it('asks again only for fields that are missing or invalid', () => {
    expect(openingNeedsAnswers({ phone_number: '081234567890', position: 'Staf' })).toBe(false);
    expect(openingNeedsAnswers({ phone_number: '081234567890', position: null })).toBe(true);
    expect(openingNeedsAnswers({ phone_number: 'abc', position: 'Staf' })).toBe(true);
    expect(
      openingFormErrors({
        phone: '081234567890',
        position: '',
        phoneLocked: true,
        positionLocked: false,
      })
    ).toEqual({ position: POSITION_REQUIRED_MESSAGE });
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
      })
    ).toBe('biodata');
  });

  it('skips the bundle form when both answers are already stored', () => {
    expect(
      planWelcomeNext({
        isBundle: true,
        hasParticipant: true,
        status: 'RUNNING',
        phone_number: '+6281234567890',
        position: 'Manajer Operasi',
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
