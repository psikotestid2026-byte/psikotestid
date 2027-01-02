'use server';

import { sql } from '@/lib/neon';
import crypto from 'crypto';
import { assertCustomer } from '@/lib/authGuards';
import { loadRequiredTestsContext } from '@/lib/bundleCompletion';
import { msdtTestIdToSkip } from '@/lib/requiredTests';
import { testDisplayName, testShortLabel } from '@/lib/testDisplayNames';

export async function getClientData(customerId: number) {
  const auth = await assertCustomer();
  if (Number(auth.customer.id) !== Number(customerId)) {
    throw new Error('Unauthorized');
  }

  const [customerInfo, quotas, campaigns, participants, tests, transactions, orders] = await Promise.all([
    sql`SELECT * FROM customers WHERE id = ${customerId}`,
    sql`
      SELECT ctq.*, mt.code as test_code, mt.name as test_name 
      FROM customer_test_quotas ctq
      JOIN master_tests mt ON ctq.test_id = mt.id
      WHERE ctq.customer_id = ${customerId}
    `,
    sql`
      SELECT c.*, 
             COALESCE(
               json_agg(
                 json_build_object(
                   'id', mt.id,
                   'code', mt.code,
                   'name', mt.name
                 )
               ) FILTER (WHERE mt.id IS NOT NULL), '[]'
             ) as selected_tests,
             COALESCE(pc.participant_count, 0)::int as participant_count
      FROM campaigns c
      LEFT JOIN campaign_tests ct ON ct.campaign_id = c.id
      LEFT JOIN master_tests mt ON ct.test_id = mt.id
      LEFT JOIN (
        SELECT campaign_id, COUNT(*)::int as participant_count
        FROM participants
        GROUP BY campaign_id
      ) pc ON pc.campaign_id = c.id
      WHERE c.customer_id = ${customerId}
      GROUP BY c.id, pc.participant_count
      ORDER BY c.created_at DESC
    `,
    sql`
      SELECT p.id, p.campaign_id, p.access_token, p.full_name, p.email, p.phone_number, p.nik,
             p.registration_source, p.gender, p.date_of_birth, p.status, p.started_at, p.completed_at,
             p.created_at, p.username, p.employee_id, p.position, p.unit_work, p.education,
             p.employment_status, p.job_level_code, p.scoring_status, p.recommendation_status,
             p.system_recommendation_status, p.recommendation_score, p.assessor_override, p.assessor_notes, c.title as campaign_title
      FROM participants p 
      JOIN campaigns c ON p.campaign_id = c.id 
      WHERE c.customer_id = ${customerId} 
      ORDER BY p.created_at DESC
    `,
    sql`SELECT * FROM master_tests WHERE is_active = TRUE ORDER BY name`,
    sql`SELECT * FROM quota_transactions WHERE customer_id = ${customerId} ORDER BY created_at DESC LIMIT 50`,
    sql`SELECT * FROM test_orders WHERE customer_id = ${customerId} ORDER BY created_at DESC LIMIT 50`
  ]);

  return { 
    customer: customerInfo[0] || null, 
    quotas, 
    campaigns, 
    participants, 
    tests,
    transactions,
    orders
  };
}

export async function getCampaignDetails(campaignId: number, includeParticipants: boolean = true) {
  const auth = await assertCustomer();
  const own = await sql`SELECT id FROM campaigns WHERE id = ${campaignId} AND customer_id = ${auth.customer.id} LIMIT 1`;
  if (own.length === 0) throw new Error('Unauthorized');

  const [campaignRows, selectedTests, customerRows] = await Promise.all([
    sql`SELECT * FROM campaigns WHERE id = ${campaignId} LIMIT 1`,
    sql`
      SELECT mt.* FROM campaign_tests ct
      JOIN master_tests mt ON ct.test_id = mt.id
      WHERE ct.campaign_id = ${campaignId}
      ORDER BY ct.order_number ASC NULLS LAST, mt.id ASC
    `,
    sql`
      SELECT cust.* FROM campaigns c
      JOIN customers cust ON c.customer_id = cust.id
      WHERE c.id = ${campaignId}
      LIMIT 1
    `
  ]);

  if (campaignRows.length === 0) return null;

  let candidates: any[] = [];
  if (includeParticipants && campaignRows[0].campaign_mode !== 'MANDATORY_BUNDLE') {
    candidates = await sql`SELECT p.id, p.campaign_id, p.access_token, p.full_name, p.email, p.phone_number, p.nik,
      p.registration_source, p.gender, p.date_of_birth, p.status, p.started_at, p.completed_at,
      p.created_at, p.username, p.employee_id, p.position, p.unit_work, p.education,
      p.employment_status, p.job_level_code, p.scoring_status, p.recommendation_status,
      p.system_recommendation_status, p.recommendation_score, p.assessor_override, p.assessor_notes FROM participants p WHERE p.campaign_id = ${campaignId} ORDER BY p.created_at DESC`;
  }

  return {
    campaign: campaignRows[0],
    customer: customerRows[0] || null,
    selected_tests: selectedTests,
    participants: candidates,
  };
}

export async function getParticipantFullDetails(participantId: number) {
  const auth = await assertCustomer();

  const targetParticipant = await sql`
    SELECT p.id, p.campaign_id, p.access_token, p.full_name, p.email, p.phone_number, p.nik,
           p.registration_source, p.gender, p.date_of_birth, p.status, p.started_at, p.completed_at,
           p.created_at, p.username, p.employee_id, p.position, p.unit_work, p.education,
           p.employment_status, p.job_level_code, p.scoring_status, p.recommendation_status,
           p.system_recommendation_status, p.recommendation_score, p.assessor_override, p.assessor_notes,
           p.city,
           c.title as campaign_title, c.customer_id,
           COALESCE(NULLIF(BTRIM(p.company_name), ''), cust.company_name) AS company_name
    FROM participants p
    JOIN campaigns c ON p.campaign_id = c.id
    JOIN customers cust ON c.customer_id = cust.id
    WHERE p.id = ${participantId}
    LIMIT 1
  `;

  if (targetParticipant.length === 0) return null;

  const candidate = targetParticipant[0];
  if (Number(candidate.customer_id) !== Number(auth.customer.id)) {
    throw new Error('Unauthorized');
  }
  const candidateEmail = candidate.email ? candidate.email.trim().toLowerCase() : '';

  // Fetch test results for current participant
  const [currentTestResults, screeningAlerts, assignedTests] = await Promise.all([
    sql`
      SELECT tr.*, mt.code as test_code, mt.name as test_name, mt.administration_mode
      FROM test_results tr
      JOIN master_tests mt ON tr.test_id = mt.id
      WHERE tr.participant_id = ${participantId}
    `,
    sql`
      SELECT id, flag_code, item_number, test_code, created_at, sent_at
      FROM screening_alerts
      WHERE participant_id = ${participantId}
      ORDER BY id ASC
    `,
    sql`
      SELECT mt.code AS test_code, mt.name AS test_name, mt.administration_mode
      FROM campaign_tests ct
      JOIN master_tests mt ON mt.id = ct.test_id
      WHERE ct.campaign_id = ${candidate.campaign_id}
      ORDER BY ct.order_number NULLS LAST, mt.id
    `,
  ]);

  // Fetch question banks for all tests taken by current participant
  const testIds = currentTestResults.map((r: any) => Number(r.test_id)).filter((id: number) => Boolean(id));
  let questionsByTest: Record<number, any[]> = {};
  if (testIds.length > 0) {
    const questions = await sql`
      SELECT id, test_id, order_number, question_type, question_data
      FROM question_banks
      WHERE test_id = ANY(${testIds}::int[])
      ORDER BY test_id, order_number ASC
    `;
    for (const q of questions) {
      const tid = Number(q.test_id);
      if (!questionsByTest[tid]) questionsByTest[tid] = [];
      questionsByTest[tid].push(q);
    }
  }

  // Fetch cumulative history for all campaigns attended by this candidate email
  const cumulativeHistory = await sql`
    SELECT p.id as participant_id, p.created_at, p.status, c.id as campaign_id, c.title as campaign_title,
           COALESCE(
             json_agg(
               json_build_object(
                 'id', tr.id,
                 'test_id', tr.test_id,
                 'test_code', mt.code,
                 'test_name', mt.name,
                 'scoring_data', tr.scoring_data,
                 'created_at', tr.created_at
               )
             ) FILTER (WHERE tr.id IS NOT NULL), '[]'
           ) as test_results
    FROM participants p
    JOIN campaigns c ON p.campaign_id = c.id
    LEFT JOIN test_results tr ON tr.participant_id = p.id
    LEFT JOIN master_tests mt ON tr.test_id = mt.id
    WHERE LOWER(p.email) = ${candidateEmail} AND c.customer_id = ${candidate.customer_id}
    GROUP BY p.id, p.created_at, p.status, c.id, c.title
    ORDER BY p.created_at DESC
  `;

  return {
    participant: candidate,
    current_test_results: currentTestResults,
    questions_by_test: questionsByTest,
    cumulative_history: cumulativeHistory,
    screening_alerts: screeningAlerts,
    assigned_tests: assignedTests,
  };
}

export async function updateCustomerBranding(customerId: number, data: { company_name: string; logo_url: string; brand_color: string }) {
  const auth = await assertCustomer();
  if (Number(auth.customer.id) !== Number(customerId)) {
    throw new Error('Unauthorized');
  }

  await sql`
    UPDATE customers 
    SET company_name = ${data.company_name}, logo_url = ${data.logo_url}, brand_color = ${data.brand_color}
    WHERE id = ${customerId}
  `;
}

export async function createCampaign(
  customerId: number, 
  title: string, 
  testIds: number[], 
  registrationType: string = 'OPEN_LINK'
) {
  const auth = await assertCustomer();
  if (Number(auth.customer.id) !== Number(customerId)) {
    throw new Error('Unauthorized');
  }

  if (!title || title.trim().length === 0) {
    throw new Error('Nama Campaign harus diisi.');
  }

  const accessToken = 'cmp_' + crypto.randomBytes(8).toString('hex');
  const validRegType = ['OPEN_LINK', 'PRE_REGISTERED'].includes(registrationType) ? registrationType : 'OPEN_LINK';

  const result = await sql`
    INSERT INTO campaigns (customer_id, title, access_token, registration_type, is_active) 
    VALUES (${customerId}, ${title}, ${accessToken}, ${validRegType}, TRUE) 
    RETURNING id
  `;

  const campaignId = result[0].id;

  if (testIds && testIds.length > 0) {
    for (const testId of testIds) {
      await sql`
        INSERT INTO campaign_tests (campaign_id, test_id)
        VALUES (${campaignId}, ${testId})
        ON CONFLICT DO NOTHING
      `;
    }
  } else {
    const firstTest = await sql`SELECT id FROM master_tests WHERE is_active = TRUE LIMIT 1`;
    if (firstTest[0]) {
      await sql`
        INSERT INTO campaign_tests (campaign_id, test_id) 
        VALUES (${campaignId}, ${firstTest[0].id})
        ON CONFLICT DO NOTHING
      `;
    }
  }

  return { campaignId, accessToken };
}

export async function closeCampaign(campaignId: number) {
  const auth = await assertCustomer();
  const own = await sql`SELECT id FROM campaigns WHERE id = ${campaignId} AND customer_id = ${auth.customer.id} LIMIT 1`;
  if (own.length === 0) throw new Error('Unauthorized');

  await sql`UPDATE campaigns SET is_active = FALSE, updated_at = NOW() WHERE id = ${campaignId} AND customer_id = ${auth.customer.id}`;
}

export async function addCandidateToCampaign(campaignId: number, data: { full_name: string; email: string; phone_number?: string; nik?: string }) {
  const auth = await assertCustomer();
  const ownCamp = await sql`SELECT id FROM campaigns WHERE id = ${campaignId} AND customer_id = ${auth.customer.id} LIMIT 1`;
  if (ownCamp.length === 0) throw new Error('Unauthorized');

  if (!data.full_name || !data.email) {
    throw new Error('Nama lengkap dan Email kandidat wajib diisi.');
  }

  // 1. Fetch customer_id and assigned test_ids for this campaign
  const campaignRows = await sql`SELECT customer_id, campaign_mode FROM campaigns WHERE id = ${campaignId} LIMIT 1`;
  if (campaignRows.length === 0) throw new Error('Campaign tidak ditemukan.');
  const customerId = campaignRows[0].customer_id;

  const assignedTests = await sql`
    SELECT ct.test_id, mt.name as test_name, mt.code as test_code
    FROM campaign_tests ct
    JOIN master_tests mt ON ct.test_id = mt.id
    WHERE ct.campaign_id = ${campaignId}
  `;
  const quotaCtx = await loadRequiredTestsContext();
  const skipMsdtId = msdtTestIdToSkip(
    {
      campaign_mode: campaignRows[0].campaign_mode,
      tests: assignedTests.map((test) => ({ test_id: Number(test.test_id), code: test.test_code })),
    },
    { job_level_code: 'STAF' },
    quotaCtx
  );
  const billableTests = assignedTests.filter((test) => Number(test.test_id) !== skipMsdtId);

  // 2. Validate test quota sufficiency for tests this participant will take
  for (const testItem of billableTests) {
    const quotaRows = await sql`
      SELECT quota FROM customer_test_quotas 
      WHERE customer_id = ${customerId} AND test_id = ${testItem.test_id} 
      LIMIT 1
    `;

    const currentQuota = quotaRows.length > 0 ? Number(quotaRows[0].quota) : 0;

    if (currentQuota <= 0) {
      throw new Error(
        `Kuota tes ${testDisplayName(testItem.test_code, testItem.test_name)} Anda telah habis (Sisa 0). Silakan beli kuota tambahan di menu Beli Kuota.`
      );
    }
  }

  // 3. Deduct 1 test quota per billable test & record transaction ledger
  for (const testItem of billableTests) {
    await sql`
      UPDATE customer_test_quotas 
      SET quota = quota - 1 
      WHERE customer_id = ${customerId} AND test_id = ${testItem.test_id}
    `;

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
        ${`Penggunaan kuota ${testShortLabel(testItem.test_code, testItem.test_name)} untuk kandidat ${data.full_name} (Undangan HR)`}
      )
    `;
  }

  const accessToken = 'cand_' + crypto.randomBytes(8).toString('hex');

  const result = await sql`
    INSERT INTO participants (
      campaign_id,
      access_token,
      full_name,
      email,
      phone_number,
      nik,
      registration_source,
      status
    ) VALUES (
      ${campaignId},
      ${accessToken},
      ${data.full_name},
      ${data.email.trim().toLowerCase()},
      ${data.phone_number || null},
      ${data.nik || null},
      'HR_INVITE',
      'RUNNING'
    )
    RETURNING id, access_token
  `;

  return result[0];
}

export async function bulkImportCandidates(
  campaignId: number,
  candidates: Array<{ full_name: string; email: string; phone_number?: string }>
) {
  const auth = await assertCustomer();
  const ownCamp = await sql`SELECT id FROM campaigns WHERE id = ${campaignId} AND customer_id = ${auth.customer.id} LIMIT 1`;
  if (ownCamp.length === 0) throw new Error('Unauthorized');

  if (!candidates || candidates.length === 0) {
    throw new Error('Daftar kandidat kosong.');
  }

  const campaignRows = await sql`SELECT customer_id, campaign_mode FROM campaigns WHERE id = ${campaignId} LIMIT 1`;
  if (campaignRows.length === 0) throw new Error('Campaign tidak ditemukan.');
  const customerId = campaignRows[0].customer_id;

  const assignedTests = await sql`
    SELECT ct.test_id, mt.name as test_name, mt.code as test_code
    FROM campaign_tests ct
    JOIN master_tests mt ON ct.test_id = mt.id
    WHERE ct.campaign_id = ${campaignId}
  `;
  const quotaCtx = await loadRequiredTestsContext();
  const skipMsdtId = msdtTestIdToSkip(
    {
      campaign_mode: campaignRows[0].campaign_mode,
      tests: assignedTests.map((test) => ({ test_id: Number(test.test_id), code: test.test_code })),
    },
    { job_level_code: 'STAF' },
    quotaCtx
  );
  const billableTests = assignedTests.filter((test) => Number(test.test_id) !== skipMsdtId);

  const totalRequiredCount = candidates.length;

  // Validate sufficient quotas for tests every imported candidate will take
  for (const testItem of billableTests) {
    const quotaRows = await sql`
      SELECT quota FROM customer_test_quotas 
      WHERE customer_id = ${customerId} AND test_id = ${testItem.test_id} 
      LIMIT 1
    `;

    const currentQuota = quotaRows.length > 0 ? Number(quotaRows[0].quota) : 0;

    if (currentQuota < totalRequiredCount) {
      throw new Error(
        `Kuota tes ${testDisplayName(testItem.test_code, testItem.test_name)} tidak mencukupi untuk mengimpor ${totalRequiredCount} kandidat (Sisa kuota: ${currentQuota}). Silakan beli kuota tambahan.`
      );
    }
  }

  let count = 0;
  for (const c of candidates) {
    if (c.full_name && c.email) {
      // Deduct quota per candidate. Manual import has no jabatan, so the level fallback is STAF.
      for (const testItem of billableTests) {
        await sql`
          UPDATE customer_test_quotas 
          SET quota = quota - 1 
          WHERE customer_id = ${customerId} AND test_id = ${testItem.test_id}
        `;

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
            'DEBIT',
            ${`Import massal kuota ${testShortLabel(testItem.test_code, testItem.test_name)} untuk kandidat ${c.full_name}`}
          )
        `;
      }

      const accessToken = 'cand_' + crypto.randomBytes(8).toString('hex');
      await sql`
        INSERT INTO participants (
          campaign_id,
          access_token,
          full_name,
          email,
          phone_number,
          status
        ) VALUES (
          ${campaignId},
          ${accessToken},
          ${c.full_name},
          ${c.email.trim().toLowerCase()},
          ${c.phone_number || null},
          'RUNNING'
        )
      `;
      count++;
    }
  }

  return { importedCount: count };
}

export async function createOrder(customerId: number, testId: number, quantity: number) {
  const auth = await assertCustomer();
  if (Number(auth.customer.id) !== Number(customerId)) {
    throw new Error('Unauthorized');
  }

  const test = await sql`SELECT price FROM master_tests WHERE id = ${testId}`;
  if (!test[0]) throw new Error('Test not found');
  
  const price = test[0].price;
  const subtotal = price * quantity;
  const invoiceCode = 'INV-' + Date.now();

  const orderResult = await sql`
    INSERT INTO test_orders (invoice_code, customer_id, subtotal, total_amount)
    VALUES (${invoiceCode}, ${customerId}, ${subtotal}, ${subtotal})
    RETURNING id
  `;

  await sql`
    INSERT INTO test_order_items (order_id, test_id, quantity, price_per_item, subtotal)
    VALUES (${orderResult[0].id}, ${testId}, ${quantity}, ${price}, ${subtotal})
  `;
}
