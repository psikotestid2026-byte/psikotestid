import { createHmac } from 'node:crypto';

/** Generic owner webhook for an SRQ item-17 critical flag. No answer payload. */

export const SRQ_ALERT_WEBHOOK_URL_ENV = 'SRQ_ALERT_WEBHOOK_URL';
export const SRQ_ALERT_WEBHOOK_SECRET_ENV = 'SRQ_ALERT_WEBHOOK_SECRET';
export const SRQ_ALERT_TIMEOUT_MS = 4000;

export interface SrqAlertPayload {
  participant_id: number;
  participant_name: string;
  campaign_id: number;
  campaign_name: string;
  customer_name: string;
  occurred_at: string;
  results_url: string;
}

export interface SrqAlertWebhookEnv {
  SRQ_ALERT_WEBHOOK_URL?: string;
  SRQ_ALERT_WEBHOOK_SECRET?: string;
  NEXTAUTH_URL?: string;
  APP_URL?: string;
}

export interface SrqAlertWebhookResult {
  sent: boolean;
  reason: 'noop' | 'sent' | 'failed';
  error?: string;
}

export function screeningResultsUrl(participantId: number, env: SrqAlertWebhookEnv = process.env): string {
  const base = String(env.NEXTAUTH_URL || env.APP_URL || 'https://ruangtes.theaim.id').replace(/\/$/, '');
  return `${base}/panel/participants/${participantId}`;
}

export function buildSrqAlertPayload(input: {
  participantId: number;
  participantName: string;
  campaignId: number;
  campaignName: string;
  customerName: string;
  occurredAt?: string;
  env?: SrqAlertWebhookEnv;
}): SrqAlertPayload {
  return {
    participant_id: input.participantId,
    participant_name: input.participantName,
    campaign_id: input.campaignId,
    campaign_name: input.campaignName,
    customer_name: input.customerName,
    occurred_at: input.occurredAt || new Date().toISOString(),
    results_url: screeningResultsUrl(input.participantId, input.env),
  };
}

/** Exact bytes that are signed and posted. Key order is fixed. */
export function serializeSrqAlertPayload(payload: SrqAlertPayload): string {
  return JSON.stringify({
    participant_id: payload.participant_id,
    participant_name: payload.participant_name,
    campaign_id: payload.campaign_id,
    campaign_name: payload.campaign_name,
    customer_name: payload.customer_name,
    occurred_at: payload.occurred_at,
    results_url: payload.results_url,
  });
}

/** Stripe-style signature: HMAC-SHA256 of `${unixSeconds}.${body}`. */
export function signSrqAlertPayload(unixSeconds: number, body: string, secret: string): string {
  return createHmac('sha256', secret).update(`${unixSeconds}.${body}`).digest('hex');
}

export function srqAlertSignatureHeader(body: string, secret: string, unixSeconds: number): string {
  return `t=${unixSeconds},v1=${signSrqAlertPayload(unixSeconds, body, secret)}`;
}

type FetchLike = (url: string, init: RequestInit) => Promise<{ ok: boolean; status: number }>;

/**
 * POST the payload when both env vars are set. Missing env is a logged no-op.
 * Network and non-2xx failures return failed and do not throw.
 */
export async function postSrqAlertWebhook(
  payload: SrqAlertPayload,
  env: SrqAlertWebhookEnv = process.env,
  fetchImpl: FetchLike = fetch as FetchLike,
  log: (message: string) => void = console.log,
  now: () => number = Date.now
): Promise<SrqAlertWebhookResult> {
  const url = String(env.SRQ_ALERT_WEBHOOK_URL || '').trim();
  const secret = String(env.SRQ_ALERT_WEBHOOK_SECRET || '').trim();
  if (!url || !secret) {
    log('SRQ alert webhook no-op: SRQ_ALERT_WEBHOOK_URL or SRQ_ALERT_WEBHOOK_SECRET is empty.');
    return { sent: false, reason: 'noop' };
  }

  const body = serializeSrqAlertPayload(payload);
  const unixSeconds = Math.floor(now() / 1000);
  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Signature': srqAlertSignatureHeader(body, secret, unixSeconds),
      },
      body,
      signal: AbortSignal.timeout(SRQ_ALERT_TIMEOUT_MS),
    });
    if (!response.ok) {
      return { sent: false, reason: 'failed', error: `Webhook responded ${response.status}` };
    }
    return { sent: true, reason: 'sent' };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Webhook request failed';
    return { sent: false, reason: 'failed', error: message };
  }
}
