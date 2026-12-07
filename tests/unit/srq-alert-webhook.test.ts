import { createHmac } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import {
  buildSrqAlertPayload,
  postSrqAlertWebhook,
  serializeSrqAlertPayload,
  srqAlertSignatureHeader,
} from '@/lib/srqAlertWebhook';

describe('SRQ alert webhook', () => {
  it('is a logged no-op when the env is empty and does not call fetch', async () => {
    const log = vi.fn();
    const fetchImpl = vi.fn();
    const payload = buildSrqAlertPayload({
      participantId: 15,
      participantName: 'Sari',
      campaignId: 4,
      campaignName: 'Sesi Skrining',
      customerName: 'PT Contoh',
      occurredAt: '2026-12-07T00:00:00.000Z',
      env: {},
    });

    const result = await postSrqAlertWebhook(payload, {}, fetchImpl, log);

    expect(result).toEqual({ sent: false, reason: 'noop' });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith(expect.stringContaining('no-op'));
    expect(serializeSrqAlertPayload(payload)).not.toMatch(/YA|jawaban|email|phone/i);
  });

  it('posts the minimal JSON with an HMAC sha256 signature', async () => {
    const payload = buildSrqAlertPayload({
      participantId: 15,
      participantName: 'Sari',
      campaignId: 4,
      campaignName: 'Sesi Skrining',
      customerName: 'PT Contoh',
      occurredAt: '2026-12-07T00:00:00.000Z',
      env: { NEXTAUTH_URL: 'https://ruangtes.theaim.id' },
    });
    const body = serializeSrqAlertPayload(payload);
    const calls: Array<[string, RequestInit]> = [];
    const fetchImpl = async (url: string, init: RequestInit) => {
      calls.push([url, init]);
      return { ok: true, status: 200 };
    };

    const unixSeconds = 1_700_000_000;
    const result = await postSrqAlertWebhook(
      payload,
      { SRQ_ALERT_WEBHOOK_URL: 'https://hooks.example.test/srq', SRQ_ALERT_WEBHOOK_SECRET: 'test-secret' },
      fetchImpl,
      vi.fn(),
      () => unixSeconds * 1000
    );

    expect(result.reason).toBe('sent');
    expect(calls).toHaveLength(1);
    const [url, init] = calls[0];
    expect(url).toBe('https://hooks.example.test/srq');
    const headers = init.headers as Record<string, string>;
    const expected = `t=${unixSeconds},v1=${createHmac('sha256', 'test-secret').update(`${unixSeconds}.${body}`).digest('hex')}`;
    expect(headers['X-Signature']).toBe(expected);
    expect(headers['X-Signature']).toBe(srqAlertSignatureHeader(body, 'test-secret', unixSeconds));
    expect(init.body).toBe(body);
    expect(JSON.parse(String(init.body))).toEqual({
      participant_id: 15,
      participant_name: 'Sari',
      campaign_id: 4,
      campaign_name: 'Sesi Skrining',
      customer_name: 'PT Contoh',
      occurred_at: '2026-12-07T00:00:00.000Z',
      results_url: 'https://ruangtes.theaim.id/panel/participants/15',
    });
  });
});
