import crypto from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { startApi, TEST_ENV, type TestApi } from './helpers';

let api: TestApi;
let token: string;
beforeEach(async () => {
  api = await startApi();
  token = (await api.register('payer@example.test')).token;
});
afterEach(async () => {
  await api.close();
});

const sign = (orderId: string, paymentId: string) =>
  crypto.createHmac('sha256', TEST_ENV.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest('hex');

const webhookCall = (payload: unknown, secret = TEST_ENV.RAZORPAY_WEBHOOK_SECRET) => {
  const raw = JSON.stringify(payload);
  const signature = crypto.createHmac('sha256', secret).update(raw).digest('hex');
  return api.call('POST', '/api/razorpay/webhook', { rawBody: raw, headers: { 'X-Razorpay-Signature': signature } });
};

const capturedEvent = (orderId: string, paymentId: string, amount: number) => ({
  event: 'payment.captured',
  payload: { payment: { entity: { id: paymentId, order_id: orderId, amount, status: 'captured' } } }
});

describe('orders', () => {
  it('prices plans on the server', async () => {
    const r = await api.call('POST', '/api/razorpay/create-order', { token, body: { kind: 'plan', itemId: 'Starter', amount: 1 } });
    expect(r.status).toBe(200);
    expect(r.json.amount).toBe(99900);
    expect(r.json.keyId).toBe(TEST_ENV.RAZORPAY_KEY_ID);
  });

  it('refuses free and unknown items', async () => {
    expect((await api.call('POST', '/api/razorpay/create-order', { token, body: { kind: 'plan', itemId: 'Free / Explorer' } })).status).toBe(400);
    expect((await api.call('POST', '/api/razorpay/create-order', { token, body: { kind: 'expert', itemId: 'nobody' } })).status).toBe(400);
    expect((await api.call('POST', '/api/razorpay/create-order', { token, body: { kind: 'other', itemId: 'x' } })).status).toBe(400);
  });

  it('requires sign-in', async () => {
    expect((await api.call('POST', '/api/razorpay/create-order', { body: { kind: 'plan', itemId: 'Starter' } })).status).toBe(401);
  });
});

describe('checkout verification', () => {
  it('accepts only a valid signature, is idempotent, and activates the plan', async () => {
    expect((await api.call('GET', '/api/billing/plan', { token })).json.plan).toBe('Free / Explorer');

    const { orderId } = (await api.call('POST', '/api/razorpay/create-order', { token, body: { kind: 'plan', itemId: 'Growth' } })).json;
    const paymentId = 'pay_ABC';

    const bad = await api.call('POST', '/api/razorpay/verify', { token, body: { orderId, paymentId, signature: 'deadbeef' } });
    expect(bad.status).toBe(400);

    const good = await api.call('POST', '/api/razorpay/verify', { token, body: { orderId, paymentId, signature: sign(orderId, paymentId) } });
    expect(good.status).toBe(200);
    expect(good.json).toMatchObject({ verified: true, kind: 'plan', itemId: 'Growth' });

    // Retrying the same payment is fine; a different payment for a paid order is not.
    const again = await api.call('POST', '/api/razorpay/verify', { token, body: { orderId, paymentId, signature: sign(orderId, paymentId) } });
    expect(again.status).toBe(200);
    const other = await api.call('POST', '/api/razorpay/verify', {
      token,
      body: { orderId, paymentId: 'pay_OTHER', signature: sign(orderId, 'pay_OTHER') }
    });
    expect(other.status).toBe(400);

    const plan = await api.call('GET', '/api/billing/plan', { token });
    expect(plan.json.plan).toBe('Growth');
    expect(Date.parse(plan.json.paidUntil)).toBeGreaterThan(Date.now() + 29 * 86_400_000);
  });

  it("won't verify another user's order", async () => {
    const { orderId } = (await api.call('POST', '/api/razorpay/create-order', { token, body: { kind: 'plan', itemId: 'Starter' } })).json;
    const other = (await api.register('thief@example.test')).token;
    const r = await api.call('POST', '/api/razorpay/verify', {
      token: other,
      body: { orderId, paymentId: 'pay_X', signature: sign(orderId, 'pay_X') }
    });
    expect(r.status).toBe(400);
  });
});

describe('webhook', () => {
  it('rejects a bad signature', async () => {
    const r = await webhookCall(capturedEvent('order_TEST1', 'pay_1', 99900), 'wrong-secret');
    expect(r.status).toBe(400);
  });

  it('finalizes a paid order once, even if the browser never returns', async () => {
    const { orderId } = (await api.call('POST', '/api/razorpay/create-order', { token, body: { kind: 'plan', itemId: 'Starter' } })).json;
    const first = await webhookCall(capturedEvent(orderId, 'pay_W1', 99900));
    expect(first.json).toMatchObject({ ok: true, finalized: true });
    const dup = await webhookCall({ ...capturedEvent(orderId, 'pay_W1', 99900), event: 'order.paid' });
    expect(dup.json).toMatchObject({ ok: true, finalized: false });
    expect((await api.call('GET', '/api/billing/plan', { token })).json.plan).toBe('Starter');
  });

  it('ignores amount mismatches, unknown orders and other events', async () => {
    const { orderId } = (await api.call('POST', '/api/razorpay/create-order', { token, body: { kind: 'plan', itemId: 'Starter' } })).json;
    expect((await webhookCall(capturedEvent(orderId, 'pay_W2', 100))).json.ignored).toBe('amount mismatch');
    expect((await webhookCall(capturedEvent('order_UNKNOWN', 'pay_W3', 99900))).json.ignored).toBe('unknown order');
    expect((await webhookCall({ event: 'refund.created', payload: {} })).json.ignored).toBe('refund.created');
    expect((await api.call('GET', '/api/billing/plan', { token })).json.plan).toBe('Free / Explorer');
  });

  it('is disabled without a webhook secret', async () => {
    await api.close();
    api = await startApi({ RAZORPAY_WEBHOOK_SECRET: '' });
    const r = await webhookCall(capturedEvent('order_TEST1', 'pay_1', 99900));
    expect(r.status).toBe(503);
  });
});
