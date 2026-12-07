import { sql } from '@/lib/neon';
import { SRQ_CRITICAL_FLAG, SRQ_CRITICAL_ITEM_NUMBER } from '@/lib/scoring/screening';
import {
  buildSrqAlertPayload,
  postSrqAlertWebhook,
  type SrqAlertWebhookEnv,
} from '@/lib/srqAlertWebhook';

export { applyCriticalSelfHarmFlags } from '@/lib/scoring/screening';

/**
 * Stores one critical SRQ flag per participant and posts the owner webhook once.
 * A failed or unconfigured send leaves sent_at empty so a later attempt can finish it.
 * Webhook errors are recorded and never thrown.
 */
export async function recordSrqCriticalAlert(
  participantId: number,
  env: SrqAlertWebhookEnv = process.env
): Promise<{ recorded: boolean; sent: boolean }> {
  const rows = await sql`
    SELECT p.id, p.full_name, p.campaign_id, c.title AS campaign_title, cust.company_name
    FROM participants p
    JOIN campaigns c ON c.id = p.campaign_id
    JOIN customers cust ON cust.id = c.customer_id
    WHERE p.id = ${participantId}
    LIMIT 1
  `;
  const participant = rows[0];
  if (!participant) throw new Error('Participant not found');

  await sql`
    INSERT INTO screening_alerts (
      participant_id, campaign_id, test_code, flag_code, item_number
    ) VALUES (
      ${participantId},
      ${Number(participant.campaign_id)},
      'srq20',
      ${SRQ_CRITICAL_FLAG},
      ${SRQ_CRITICAL_ITEM_NUMBER}
    )
    ON CONFLICT (participant_id, flag_code) DO NOTHING
  `;

  const existing = await sql`
    SELECT id, sent_at
    FROM screening_alerts
    WHERE participant_id = ${participantId} AND flag_code = ${SRQ_CRITICAL_FLAG}
    LIMIT 1
  `;
  const alert = existing[0];
  if (!alert) return { recorded: false, sent: false };
  if (alert.sent_at) return { recorded: true, sent: true };

  const claimed = await sql`
    UPDATE screening_alerts
    SET last_attempt_at = NOW()
    WHERE id = ${alert.id}
      AND sent_at IS NULL
      AND (last_attempt_at IS NULL OR last_attempt_at < NOW() - INTERVAL '20 seconds')
    RETURNING id
  `;
  if (!claimed.length) return { recorded: true, sent: false };

  const payload = buildSrqAlertPayload({
    participantId,
    participantName: String(participant.full_name || ''),
    campaignId: Number(participant.campaign_id),
    campaignName: String(participant.campaign_title || ''),
    customerName: String(participant.company_name || ''),
    env,
  });

  let outcome: { sent: boolean; reason: string; error?: string };
  try {
    outcome = await postSrqAlertWebhook(payload, env);
  } catch (error: unknown) {
    outcome = {
      sent: false,
      reason: 'failed',
      error: error instanceof Error ? error.message : 'Webhook request failed',
    };
  }

  if (outcome.sent) {
    await sql`
      UPDATE screening_alerts
      SET sent_at = NOW(), last_error = NULL
      WHERE id = ${alert.id} AND sent_at IS NULL
    `;
    return { recorded: true, sent: true };
  }

  await sql`
    UPDATE screening_alerts
    SET last_error = ${outcome.reason === 'noop' ? 'webhook env empty' : (outcome.error || 'webhook failed').slice(0, 500)}
    WHERE id = ${alert.id}
  `;
  return { recorded: true, sent: false };
}
