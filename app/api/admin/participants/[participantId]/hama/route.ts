import { NextResponse } from 'next/server';
import { sql } from '@/lib/neon';
import { requireAdmin } from '@/lib/authGuards';
import {
  calculateHamaScore,
  HAMA_FORM_LABEL,
  HAMA_ITEMS,
  HAMA_OPTIONS,
  isIncompleteScore,
} from '@/lib/scoring/screening';

export const runtime = 'nodejs';

async function loadParticipant(participantId: number) {
  const rows = await sql`
    SELECT
      p.id,
      p.full_name,
      p.email,
      p.campaign_id,
      c.title AS campaign_title,
      cust.company_name,
      EXISTS (
        SELECT 1
        FROM campaign_tests ct
        JOIN master_tests mt ON mt.id = ct.test_id
        WHERE ct.campaign_id = p.campaign_id AND LOWER(mt.code) = 'hama'
      ) AS hama_assigned
    FROM participants p
    JOIN campaigns c ON c.id = p.campaign_id
    JOIN customers cust ON cust.id = c.customer_id
    WHERE p.id = ${participantId}
    LIMIT 1
  `;
  return rows[0] || null;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ participantId: string }> | { participantId: string } }
) {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;

    const resolved = await params;
    const participantId = Number(resolved.participantId);
    if (!participantId) {
      return NextResponse.json({ error: 'Participant ID tidak valid.' }, { status: 400 });
    }

    const participant = await loadParticipant(participantId);
    if (!participant) {
      return NextResponse.json({ error: 'Peserta tidak ditemukan.' }, { status: 404 });
    }

    const results = await sql`
      SELECT tr.raw_answers, tr.scoring_data, tr.created_at
      FROM test_results tr
      JOIN master_tests mt ON mt.id = tr.test_id
      WHERE tr.participant_id = ${participantId} AND LOWER(mt.code) = 'hama'
      LIMIT 1
    `;
    const alerts = await sql`
      SELECT flag_code, item_number, created_at, sent_at
      FROM screening_alerts
      WHERE participant_id = ${participantId}
      ORDER BY id ASC
    `;

    return NextResponse.json({
      success: true,
      form_label: HAMA_FORM_LABEL,
      participant,
      items: HAMA_ITEMS,
      options: HAMA_OPTIONS,
      result: results[0] || null,
      alerts,
    });
  } catch (error: unknown) {
    console.error('GET HAM-A form error:', error);
    return NextResponse.json({ error: 'Gagal memuat skor klinisi.' }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ participantId: string }> | { participantId: string } }
) {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;

    const resolved = await params;
    const participantId = Number(resolved.participantId);
    if (!participantId) {
      return NextResponse.json({ error: 'Participant ID tidak valid.' }, { status: 400 });
    }

    const participant = await loadParticipant(participantId);
    if (!participant) {
      return NextResponse.json({ error: 'Peserta tidak ditemukan.' }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    const scores = Array.isArray(body?.scores) ? body.scores : null;
    if (!scores || scores.length !== HAMA_ITEMS.length) {
      return NextResponse.json({ error: 'Empat belas skor klinisi wajib diisi.' }, { status: 400 });
    }

    const answers: Record<string, number> = {};
    scores.forEach((value: unknown, index: number) => {
      answers[String(index)] = Number(value);
    });
    const scoring = calculateHamaScore(answers);
    if (isIncompleteScore(scoring)) {
      return NextResponse.json(
        { error: 'Setiap butir wajib bernilai 0 sampai 4.', missing: scoring.missing },
        { status: 400 }
      );
    }

    const tests = await sql`SELECT id FROM master_tests WHERE LOWER(code) = 'hama' LIMIT 1`;
    const testId = Number(tests[0]?.id);
    if (!testId) {
      return NextResponse.json({ error: 'Definisi tes HAM-A belum tersedia.' }, { status: 409 });
    }

    await sql`
      INSERT INTO test_results (participant_id, test_id, raw_answers, scoring_data)
      VALUES (${participantId}, ${testId}, ${JSON.stringify(answers)}::jsonb, ${JSON.stringify(scoring)}::jsonb)
      ON CONFLICT (participant_id, test_id)
      DO UPDATE SET raw_answers = ${JSON.stringify(answers)}::jsonb, scoring_data = ${JSON.stringify(scoring)}::jsonb
    `;

    return NextResponse.json({ success: true, scoring });
  } catch (error: unknown) {
    console.error('POST HAM-A form error:', error);
    return NextResponse.json({ error: 'Gagal menyimpan skor klinisi.' }, { status: 500 });
  }
}
