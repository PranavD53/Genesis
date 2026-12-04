import crypto from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { startApi, type TestApi } from './helpers';

let api: TestApi;
afterEach(async () => {
  await api.close();
});

const HOOK = 'h0123456789abcdef0123456789abcd';
const captured = (id: string, paise: number, extra: Record<string, unknown> = {}) => ({
  event: 'payment.captured',
  payload: { payment: { entity: { id, amount: paise, currency: 'INR', method: 'upi', fee: 1180, created_at: 1796000000, ...extra } } }
});
const refunded = (id: string, paise: number) => ({
  event: 'refund.processed',
  payload: { refund: { entity: { id, amount: paise, currency: 'INR', payment_id: 'pay_TEST001', created_at: 1796000100 } } }
});

async function setUp(env: Record<string, string> = {}, extraFetch?: Parameters<typeof startApi>[1]) {
  api = await startApi(env, extraFetch);
  const token = (await api.register('founder@example.test')).token;
  const link = (hookId = HOOK, auth = token) => api.call('POST', '/api/money/razorpay/link', { token: auth, body: { hookId } });
  const inbox = (since = 0, auth = token) => api.call('GET', `/api/money/inbox?hook=${HOOK}&since=${since}`, { token: auth });
  const { url, secret } = (await link()).json as { url: string; secret: string };
  /** Razorpay calling the webhook, signed with `signWith`. */
  const deliver = (payload: unknown, signWith = secret, to = url) => {
    const raw = JSON.stringify(payload);
    const signature = crypto.createHmac('sha256', signWith).update(raw).digest('hex');
    const { pathname, search } = new URL(to);
    return api.call('POST', pathname + search, { rawBody: raw, headers: { 'X-Razorpay-Signature': signature } });
  };
  return { token, link, inbox, url, secret, deliver };
}

describe("Razorpay payments into a founder's money desk", () => {
  it('gives each desk its own webhook link and secret', async () => {
    const { token, link, url, secret } = await setUp();
    expect(url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/api\/money\/razorpay\?hook=[\w-]+$/);
    expect(secret).toMatch(/^[0-9a-f]{32}$/);
    expect((await link()).json).toEqual({ url, secret }); // worked out again, not stored
    expect((await link('another-hook-0123456789')).json.secret).not.toBe(secret);
    expect((await link(HOOK, '')).status).toBe(401);
    expect((await link('short', token)).status).toBe(400);
  });

  it('logs signed payments and refunds, each once', async () => {
    const { deliver, inbox } = await setUp();
    expect((await deliver(captured('pay_TEST001', 50000))).json).toEqual({ ok: true });
    expect((await deliver(captured('pay_TEST001', 50000))).status).toBe(200); // Razorpay retrying
    expect((await deliver(refunded('rfnd_TEST002', 20000))).status).toBe(200);

    const { events } = (await inbox()).json;
    expect(events).toEqual([
      expect.objectContaining({ id: 'pay_TEST001', kind: 'sale', amount: 500, fee: 11.8, at: 1796000000000, note: 'Razorpay UPI' }),
      expect.objectContaining({ id: 'rfnd_TEST002', kind: 'expense', amount: 200, fee: 0, note: 'Razorpay refund' })
    ]);
    // The desk picks up from where it got to.
    expect((await inbox(events[1].receivedAt + 1)).json.events).toEqual([]);
  });

  it('refuses calls that Razorpay did not sign for this desk', async () => {
    const { deliver, inbox, url, secret, token } = await setUp();
    expect((await deliver(captured('pay_FORGED1', 100), 'not-the-secret')).status).toBe(400);
    expect((await deliver(captured('pay_FORGED2', 100), secret, url.replace(/hook=.*/, 'hook=junk'))).status).toBe(400);
    // A made-up link for someone else can't be signed with this desk's secret.
    const forged = Buffer.from(JSON.stringify({ u: 'someone-else', h: HOOK })).toString('base64url');
    expect((await deliver(captured('pay_FORGED3', 100), secret, url.replace(/hook=.*/, `hook=${forged}`))).status).toBe(400);
    expect((await inbox(0, token)).json.events).toEqual([]);
  });

  it('ignores what it cannot log', async () => {
    const { deliver, inbox } = await setUp();
    expect((await deliver(captured('pay_USD0001', 1000, { currency: 'USD' }))).json.ignored).toBe('payment.captured');
    expect((await deliver(captured('pay_ZERO001', 0))).json.ignored).toBe('payment.captured');
    expect((await deliver({ event: 'order.paid', payload: {} })).json.ignored).toBe('order.paid');
    expect((await inbox()).json.events).toEqual([]);
  });

  it("shows each founder only their own desk's payments, and forgets them with the account", async () => {
    const { deliver, inbox, token } = await setUp();
    await deliver(captured('pay_TEST001', 50000));
    const other = (await api.register('other@example.test')).token;
    expect((await inbox(0, other)).json.events).toEqual([]);
    expect((await inbox(0, '')).status).toBe(401);

    expect((await api.call('DELETE', '/api/data/account', { token })).status).toBe(200);
    expect((await inbox(0, token)).json.events).toEqual([]);
  });
});

describe('reading bills and PDF statements', () => {
  const PHOTO = Buffer.alloc(300, 7).toString('base64');
  const read = (token: string, body: Record<string, unknown>) => api.call('POST', '/api/money/read', { token, body });

  it('needs the AI to be set up', async () => {
    const { token } = await setUp();
    expect((await read(token, { kind: 'bill', mimeType: 'image/jpeg', data: PHOTO })).status).toBe(503);
  });

  it('sends the file to Gemini and keeps only checked figures', async () => {
    const sent: any[] = [];
    const replies = [
      { amount: 2300, date: '2026-12-03', vendor: '  Sharma   Electricals ', issuedByUs: false },
      {
        transactions: [
          { date: '2026-12-01', description: 'UPI RAVI', credit: 1200, debit: null },
          { date: '2026-13-01', description: 'not a real day', credit: 5, debit: null },
          { date: '2026-12-02', description: 'Rent', credit: null, debit: '15000' },
          { date: '2026-12-02', description: 'nothing moved', credit: 0, debit: 0 }
        ]
      },
      'this is not JSON'
    ];
    const { token } = await setUp({ GEMINI_API_KEY: 'test-gemini-key' }, (url, init) => {
      if (!url.startsWith('https://generativelanguage.googleapis.com/')) return undefined;
      sent.push(JSON.parse(init.body));
      const reply = replies[sent.length - 1];
      const text = typeof reply === 'string' ? reply : JSON.stringify(reply);
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200 });
    });

    const bill = await read(token, { kind: 'bill', mimeType: 'image/jpeg', data: PHOTO, ventureName: 'Chai Cart' });
    expect(bill.json).toEqual({ bill: { amount: 2300, date: '2026-12-03', vendor: 'Sharma Electricals', kind: 'expense' } });
    expect(sent[0].contents[0].parts[0]).toEqual({ inlineData: { mimeType: 'image/jpeg', data: PHOTO } });
    expect(sent[0].contents[0].parts[1].text).toContain('"Chai Cart"');

    const statement = await read(token, { kind: 'statement', mimeType: 'application/pdf', data: PHOTO });
    expect(statement.json).toEqual({
      lines: [
        { date: '2026-12-01', kind: 'sale', amount: 1200, note: 'UPI RAVI' },
        { date: '2026-12-02', kind: 'expense', amount: 15000, note: 'Rent' }
      ]
    });

    expect((await read(token, { kind: 'bill', mimeType: 'image/jpeg', data: PHOTO })).status).toBe(502);
    expect(sent).toHaveLength(3);
  });

  it('refuses files it should not send', async () => {
    const { token } = await setUp({ GEMINI_API_KEY: 'test-gemini-key' });
    expect((await read(token, { kind: 'bill', mimeType: 'text/html', data: PHOTO })).status).toBe(400);
    expect((await read(token, { kind: 'statement', mimeType: 'image/jpeg', data: PHOTO })).status).toBe(400);
    expect((await read(token, { kind: 'bill', mimeType: 'image/jpeg', data: 'abc' })).status).toBe(400);
    expect((await read(token, { kind: 'bill', mimeType: 'image/jpeg', data: `${PHOTO}<script>` })).status).toBe(400);
    expect((await read('', { kind: 'bill', mimeType: 'image/jpeg', data: PHOTO })).status).toBe(401);
  });
});
