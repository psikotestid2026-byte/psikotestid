'use server';

import { sql } from '@/lib/neon';
import { requireSession } from '@/lib/authGuards';
import { getAssessmentSecret, mintAssessmentToken, verifyAssessmentToken } from '@/lib/assessmentToken';
import { loadRequiredTestsContext } from '@/lib/bundleCompletion';
import { msdtTestIdToSkip } from '@/lib/requiredTests';
import { normalizeParticipantText, openingNeedsAnswers, resolveParticipantProfile } from '@/lib/participantOpening';
import { testDisplayName } from '@/lib/testDisplayNames';

export async function submitBiodata(
  campaignId: number,
  fullName: string,
  email: string,
  phoneNumber?: string,
  nik?: string,
  position?: string,
  dateOfBirth?: string,
  companyName?: string,
  city?: string
) {
  const cleanEmail = email.trim().toLowerCase();

  // 1. Fetch Campaign information
  const campaignRows = await sql`
    SELECT id, customer_id, registration_type, campaign_mode, is_active, valid_until 
    FROM campaigns 
    WHERE id = ${campaignId} 
    LIMIT 1
  `;
  if (campaignRows.length === 0) {
    throw new Error('CAMPAIGN_NOT_FOUND');
  }

  const campaign = campaignRows[0];
  if (!campaign.is_active) {
    throw new Error('CAMPAIGN_INACTIVE');
  }

  if (campaign.valid_until && new Date(campaign.valid_until) < new Date()) {
    throw new Error('CAMPAIGN_EXPIRED');
  }

  const issuerCompany = await loadIssuerCompanyName(Number(campaign.customer_id));
  const profile = resolveParticipantProfile({
    fullName,
    email: cleanEmail,
    phone: phoneNumber,
    position,
    company: issuerCompany || companyName,
    birthDate: dateOfBirth,
    city,
  });

  // 2. Check if candidate with this email has already registered for this campaign
  const existingRows = await sql`
    SELECT id, status, phone_number, position, date_of_birth, company_name, city, profile_confirmed_at
    FROM participants
    WHERE campaign_id = ${campaignId} AND LOWER(email) = ${cleanEmail}
    LIMIT 1
  `;

  if (existingRows.length > 0) {
    const existing = existingRows[0];
    if (existing.status === 'COMPLETED') {
      return { success: false, error: 'ALREADY_COMPLETED' };
    }
    if (!profile.ok) return { success: false, error: profile.error };
    const saved = profile.profile;
    // Returning candidate confirms or edits Data Diri. Quota was already reserved.
    await sql`
      UPDATE participants
      SET full_name = ${saved.name},
          email = ${saved.email},
          phone_number = ${saved.phone},
          position = ${saved.position || null},
          company_name = ${saved.company},
          date_of_birth = ${saved.birthDate}::date,
          city = ${saved.city},
          profile_confirmed_at = COALESCE(profile_confirmed_at, NOW()),
          nik = COALESCE(${nik || null}, nik),
          started_at = COALESCE(started_at, NOW())
      WHERE id = ${existing.id}
    `;
    return {
      success: true,
      participantId: existing.id,
      phone: saved.phone,
      position: saved.position,
      birthDate: saved.birthDate,
      company: saved.company,
      city: saved.city,
      name: saved.name,
      email: saved.email,
      assessmentToken: mintForParticipant(Number(existing.id), Number(campaignId), saved.email, saved.name),
    };
  }

  // 3. Candidate is NOT yet registered
  const regType = campaign.registration_type || 'OPEN_LINK';

  // If campaign is PRE_REGISTERED and candidate is not registered upfront by HR, reject
  if (regType === 'PRE_REGISTERED') {
    return { success: false, error: 'NOT_PRE_REGISTERED' };
  }

  if (!profile.ok) return { success: false, error: profile.error };
  const saved = profile.profile;

  // 4. OPEN_LINK Campaign: Perform Atomic Quota Check & Reservation
  const customerId = campaign.customer_id;
  const assignedTests = await sql`
    SELECT ct.test_id, mt.name as test_name, mt.code as test_code
    FROM campaign_tests ct
    JOIN master_tests mt ON ct.test_id = mt.id
    WHERE ct.campaign_id = ${campaignId}
  `;

  if (assignedTests.length === 0) {
    return { success: false, error: 'NO_TESTS_ASSIGNED' };
  }

  const quotaCtx = await loadRequiredTestsContext();
  const skipMsdtId = msdtTestIdToSkip(
    {
      campaign_mode: campaign.campaign_mode,
      tests: assignedTests.map((test) => ({ test_id: Number(test.test_id), code: test.test_code })),
    },
    { job_level_code: 'STAF' },
    quotaCtx
  );
  const billableTests = assignedTests.filter((test) => Number(test.test_id) !== skipMsdtId);

  // Track deducted test IDs for rollback in case of partial failure
  const deductedTestIds: number[] = [];

  for (const testItem of billableTests) {
    // Atomic update: only decrements quota if quota >= 1
    const updateResult = await sql`
      UPDATE customer_test_quotas 
      SET quota = quota - 1, updated_at = NOW()
      WHERE customer_id = ${customerId} AND test_id = ${testItem.test_id} AND quota >= 1
      RETURNING quota
    `;

    if (updateResult.length === 0) {
      // Quota exhausted! Rollback any quota deducted in previous loop iterations
      for (const revertedTestId of deductedTestIds) {
        await sql`
          UPDATE customer_test_quotas
          SET quota = quota + 1, updated_at = NOW()
          WHERE customer_id = ${customerId} AND test_id = ${revertedTestId}
        `;
      }
      return { success: false, error: 'KUOTA_HABIS' };
    }

    deductedTestIds.push(testItem.test_id);

    // Record ledger transaction
    await sql`
      INSERT INTO quota_transactions (
        customer_id,
        test_id,
        quantity,
        type,
        description
      ) VALUES (
        ${customerId},
        ${testItem.test_id},
        -1,
        'USAGE',
        ${`Penggunaan 1 Kuota Tes ${testDisplayName(testItem.test_code, testItem.test_name)} (Self-Registration via Open Link)`}
      )
    `;
  }

  // 5. Insert new participant record with registration_source = 'OPEN_LINK'
  const result = await sql`
    INSERT INTO participants (
      campaign_id, full_name, email, phone_number, position, company_name, date_of_birth, city, nik,
      registration_source, status, started_at, profile_confirmed_at
    )
    VALUES (
      ${campaignId}, ${saved.name}, ${saved.email}, ${saved.phone}, ${saved.position || null}, ${saved.company},
      ${saved.birthDate}::date, ${saved.city}, ${nik || null},
      'OPEN_LINK', 'RUNNING', NOW(), NOW()
    )
    RETURNING id
  `;

  return {
    success: true,
    participantId: result[0].id,
    phone: saved.phone,
    position: saved.position,
    birthDate: saved.birthDate,
    company: saved.company,
    city: saved.city,
    name: saved.name,
    email: saved.email,
    assessmentToken: mintForParticipant(Number(result[0].id), Number(campaignId), saved.email, saved.name),
  };
}

function mintForParticipant(participantId: number, campaignId: number, email: string, name: string) {
  try {
    return mintAssessmentToken(
      { pid: participantId, cid: campaignId, email, name },
      getAssessmentSecret()
    );
  } catch (err) {
    console.error('Failed to mint assessment token:', err);
    return null;
  }
}

export async function submitTestResult(participantId: number, testId: number, answers: any) {
  const auth = await requireSession();
  if (!auth.ok) throw new Error('Unauthorized');

  const participantData = await sql`
    SELECT c.customer_id, LOWER(p.email) AS participant_email
    FROM participants p
    JOIN campaigns c ON p.campaign_id = c.id
    WHERE p.id = ${participantId}
  `;
  
  const customerId = participantData[0]?.customer_id;
  if (!customerId) throw new Error('Participant not found');
  if (participantData[0].participant_email !== auth.email) {
    throw new Error('Unauthorized');
  }

  // Note: Quota was already reserved at participant registration (via submitBiodata or addCandidateToCampaign).

  // Calculate scoring data if test is DISC or WPT
  const testInfo = await sql`SELECT code FROM master_tests WHERE id = ${testId}`;
  let scoringData = null;
  if (testInfo[0]) {
    const code = testInfo[0].code.toLowerCase();
    if (code === 'disc') {
      const { calculateDiscScore } = await import('@/lib/scoring/disc');
      scoringData = calculateDiscScore(answers);
    } else if (code === 'wpt') {
      const { calculateWptScore } = await import('@/lib/scoring/wpt');
      scoringData = calculateWptScore(answers);
    }
  }

  // Insert result (upsert in case of retry)
  const finalScoringData = scoringData || {
    completed: true,
    total_answers: Object.keys(answers || {}).length,
    completed_at: new Date().toISOString()
  };

  await sql`
    INSERT INTO test_results (participant_id, test_id, raw_answers, scoring_data)
    VALUES (${participantId}, ${testId}, ${answers}, ${JSON.stringify(finalScoringData)}::jsonb)
    ON CONFLICT (participant_id, test_id)
    DO UPDATE SET raw_answers = ${answers}, scoring_data = ${JSON.stringify(finalScoringData)}::jsonb
  `;
}

export async function markTestCompleted(participantId: number) {
  const auth = await requireSession();
  if (!auth.ok) throw new Error('Unauthorized');

  const rows = await sql`
    SELECT LOWER(email) AS email FROM participants WHERE id = ${participantId} LIMIT 1
  `;
  if (!rows.length || rows[0].email !== auth.email) {
    throw new Error('Unauthorized');
  }

  await sql`
    UPDATE participants 
    SET status = 'COMPLETED', completed_at = NOW() 
    WHERE id = ${participantId}
  `;

  // Trigger HR Email notification asynchronously with attached PDF report
  try {
    const { sendParticipantCompletedEmailToHr } = await import('@/lib/email');
    sendParticipantCompletedEmailToHr(participantId).catch((err) => {
      console.error('Async HR Completed Email Trigger Error:', err);
    });
  } catch (err) {
    console.error('Failed to load email helper in markTestCompleted:', err);
  }
}

/**
 * Saves Data Diri for a participant who already has a row.
 * Submitted values replace the stored ones. Completed participants are not updated.
 */
export async function saveOpeningProfile(
  participantId: number,
  profileInput: {
    fullName: string;
    email: string;
    phoneNumber: string;
    position: string;
    dateOfBirth: string;
    companyName: string;
    city: string;
  },
  assessmentToken?: string
) {
  try {
    const owned = await loadOwnedParticipant(participantId, assessmentToken);
    if (owned.status === 'COMPLETED') {
      return {
        success: true as const,
        alreadyCompleted: true,
        phone: owned.phone_number || '',
        position: owned.position || '',
        birthDate: owned.date_of_birth || '',
        company: owned.company_name || '',
        city: owned.city || '',
        name: owned.full_name || '',
        email: owned.email || '',
      };
    }
    const issuerCompany = await loadIssuerCompanyNameForCampaign(Number(owned.campaign_id));
    const profile = resolveParticipantProfile({
      fullName: profileInput.fullName,
      email: profileInput.email,
      phone: profileInput.phoneNumber,
      position: profileInput.position,
      company: issuerCompany || profileInput.companyName,
      birthDate: profileInput.dateOfBirth,
      city: profileInput.city,
    });
    if (!profile.ok) return { success: false as const, alreadyCompleted: false, error: profile.error };
    const saved = profile.profile;

    const clash = await sql`
      SELECT id FROM participants
      WHERE campaign_id = ${owned.campaign_id}
        AND LOWER(email) = ${saved.email}
        AND id <> ${participantId}
      LIMIT 1
    `;
    if (clash.length > 0) {
      return {
        success: false as const,
        alreadyCompleted: false,
        error: 'Email ini sudah digunakan pada sesi asesmen ini.',
      };
    }

    const updated = await sql`
      UPDATE participants
      SET full_name = ${saved.name},
          email = ${saved.email},
          phone_number = ${saved.phone},
          position = ${saved.position || null},
          company_name = ${saved.company},
          date_of_birth = ${saved.birthDate}::date,
          city = ${saved.city},
          profile_confirmed_at = COALESCE(profile_confirmed_at, NOW())
      WHERE id = ${participantId}
        AND status <> 'COMPLETED'
      RETURNING id
    `;
    if (!updated.length) {
      return {
        success: true as const,
        alreadyCompleted: true,
        phone: saved.phone,
        position: saved.position,
        birthDate: saved.birthDate,
        company: saved.company,
        city: saved.city,
        name: saved.name,
        email: saved.email,
      };
    }
    return {
      success: true as const,
      alreadyCompleted: false,
      phone: saved.phone,
      position: saved.position,
      birthDate: saved.birthDate,
      company: saved.company,
      city: saved.city,
      name: saved.name,
      email: saved.email,
      assessmentToken: mintForParticipant(Number(participantId), Number(owned.campaign_id), saved.email, saved.name),
    };
  } catch (err) {
    if (err instanceof Error && err.message === 'Unauthorized') throw err;
    console.error('saveOpeningProfile error:', err);
    return { success: false as const, alreadyCompleted: false, error: 'Gagal menyimpan data. Silakan coba lagi.' };
  }
}

/**
 * Marks a mandatory-bundle session as started once Data Diri has been confirmed.
 * Completed participants are not updated and are not asked again.
 */
export async function startBundleSession(participantId: number, assessmentToken?: string) {
  const owned = await loadOwnedParticipant(participantId, assessmentToken);
  if (owned.status === 'COMPLETED') {
    return { success: true as const, alreadyCompleted: true };
  }
  if (openingNeedsAnswers(owned)) {
    return {
      success: false as const,
      alreadyCompleted: false,
      code: 'OPENING_REQUIRED' as const,
      error: 'Lengkapi data diri Anda sebelum memulai asesmen.',
    };
  }

  await sql`
    UPDATE participants
    SET started_at = COALESCE(started_at, NOW())
    WHERE id = ${participantId}
  `;
  return { success: true as const, alreadyCompleted: false };
}

/** Company that owns the campaign link. Empty when the client record has no name. */
async function loadIssuerCompanyName(customerId: number): Promise<string> {
  if (!customerId) return '';
  const rows = await sql`
    SELECT company_name FROM customers WHERE id = ${customerId} LIMIT 1
  `;
  return normalizeParticipantText(String(rows[0]?.company_name || ''));
}

async function loadIssuerCompanyNameForCampaign(campaignId: number): Promise<string> {
  const rows = await sql`
    SELECT customer_id FROM campaigns WHERE id = ${campaignId} LIMIT 1
  `;
  return loadIssuerCompanyName(Number(rows[0]?.customer_id || 0));
}

async function loadOwnedParticipant(participantId: number, assessmentToken?: string) {
  const verified = assessmentToken
    ? verifyAssessmentToken(assessmentToken, safeAssessmentSecret())
    : null;
  if (assessmentToken) {
    if (!verified || verified.pid !== Number(participantId)) throw new Error('Unauthorized');
    const rows = await sql`
      SELECT id, campaign_id, status, full_name, email, phone_number, position, company_name, date_of_birth, city, profile_confirmed_at
      FROM participants
      WHERE id = ${participantId}
        AND campaign_id = ${verified.cid}
        AND LOWER(email) = ${verified.email}
      LIMIT 1
    `;
    if (!rows.length) throw new Error('Unauthorized');
    return rows[0];
  }

  const auth = await requireSession();
  if (!auth.ok) throw new Error('Unauthorized');

  const rows = await sql`
    SELECT id, campaign_id, status, full_name, email, phone_number, position, company_name, date_of_birth, city, profile_confirmed_at
    FROM participants
    WHERE id = ${participantId} AND LOWER(email) = ${auth.email}
    LIMIT 1
  `;
  if (!rows.length) throw new Error('Unauthorized');
  return rows[0];
}

function safeAssessmentSecret(): string {
  try {
    return getAssessmentSecret();
  } catch {
    return '';
  }
}
