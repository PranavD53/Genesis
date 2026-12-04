import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { vi } from 'vitest';
import { createGenesisApi } from '../server/genesisApi';

export const TEST_ENV: Record<string, string> = {
  APP_ENCRYPTION_SECRET: 'test-encryption-secret-0123456789abcdef',
  APP_SESSION_SECRET: 'test-session-secret-0123456789abcdef',
  BREVO_API_KEY: 'xkeysib-test',
  BREVO_SENDER_EMAIL: 'noreply@example.test',
  RAZORPAY_KEY_ID: 'rzp_test_key',
  RAZORPAY_KEY_SECRET: 'rzp_test_secret',
  RAZORPAY_WEBHOOK_SECRET: 'rzp_webhook_secret'
};

export interface SentEmail {
  to: string;
  subject: string;
  html: string;
}

const realFetch = globalThis.fetch;

/**
 * Starts the API on an ephemeral port with in-memory stores, and stubs outbound calls
 * to Brevo and Razorpay so nothing leaves the machine.
 */
export async function startApi(
  envOverrides: Record<string, string> = {},
  /** Answers other outbound calls (e.g. a fake Supabase); return undefined to fall through. */
  extraFetch?: (url: string, init?: any) => Response | undefined | Promise<Response | undefined>
) {
  const emails: SentEmail[] = [];
  let orderSeq = 0;

  vi.stubGlobal('fetch', async (input: any, init?: any) => {
    const url = String(input?.url ?? input);
    if (url.startsWith('https://api.brevo.com/')) {
      const body = JSON.parse(init.body);
      emails.push({ to: body.to[0].email, subject: body.subject, html: body.htmlContent });
      return new Response(JSON.stringify({ messageId: `msg-${emails.length}` }), { status: 201 });
    }
    if (url === 'https://api.razorpay.com/v1/orders') {
      const body = JSON.parse(init.body);
      orderSeq += 1;
      return new Response(JSON.stringify({ id: `order_TEST${orderSeq}`, amount: body.amount, currency: body.currency }), {
        status: 200
      });
    }
    if (url.startsWith('http://127.0.0.1:')) return realFetch(input, init);
    if (extraFetch) {
      const res = await extraFetch(url, init);
      if (res) return res;
    }
    throw new Error(`Unexpected outbound fetch in test: ${url}`);
  });

  const api = createGenesisApi({ ...TEST_ENV, ...envOverrides });
  const server = http.createServer((req, res) => {
    api(req, res, () => {
      res.writeHead(404).end('not an api route');
    });
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  async function call(
    method: string,
    path: string,
    opts: { body?: unknown; token?: string; rawBody?: string; headers?: Record<string, string> } = {}
  ) {
    const headers: Record<string, string> = { ...(opts.headers || {}) };
    if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
    let payload: string | undefined = opts.rawBody;
    if (payload === undefined && opts.body !== undefined) payload = JSON.stringify(opts.body);
    if (payload !== undefined) headers['Content-Type'] = 'application/json';
    const res = await realFetch(base + path, { method, headers, body: payload });
    const text = await res.text();
    let json: any = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }
    return { status: res.status, json };
  }

  const lastCode = (to: string) => {
    const mail = [...emails].reverse().find(m => m.to === to);
    const code = mail?.subject.match(/(\d{6})\s*$/)?.[1];
    if (!code) throw new Error(`No code emailed to ${to}`);
    return code;
  };

  async function register(email: string, password = 'Str0ng!Pass', fullName = 'Test Founder') {
    const r1 = await call('POST', '/api/auth/request-otp', { body: { mode: 'register', email, password, fullName } });
    if (r1.status !== 200) throw new Error(`request-otp failed: ${r1.status} ${JSON.stringify(r1.json)}`);
    const r2 = await call('POST', '/api/auth/verify-otp', { body: { email, code: lastCode(email) } });
    if (r2.status !== 200) throw new Error(`verify-otp failed: ${r2.status} ${JSON.stringify(r2.json)}`);
    return r2.json as { token: string; user: { id: string; email: string; fullName: string }; isNewAccount: boolean };
  }

  async function close() {
    await new Promise<void>(resolve => server.close(() => resolve()));
    vi.unstubAllGlobals();
  }

  /** Runs the check-in reminder pass as if the clock read `at`. */
  const runReminders = (at: Date) => api.runCheckInReminders(at);
  /** Runs the daily venture checks as if the clock read `now` (epoch ms). */
  const runMonitoring = (now?: number) => api.runMonitoring(now);
  /** Sends the document renewal reminders due as if the clock read `at`. */
  const runDocumentReminders = (at: Date) => api.runDocumentReminders(at);

  return { base, call, emails, lastCode, register, close, runReminders, runMonitoring, runDocumentReminders };
}

export type TestApi = Awaited<ReturnType<typeof startApi>>;
