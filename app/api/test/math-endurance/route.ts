import { NextResponse } from 'next/server';
import { sql } from '@/lib/neon';
import { requireSession } from '@/lib/authGuards';
import { authorizeAssessmentSubmit } from '@/lib/assessmentSession';
import { getAssessmentSecret, verifyAssessmentToken } from '@/lib/assessmentToken';
import {
  answerMathEndurancePractice,
  answerMathEnduranceScored,
  finalizeMathEnduranceSession,
  loadOrCreateMathEnduranceSession,
  resolveMathEnduranceTestId,
  startMathEnduranceScored,
  syncMathEnduranceSession,
} from '@/lib/mathEnduranceStore';

export const runtime = 'nodejs';
export const maxDuration = 15;

async function authorize(req: Request, body: Record<string, unknown> | null) {
  const auth = await requireSession();
  const participantId = Number(body?.participant_id);
  const testId = Number(body?.test_id);
  const presentedToken = typeof body?.assessment_token === 'string' && body.assessment_token.length > 0;

  if (!participantId || !testId) {
    return { error: NextResponse.json({ error: 'Participant ID and test ID are required' }, { status: 400 }) };
  }

  const accessRows = await sql`
    SELECT
      p.id,
      p.status AS participant_status,
      p.campaign_id,
      LOWER(p.email) AS participant_email
    FROM participants p
    WHERE p.id = ${participantId}
    LIMIT 1
  `;
  if (!accessRows.length) {
    return { error: NextResponse.json({ error: 'Participant not found' }, { status: 404 }) };
  }

  const access = accessRows[0];
  let verifiedToken = null;
  if (presentedToken) {
    try {
      verifiedToken = verifyAssessmentToken(String(body?.assessment_token || ''), getAssessmentSecret());
    } catch {
      verifiedToken = null;
    }
  }

  let isAdmin = false;
  const cookieEmail = auth.ok ? auth.email : '';
  if (!presentedToken && cookieEmail && cookieEmail !== String(access.participant_email || '')) {
    const admins = await sql`
      SELECT id, role FROM admins WHERE LOWER(email) = ${cookieEmail} LIMIT 1
    `;
    isAdmin = admins.length > 0 && (admins[0].role === 'SUPERADMIN' || admins[0].role === 'ADMIN');
  }

  const allowed = authorizeAssessmentSubmit({
    verifiedToken,
    presentedToken,
    cookieEmail: auth.ok ? auth.email : null,
    isAdmin,
    participantId,
    participantEmail: String(access.participant_email || ''),
    campaignId: Number(access.campaign_id),
  });
  if (!allowed.ok) {
    return {
      error: NextResponse.json(
        { error: allowed.error === 'Forbidden' ? 'Forbidden' : allowed.error, code: allowed.code },
        { status: allowed.status }
      ),
    };
  }

  const resolvedTestId = await resolveMathEnduranceTestId(testId);
  if (!resolvedTestId) {
    return { error: NextResponse.json({ error: 'Tes ini bukan Modified Endurance Test.' }, { status: 400 }) };
  }

  const member = await sql`
    SELECT 1
    FROM campaign_tests ct
    JOIN participants p ON p.campaign_id = ct.campaign_id
    WHERE p.id = ${participantId} AND ct.test_id = ${testId}
    LIMIT 1
  `;
  if (member.length === 0) {
    return { error: NextResponse.json({ error: 'Tes ini bukan bagian dari asesmen Anda.' }, { status: 400 }) };
  }

  if (access.participant_status === 'COMPLETED' && !isAdmin) {
    return { error: NextResponse.json({ error: 'Sesi asesmen sudah selesai dan tidak dapat diubah.' }, { status: 409 }) };
  }

  return { participantId, testId: resolvedTestId };
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const auth = await authorize(req, body);
    if ('error' in auth && auth.error) return auth.error;
    const { participantId, testId } = auth as { participantId: number; testId: number };
    const action = String(body?.action || 'sync');

    if (action === 'sync' || action === 'load') {
      const session = await loadOrCreateMathEnduranceSession(participantId, testId);
      return NextResponse.json({ success: true, session });
    }
    if (action === 'practice_answer') {
      const session = await answerMathEndurancePractice(participantId, testId, body?.answer);
      return NextResponse.json({ success: true, session });
    }
    if (action === 'start_scored') {
      const session = await startMathEnduranceScored(participantId, testId);
      return NextResponse.json({ success: true, session });
    }
    if (action === 'scored_answer' || action === 'scored_answers') {
      const payload = action === 'scored_answers' ? body?.answers : body;
      const session = await answerMathEnduranceScored(participantId, testId, payload);
      return NextResponse.json({ success: true, session });
    }
    if (action === 'finalize') {
      const result = await finalizeMathEnduranceSession(participantId, testId, Number(body?.last_seq) || 0);
      if (!result.scoring) {
        return NextResponse.json(
          {
            success: false,
            error: result.missing.length
              ? 'Masih ada jawaban yang belum tersimpan.'
              : 'Tes masih berlangsung.',
            session: result.view,
            missing: result.missing,
          },
          { status: 409 }
        );
      }
      return NextResponse.json({ success: true, session: result.view });
    }

    const session = await syncMathEnduranceSession(participantId, testId);
    return NextResponse.json({ success: true, session });
  } catch (err: unknown) {
    console.error('API /api/test/math-endurance error:', err);
    const message = err instanceof Error ? err.message : 'Terjadi kesalahan pada server. Silakan coba lagi.';
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
