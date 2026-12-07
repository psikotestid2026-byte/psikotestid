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
  company_name: string | null;
  date_of_birth: string | null;
  city: string | null;
  profile_confirmed_at: string | null;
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
    customers: [{ id: 9, company_name: 'PT Contoh' }],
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

    if (q.includes('from customers')) {
      return state.customers.filter((customer) => customer.id === Number(values[0]));
    }

    if (q.includes('from campaigns')) {
      return state.campaigns.filter((campaign) => campaign.id === Number(values[0]));
    }

    if (q.includes('from participants') && q.includes('id <>')) {
      const campaignId = Number(values[0]);
      const email = String(values[1]).toLowerCase();
      const excludeId = Number(values[2]);
      return state.participants.filter(
        (row) => row.campaign_id === campaignId && row.email.toLowerCase() === email && row.id !== excludeId
      );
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

    if (q.includes('update participants') && q.includes('full_name') && q.includes('nik')) {
      const [fullName, email, phone, position, company, birthDate, city, nik, id] = values;
      const row = state.participants.find((item) => item.id === Number(id));
      if (!row) return [];
      row.full_name = String(fullName);
      row.email = String(email);
      row.phone_number = phone == null ? null : String(phone);
      row.position = position == null ? null : String(position);
      row.company_name = company == null ? null : String(company);
      row.date_of_birth = birthDate == null ? null : String(birthDate);
      row.city = city == null ? null : String(city);
      if (nik) row.nik = String(nik);
      if (!row.profile_confirmed_at) row.profile_confirmed_at = 'confirmed';
      if (!row.started_at) row.started_at = 'started';
      return [];
    }

    if (q.includes('update participants') && q.includes('full_name') && q.includes('status <>')) {
      const [fullName, email, phone, position, company, birthDate, city, id] = values;
      const row = state.participants.find((item) => item.id === Number(id) && item.status !== 'COMPLETED');
      if (!row) return [];
      row.full_name = String(fullName);
      row.email = String(email);
      row.phone_number = phone == null ? null : String(phone);
      row.position = position == null ? null : String(position);
      row.company_name = company == null ? null : String(company);
      row.date_of_birth = birthDate == null ? null : String(birthDate);
      row.city = city == null ? null : String(city);
      if (!row.profile_confirmed_at) row.profile_confirmed_at = 'confirmed';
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
      const [campaignId, fullName, email, phone, position, company, birthDate, city, nik] = values;
      const row: Participant = {
        id: state.nextId++,
        campaign_id: Number(campaignId),
        full_name: String(fullName),
        email: String(email),
        phone_number: phone == null ? null : String(phone),
        position: position == null ? null : String(position),
        company_name: company == null ? null : String(company),
        date_of_birth: birthDate == null ? null : String(birthDate),
        city: city == null ? null : String(city),
        profile_confirmed_at: 'confirmed',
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
    company_name: null,
    date_of_birth: null,
    city: null,
    profile_confirmed_at: null,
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

  it('creates a participant only after Data Diri is valid, and reserves quota once', async () => {
    const created = await submitBiodata(
      1,
      'Sari Wulandari',
      'Sari@Example.com',
      '+62 812-3456-7890',
      '',
      '  Supervisor   Operasional ',
      '1990-05-15',
      ' PT Contoh ',
      ' Bandung '
    );
    expect(created).toMatchObject({
      success: true,
      phone: '+6281234567890',
      position: 'Supervisor Operasional',
      birthDate: '1990-05-15',
      company: 'PT Contoh',
      city: 'Bandung',
    });
    expect(harness.state.participants).toHaveLength(1);
    expect(harness.state.participants[0]).toMatchObject({
      email: 'sari@example.com',
      phone_number: '+6281234567890',
      position: 'Supervisor Operasional',
      company_name: 'PT Contoh',
      date_of_birth: '1990-05-15',
      city: 'Bandung',
      profile_confirmed_at: 'confirmed',
      status: 'RUNNING',
    });
    expect(harness.state.quotaWrites).toBe(1);
    expect(harness.state.ledger).toBe(1);
    expect(harness.state.quota).toBe(4);
  });

  it('rejects an invalid phone, email, or birth date before touching quota, and allows a blank posisi', async () => {
    const badPhone = await submitBiodata(1, 'Sari', 'sari@example.com', '12345', '', 'Staf', '1990-05-15', 'PT Contoh', 'Bandung');
    expect(badPhone).toMatchObject({ success: false });
    const blankPosition = await submitBiodata(1, 'Sari', 'sari@example.com', '081234567890', '', '', '1990-05-15', 'PT Contoh', 'Bandung');
    expect(blankPosition).toMatchObject({ success: true, position: '' });
    harness.state.participants = [];
    harness.state.quota = 5;
    harness.state.quotaWrites = 0;
    harness.state.ledger = 0;
    const letters = await submitBiodata(1, 'Sari', 'bukan-email', '+08123456789', '', 'Staf', '1990-05-15', 'PT Contoh', 'Bandung');
    expect(letters).toMatchObject({ success: false });
    const badBirth = await submitBiodata(1, 'Sari', 'sari@example.com', '081234567890', '', 'Staf', '2020-06-01', 'PT Contoh', 'Bandung');
    expect(badBirth).toMatchObject({ success: false });
    const futureBirth = await submitBiodata(1, 'Sari', 'sari@example.com', '081234567890', '', 'Staf', '2099-01-01', 'PT Contoh', 'Bandung');
    expect(futureBirth).toMatchObject({ success: false });
    const missingCity = await submitBiodata(1, 'Sari', 'sari@example.com', '081234567890', '', 'Staf', '1990-05-15', 'PT Contoh', '');
    expect(missingCity).toMatchObject({ success: false });
    expect(harness.state.participants).toHaveLength(0);
    expect(harness.state.quotaWrites).toBe(0);
    expect(harness.state.quota).toBe(5);
  });

  it('lets a returning candidate edit the stored phone, posisi, company, and city', async () => {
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
      '2001-01-01',
      'PT Baru',
      'Surabaya'
    );
    expect(updated).toMatchObject({
      success: true,
      phone: '+628000000000',
      position: 'Analis',
      birthDate: '2001-01-01',
      company: 'PT Contoh',
      city: 'Surabaya',
    });
    expect(harness.state.participants[0]).toMatchObject({
      phone_number: '+628000000000',
      position: 'Analis',
      company_name: 'PT Contoh',
      date_of_birth: '2001-01-01',
      city: 'Surabaya',
      profile_confirmed_at: 'confirmed',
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

  it('requires Data Diri once, then starts the bundle without asking again', async () => {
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

    const missingBirth = await saveOpeningProfile(
      row.id,
      {
        fullName: 'Budi Santoso',
        email: 'budi@example.com',
        phoneNumber: '081234567890',
        position: '',
        dateOfBirth: '',
        companyName: 'PT Contoh',
        city: 'Bandung',
      },
      token
    );
    expect(missingBirth).toMatchObject({ success: false });
    expect(row.phone_number).toBeNull();
    expect(row.date_of_birth).toBeNull();

    const saved = await saveOpeningProfile(
      row.id,
      {
        fullName: 'Budi Santoso',
        email: 'budi@example.com',
        phoneNumber: '081234567890',
        position: '',
        dateOfBirth: '1990-05-15',
        companyName: 'PT Contoh',
        city: 'Bandung',
      },
      token
    );
    expect(saved).toMatchObject({
      success: true,
      alreadyCompleted: false,
      phone: '081234567890',
      position: '',
      birthDate: '1990-05-15',
      company: 'PT Contoh',
      city: 'Bandung',
    });
    expect(row.position).toBeNull();
    expect(row.full_name).toBe('Budi Santoso');
    expect(row.profile_confirmed_at).toBe('confirmed');

    const started = await startBundleSession(row.id, token);
    expect(started).toEqual({ success: true, alreadyCompleted: false });
    expect(row.started_at).toBe('started');
  });

  it('saves an edit and does not ask again after confirmation', async () => {
    const row = addParticipant({
      id: 21,
      campaign_id: 2,
      email: 'citra@example.com',
      phone_number: '+6281234567890',
      position: 'Manajer Operasi',
      company_name: 'PT Lama',
      date_of_birth: '1990-05-15',
      city: 'Jakarta',
      profile_confirmed_at: 'confirmed',
    });
    const token = tokenFor(row);
    const startedBefore = await startBundleSession(row.id, token);
    expect(startedBefore).toEqual({ success: true, alreadyCompleted: false });

    const saved = await saveOpeningProfile(
      row.id,
      {
        fullName: 'Citra',
        email: 'citra@example.com',
        phoneNumber: '081200000000',
        position: 'Posisi Lain',
        dateOfBirth: '2001-01-01',
        companyName: 'PT Baru',
        city: 'Surabaya',
      },
      token
    );
    expect(saved).toMatchObject({
      phone: '081200000000',
      position: 'Posisi Lain',
      birthDate: '2001-01-01',
      company: 'PT Contoh',
      city: 'Surabaya',
    });
    expect(row.phone_number).toBe('081200000000');
    expect(row.position).toBe('Posisi Lain');
    expect(row.company_name).toBe('PT Contoh');
    expect(row.city).toBe('Surabaya');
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
    const saved = await saveOpeningProfile(
      row.id,
      {
        fullName: 'Lama',
        email: 'lama@example.com',
        phoneNumber: '081234567890',
        position: 'Staf',
        dateOfBirth: '1990-05-15',
        companyName: 'PT Contoh',
        city: 'Bandung',
      },
      token
    );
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
