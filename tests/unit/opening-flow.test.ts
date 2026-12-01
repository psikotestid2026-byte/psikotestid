import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mintAssessmentToken, getAssessmentSecret } from '@/lib/assessmentToken';

if ((process.env.NEXTAUTH_SECRET || '').length < 16) {
  process.env.NEXTAUTH_SECRET = 'unit-test-opening-secret';
}

type Participant = {
  id: number;
  campaign_id: number;
  full_name: string;
  email: string;
  phone_number: string | null;
  position: string | null;
  date_of_birth: string | null;
  nik: string | null;
  status: string;
  started_at: string | null;
};

const harness = vi.hoisted(() => {
  const state = {
    sessionEmail: 'bundle@example.com',
    quota: 5,
    quotaWrites: 0,
    ledger: 0,
    nextId: 100,
    participants: [] as Participant[],
    campaigns: [
      {
        id: 1,
        customer_id: 9,
        registration_type: 'OPEN_LINK',
        campaign_mode: 'OPEN',
        is_active: true,
        valid_until: null,
      },
      {
        id: 2,
        customer_id: 9,
        registration_type: 'PRE_REGISTERED',
        campaign_mode: 'MANDATORY_BUNDLE',
        is_active: true,
        valid_until: null,
      },
    ],
  };

  function reset() {
    state.sessionEmail = 'bundle@example.com';
    state.quota = 5;
    state.quotaWrites = 0;
    state.ledger = 0;
    state.nextId = 100;
    state.participants = [];
  }

  async function sql(strings: TemplateStringsArray, ...values: unknown[]) {
    const q = strings.join(' ').replace(/\s+/g, ' ').trim().toLowerCase();

    if (q.includes('from campaigns')) {
      return state.campaigns.filter((campaign) => campaign.id === Number(values[0]));
    }

    if (q.includes('from participants') && q.includes('where campaign_id') && !q.includes('where id')) {
      const campaignId = Number(values[0]);
      const email = String(values[1]);
      return state.participants.filter((row) => row.campaign_id === campaignId && row.email === email);
    }

    if (q.includes('from participants') && q.includes('where id')) {
      const id = Number(values[0]);
      const email = String(values[values.length - 1]).toLowerCase();
      const campaignId = values.length >= 3 ? Number(values[1]) : null;
      return state.participants.filter((row) => {
        if (row.id !== id || row.email.toLowerCase() !== email) return false;
        return campaignId == null || row.campaign_id === campaignId;
      });
    }

    if (q.includes('update participants') && q.includes('full_name')) {
      const [fullName, phone, position, birthDate, nik, id] = values;
      const row = state.participants.find((item) => item.id === Number(id));
      if (!row) return [];
      row.full_name = String(fullName);
      row.phone_number = phone == null ? null : String(phone);
      row.position = position == null ? null : String(position);
      row.date_of_birth = birthDate == null ? null : String(birthDate);
      if (nik) row.nik = String(nik);
      if (!row.started_at) row.started_at = 'started';
      return [];
    }

    if (q.includes('update participants') && q.includes('phone_number') && q.includes("status <>")) {
      const [phone, position, birthDate, id] = values;
      const row = state.participants.find((item) => item.id === Number(id) && item.status !== 'COMPLETED');
      if (!row) return [];
      row.phone_number = String(phone);
      row.position = String(position);
      row.date_of_birth = birthDate == null ? null : String(birthDate);
      return [{ id: row.id }];
    }

    if (q.includes('update participants') && q.includes('started_at')) {
      const row = state.participants.find((item) => item.id === Number(values[0]));
      if (!row) return [];
      if (!row.started_at) row.started_at = 'started';
      return [{ id: row.id }];
    }

    if (q.includes('from campaign_tests')) {
      return [{ test_id: 3, test_name: 'DISC', test_code: 'disc' }];
    }
    if (q.includes('jabatan_level_profiles') || q.includes('jabatan_mappings')) return [];

    if (q.includes('update customer_test_quotas') && q.includes('quota - 1')) {
      if (state.quota < 1) return [];
      state.quota -= 1;
      state.quotaWrites += 1;
      return [{ quota: state.quota }];
    }
    if (q.includes('update customer_test_quotas') && q.includes('quota + 1')) {
      state.quota += 1;
      return [];
    }
    if (q.includes('insert into quota_transactions')) {
      state.ledger += 1;
      return [];
    }
    if (q.includes('insert into participants')) {
      const [campaignId, fullName, email, phone, position, birthDate, nik] = values;
      const row: Participant = {
        id: state.nextId++,
        campaign_id: Number(campaignId),
        full_name: String(fullName),
        email: String(email),
        phone_number: phone == null ? null : String(phone),
        position: position == null ? null : String(position),
        date_of_birth: birthDate == null ? null : String(birthDate),
        nik: nik == null ? null : String(nik),
        status: 'RUNNING',
        started_at: 'started',
      };
      state.participants.push(row);
      return [{ id: row.id }];
    }

    throw new Error('Unexpected SQL: ' + q);
  }

  return { state, sql, reset };
});

vi.mock('@/lib/neon', () => ({ sql: harness.sql }));
vi.mock('@/lib/authGuards', () => ({
  requireSession: async () => ({
    ok: true,
    email: harness.state.sessionEmail,
    session: { user: { email: harness.state.sessionEmail } },
  }),
}));

import { saveOpeningProfile, startBundleSession, submitBiodata } from '@/app/(test)/clients/test/actions';

function addParticipant(partial: Partial<Participant> & Pick<Participant, 'id' | 'campaign_id' | 'email'>): Participant {
  const row: Participant = {
    full_name: 'Kandidat',
    phone_number: null,
    position: null,
    date_of_birth: null,
    nik: null,
    status: 'RUNNING',
    started_at: null,
    ...partial,
  };
  harness.state.participants.push(row);
  return row;
}

function tokenFor(row: Participant) {
  return mintAssessmentToken(
    { pid: row.id, cid: row.campaign_id, email: row.email, name: row.full_name },
    getAssessmentSecret()
  );
}

describe('open-mode registration', () => {
  beforeEach(() => harness.reset());

  it('creates a participant only after a valid phone, position, and birth date, and reserves quota once', async () => {
    const created = await submitBiodata(
      1,
      'Sari Wulandari',
      'Sari@Example.com',
      '+62 812-3456-7890',
      '',
      '  Supervisor   Operasional ',
      '1990-05-15'
    );
    expect(created).toMatchObject({
      success: true,
      phone: '+6281234567890',
      position: 'Supervisor Operasional',
      birthDate: '1990-05-15',
    });
    expect(harness.state.participants).toHaveLength(1);
    expect(harness.state.participants[0]).toMatchObject({
      email: 'sari@example.com',
      phone_number: '+6281234567890',
      position: 'Supervisor Operasional',
      date_of_birth: '1990-05-15',
      status: 'RUNNING',
    });
    expect(harness.state.quotaWrites).toBe(1);
    expect(harness.state.ledger).toBe(1);
    expect(harness.state.quota).toBe(4);
  });

  it('rejects invalid phones, a missing position, and a bad birth date before touching quota', async () => {
    const badPhone = await submitBiodata(1, 'Sari', 'sari@example.com', '12345', '', 'Staf', '1990-05-15');
    expect(badPhone).toMatchObject({ success: false });
    const badPosition = await submitBiodata(1, 'Sari', 'sari@example.com', '081234567890', '', '-', '1990-05-15');
    expect(badPosition).toMatchObject({ success: false });
    const letters = await submitBiodata(1, 'Sari', 'sari@example.com', '+08123456789', '', 'Staf', '1990-05-15');
    expect(letters).toMatchObject({ success: false });
    const badBirth = await submitBiodata(1, 'Sari', 'sari@example.com', '081234567890', '', 'Staf', '2020-06-01');
    expect(badBirth).toMatchObject({ success: false });
    const futureBirth = await submitBiodata(1, 'Sari', 'sari@example.com', '081234567890', '', 'Staf', '2099-01-01');
    expect(futureBirth).toMatchObject({ success: false });
    expect(harness.state.participants).toHaveLength(0);
    expect(harness.state.quotaWrites).toBe(0);
    expect(harness.state.quota).toBe(5);
  });

  it('prefills by keeping a stored phone and only writing the missing position', async () => {
    addParticipant({
      id: 7,
      campaign_id: 1,
      email: 'sari@example.com',
      full_name: 'Sari',
      phone_number: '0812-3456-7890',
      position: null,
      date_of_birth: '1992-08-20',
      status: 'RUNNING',
    });
    const updated = await submitBiodata(
      1,
      'Sari Wulandari',
      'sari@example.com',
      '+628000000000',
      '123',
      'Analis',
      '2001-01-01'
    );
    expect(updated).toMatchObject({
      success: true,
      phone: '0812-3456-7890',
      position: 'Analis',
      birthDate: '1992-08-20',
    });
    expect(harness.state.participants[0]).toMatchObject({
      phone_number: '0812-3456-7890',
      position: 'Analis',
      date_of_birth: '1992-08-20',
      started_at: 'started',
    });
    expect(harness.state.quotaWrites).toBe(0);
  });

  it('does not change or block a participant who already finished', async () => {
    const row = addParticipant({
      id: 8,
      campaign_id: 1,
      email: 'done@example.com',
      phone_number: null,
      position: null,
      status: 'COMPLETED',
      started_at: 'earlier',
    });
    const result = await submitBiodata(1, 'Selesai', 'done@example.com', '', '', '');
    expect(result).toEqual({ success: false, error: 'ALREADY_COMPLETED' });
    expect(row.phone_number).toBeNull();
    expect(row.position).toBeNull();
    expect(row.date_of_birth).toBeNull();
    expect(row.status).toBe('COMPLETED');
    expect(row.started_at).toBe('earlier');
    expect(harness.state.quotaWrites).toBe(0);
  });
});

describe('mandatory bundle login', () => {
  beforeEach(() => harness.reset());

  it('requires the missing opening answers and then starts the session', async () => {
    const row = addParticipant({
      id: 20,
      campaign_id: 2,
      email: 'budi@example.com',
      full_name: 'Budi',
      phone_number: null,
      position: 'Staf Keuangan',
    });
    const token = tokenFor(row);

    const blocked = await startBundleSession(row.id, token);
    expect(blocked).toMatchObject({ success: false, code: 'OPENING_REQUIRED' });
    expect(row.started_at).toBeNull();

    const missingBirth = await saveOpeningProfile(row.id, '081234567890', 'Jangan Timpa', '', token);
    expect(missingBirth).toMatchObject({ success: false });
    expect(row.phone_number).toBeNull();
    expect(row.date_of_birth).toBeNull();

    const saved = await saveOpeningProfile(row.id, '081234567890', 'Jangan Timpa', '1990-05-15', token);
    expect(saved).toMatchObject({
      success: true,
      alreadyCompleted: false,
      phone: '081234567890',
      position: 'Staf Keuangan',
      birthDate: '1990-05-15',
    });
    expect(row.position).toBe('Staf Keuangan');
    expect(row.date_of_birth).toBe('1990-05-15');

    const started = await startBundleSession(row.id, token);
    expect(started).toEqual({ success: true, alreadyCompleted: false });
    expect(row.started_at).toBe('started');
  });

  it('skips the questions when phone, position, and birth date are already stored', async () => {
    const row = addParticipant({
      id: 21,
      campaign_id: 2,
      email: 'citra@example.com',
      phone_number: '+6281234567890',
      position: 'Manajer Operasi',
      date_of_birth: '1990-05-15',
    });
    const token = tokenFor(row);
    const saved = await saveOpeningProfile(row.id, '081200000000', 'Posisi Lain', '2001-01-01', token);
    expect(saved).toMatchObject({
      phone: '+6281234567890',
      position: 'Manajer Operasi',
      birthDate: '1990-05-15',
    });
    const started = await startBundleSession(row.id, token);
    expect(started).toEqual({ success: true, alreadyCompleted: false });
    expect(row.phone_number).toBe('+6281234567890');
    expect(row.position).toBe('Manajer Operasi');
    expect(row.date_of_birth).toBe('1990-05-15');
    expect(row.started_at).toBe('started');
  });

  it('does not update or block a finished bundle participant who has no phone or position', async () => {
    const row = addParticipant({
      id: 22,
      campaign_id: 2,
      email: 'lama@example.com',
      phone_number: null,
      position: null,
      status: 'COMPLETED',
    });
    const token = tokenFor(row);
    const saved = await saveOpeningProfile(row.id, '081234567890', 'Staf', '1990-05-15', token);
    expect(saved).toMatchObject({ success: true, alreadyCompleted: true });
    const started = await startBundleSession(row.id, token);
    expect(started).toEqual({ success: true, alreadyCompleted: true });
    expect(row.phone_number).toBeNull();
    expect(row.position).toBeNull();
    expect(row.date_of_birth).toBeNull();
    expect(row.started_at).toBeNull();
    expect(row.status).toBe('COMPLETED');
  });
});
