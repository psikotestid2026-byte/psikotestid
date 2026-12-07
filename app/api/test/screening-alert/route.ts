import { NextResponse } from 'next/server';
import { sql } from '@/lib/neon';
import { requireSession } from '@/lib/authGuards';
import { authorizeAssessmentSubmit } from '@/lib/assessmentSession';
import { getAssessmentSecret, verifyAssessmentToken } from '@/lib/assessmentToken';
import { recordSrqCriticalAlert } from '@/lib/screeningAlerts';
import { isSrqAffirmative, SRQ_CRITICAL_ITEM_NUMBER } from '@/lib/scoring/screening';

export const runtime = 'nodejs';
export const maxDuration = 15;

/**
 * Saves the SRQ item-17 critical flag as soon as that item is answered Ya.
 * The response never includes crisis guidance. Webhook failure does not fail the request
 * once the alert row exists.
 */
export async function POST(req: Request) {
  try {
    const auth = await requireSession();
    const body = await req.json().catch(() => null);
    const participantId = Number(body?.participant_id);
    const testId = Number(body?.test_id);
    const itemNumber = Number(body?.item_number);
    const presentedToken = typeof body?.assessment_token === 'string' && body.assessment_token.length > 0;

    if (!participantId || !testId) {
      return NextResponse.json({ error: 'Participant ID and test ID are required' }, { status: 400 });
    }
    if (itemNumber !== SRQ_CRITICAL_ITEM_NUMBER || !isSrqAffirmative(body?.answer)) {
      return NextResponse.json({ success: true, recorded: false });
    }

    const [accessRows, testRows] = await Promise.all([
      sql`
        SELECT p.id, p.campaign_id, LOWER(p.email) AS participant_email
        FROM participants p
        WHERE p.id = ${participantId}
        LIMIT 1
      `,
      sql`SELECT LOWER(code) AS code FROM master_tests WHERE id = ${testId} LIMIT 1`,
    ]);
    if (!accessRows.length) {
      return NextResponse.json({ error: 'Participant not found' }, { status: 404 });
    }
    if (String(testRows[0]?.code || '') !== 'srq20') {
      return NextResponse.json({ error: 'Tes ini bukan SRQ-20.' }, { status: 400 });
    }

    let verifiedToken = null;
    if (presentedToken) {
      try {
        verifiedToken = verifyAssessmentToken(body.assessment_token, getAssessmentSecret());
      } catch {
        verifiedToken = null;
      }
    }

    let isAdmin = false;
    const cookieEmail = auth.ok ? auth.email : '';
    if (!presentedToken && cookieEmail && cookieEmail !== String(accessRows[0].participant_email || '')) {
      const admins = await sql`
        SELECT role FROM admins WHERE LOWER(email) = ${cookieEmail} LIMIT 1
      `;
      isAdmin = admins.length > 0 && (admins[0].role === 'SUPERADMIN' || admins[0].role === 'ADMIN');
    }

    const allowed = authorizeAssessmentSubmit({
      verifiedToken,
      presentedToken,
      cookieEmail: auth.ok ? auth.email : null,
      isAdmin,
      participantId,
      participantEmail: String(accessRows[0].participant_email || ''),
      campaignId: Number(accessRows[0].campaign_id),
    });
    if (!allowed.ok) {
      return NextResponse.json(
        { error: allowed.error === 'Forbidden' ? 'Forbidden' : allowed.error, code: allowed.code },
        { status: allowed.status }
      );
    }

    const member = await sql`
      SELECT 1
      FROM campaign_tests ct
      JOIN participants p ON p.campaign_id = ct.campaign_id
      WHERE p.id = ${participantId} AND ct.test_id = ${testId}
      LIMIT 1
    `;
    if (!member.length) {
      return NextResponse.json({ error: 'Tes ini bukan bagian dari asesmen Anda.' }, { status: 400 });
    }

    try {
      await recordSrqCriticalAlert(participantId);
    } catch (err) {
      console.error('SRQ alert record failed:', err);
      return NextResponse.json({ success: true, recorded: false });
    }

    return NextResponse.json({ success: true, recorded: true });
  } catch (error: unknown) {
    console.error('API /api/test/screening-alert error:', error);
    return NextResponse.json({ success: true, recorded: false });
  }
}
