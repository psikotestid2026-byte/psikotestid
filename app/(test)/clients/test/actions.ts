'use server';

import { sql } from '@/lib/neon';
import { requireSession } from '@/lib/authGuards';
import { getAssessmentSecret, mintAssessmentToken, verifyAssessmentToken } from '@/lib/assessmentToken';
import { loadRequiredTestsContext } from '@/lib/bundleCompletion';
import { msdtTestIdToSkip } from '@/lib/requiredTests';
import { openingNeedsAnswers, resolveOpeningProfile } from '@/lib/participantOpening';

export async function submitBiodata(
  campaignId: number,
  fullName: string,
  email: string,
  phoneNumber?: string,
  nik?: string,
  position?: string,
  dateOfBirth?: string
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

  // 2. Check if candidate with this email has already registered for this campaign
  const existingRows = await sql`
    SELECT id, status, phone_number, position, date_of_birth FROM participants
    WHERE campaign_id = ${campaignId} AND LOWER(email) = ${cleanEmail}
    LIMIT 1
  `;

  if (existingRows.length > 0) {
    const existing = existingRows[0];
    if (existing.status === 'COMPLETED') {
      return { success: false, error: 'ALREADY_COMPLETED' };
    }
    const opening = resolveOpeningProfile(existing, { phone: phoneNumber, position, birthDate: dateOfBirth });
    if (!opening.ok) return { success: false, error: opening.error };
    // Candidate already registered: fill only missing opening answers. No quota deduction.
    await sql`
      UPDATE participants
      SET full_name = ${fullName},
          phone_number = ${opening.phone},
          position = ${opening.position},
          date_of_birth = ${opening.birthDate}::date,
          nik = COALESCE(${nik || null}, nik),
          started_at = COALESCE(started_at, NOW())
      WHERE id = ${existing.id}
    `;
    return {
      success: true,
      participantId: existing.id,
      phone: opening.phone,
      position: opening.position,
      birthDate: opening.birthDate,
      assessmentToken: mintForParticipant(Number(existing.id), Number(campaignId), cleanEmail, fullName),
    };
  }

  // 3. Candidate is NOT yet registered
  const regType = campaign.registration_type || 'OPEN_LINK';

  // If campaign is PRE_REGISTERED and candidate is not registered upfront by HR, reject
  if (regType === 'PRE_REGISTERED') {
    return { success: false, error: 'NOT_PRE_REGISTERED' };
  }

  const opening = resolveOpeningProfile({}, { phone: phoneNumber, position, birthDate: dateOfBirth });
  if (!opening.ok) return { success: false, error: opening.error };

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
        ${`Penggunaan 1 Kuota Tes ${testItem.test_code.toUpperCase()} (Self-Registration via Open Link)`}
      )
    `;
  }

  // 5. Insert new participant record with registration_source = 'OPEN_LINK'
  const result = await sql`
    INSERT INTO participants (
      campaign_id, full_name, email, phone_number, position, date_of_birth, nik, registration_source, status, started_at
    )
    VALUES (
      ${campaignId}, ${fullName}, ${cleanEmail}, ${opening.phone}, ${opening.position}, ${opening.birthDate}::date, ${nik || null},
      'OPEN_LINK', 'RUNNING', NOW()
    )
    RETURNING id
  `;

  return {
    success: true,
    participantId: result[0].id,
    phone: opening.phone,
    position: opening.position,
    birthDate: opening.birthDate,
    assessmentToken: mintForParticipant(Number(result[0].id), Number(campaignId), cleanEmail, fullName),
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
 * Saves posisi, nomor telepon, and tanggal lahir for a pre-registered participant.
 * A value that is already stored is left unchanged. Completed participants are not updated.
 */
export async function saveOpeningProfile(
  participantId: number,
  phoneNumber: string,
  position: string,
  dateOfBirth: string,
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
      };
    }
    const opening = resolveOpeningProfile(owned, { phone: phoneNumber, position, birthDate: dateOfBirth });
    if (!opening.ok) return { success: false as const, alreadyCompleted: false, error: opening.error };

    const updated = await sql`
      UPDATE participants
      SET phone_number = ${opening.phone},
          position = ${opening.position},
          date_of_birth = ${opening.birthDate}::date
      WHERE id = ${participantId}
        AND status <> 'COMPLETED'
      RETURNING id
    `;
    if (!updated.length) {
      return {
        success: true as const,
        alreadyCompleted: true,
        phone: opening.phone,
        position: opening.position,
        birthDate: opening.birthDate,
      };
    }
    return {
      success: true as const,
      alreadyCompleted: false,
      phone: opening.phone,
      position: opening.position,
      birthDate: opening.birthDate,
    };
  } catch (err) {
    if (err instanceof Error && err.message === 'Unauthorized') throw err;
    console.error('saveOpeningProfile error:', err);
    return { success: false as const, alreadyCompleted: false, error: 'Gagal menyimpan data. Silakan coba lagi.' };
  }
}

/**
 * Marks a mandatory-bundle session as started once posisi, nomor telepon, and tanggal lahir are present.
 * Completed participants are not updated and are not asked for missing opening answers.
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
      error: 'Lengkapi posisi, nomor telepon, dan tanggal lahir sebelum memulai tes.',
    };
  }

  await sql`
    UPDATE participants
    SET started_at = COALESCE(started_at, NOW())
    WHERE id = ${participantId}
  `;
  return { success: true as const, alreadyCompleted: false };
}

async function loadOwnedParticipant(participantId: number, assessmentToken?: string) {
  const verified = assessmentToken
    ? verifyAssessmentToken(assessmentToken, safeAssessmentSecret())
    : null;
  if (assessmentToken) {
    if (!verified || verified.pid !== Number(participantId)) throw new Error('Unauthorized');
    const rows = await sql`
      SELECT id, status, phone_number, position, date_of_birth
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
    SELECT id, status, phone_number, position, date_of_birth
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
