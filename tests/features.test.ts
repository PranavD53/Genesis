import { afterEach, describe, expect, it } from 'vitest';
import { startApi, type TestApi } from './helpers';

let api: TestApi | null = null;
afterEach(async () => {
  await api?.close();
  api = null;
});

describe('trusted devices', () => {
  async function trustedSignIn(email: string, password: string) {
    api = await startApi();
    await api.register(email, password);
    await api.call('POST', '/api/auth/request-otp', { body: { mode: 'signin', email, password } });
    const v = await api.call('POST', '/api/auth/verify-otp', {
      body: { email, code: api.lastCode(email), trustDevice: true }
    });
    expect(v.status).toBe(200);
    expect(typeof v.json.deviceToken).toBe('string');
    return v.json.deviceToken as string;
  }

  it('lets a trusted device skip the email code, but still checks the password', async () => {
    const deviceToken = await trustedSignIn('trust@example.test', 'Trust!Pass1');
    const sent = api!.emails.length;

    const ok = await api!.call('POST', '/api/auth/request-otp', {
      body: { mode: 'signin', email: 'trust@example.test', password: 'Trust!Pass1', deviceToken }
    });
    expect(ok.status).toBe(200);
    expect(ok.json.trusted).toBe(true);
    expect(ok.json.token).toBeTruthy();
    expect(api!.emails.length).toBe(sent); // no code emailed

    const session = await api!.call('GET', '/api/auth/session', { token: ok.json.token });
    expect(session.status).toBe(200);

    const wrong = await api!.call('POST', '/api/auth/request-otp', {
      body: { mode: 'signin', email: 'trust@example.test', password: 'Wrong!Pass1', deviceToken }
    });
    expect(wrong.status).toBe(401);
  });

  it('only issues a device token when asked', async () => {
    api = await startApi();
    const reg = await api.register('notrust@example.test', 'NoTrust!Pass1');
    expect((reg as any).deviceToken).toBeUndefined();
  });

  it('never accepts a device token as a session', async () => {
    const deviceToken = await trustedSignIn('nosession@example.test', 'NoSession!1');
    const r = await api!.call('GET', '/api/auth/session', { token: deviceToken });
    expect(r.status).toBe(401);
  });

  it('ignores tampered tokens and tokens for another account', async () => {
    const deviceToken = await trustedSignIn('owner@example.test', 'Owner!Pass1');
    await api!.register('other@example.test', 'Other!Pass1');

    const other = await api!.call('POST', '/api/auth/request-otp', {
      body: { mode: 'signin', email: 'other@example.test', password: 'Other!Pass1', deviceToken }
    });
    expect(other.status).toBe(200);
    expect(other.json.trusted).toBeUndefined();

    const [payload, sig] = deviceToken.split('.');
    const tampered = `${payload}.${sig.slice(0, -2)}${sig.endsWith('AA') ? 'BB' : 'AA'}`;
    const t = await api!.call('POST', '/api/auth/request-otp', {
      body: { mode: 'signin', email: 'owner@example.test', password: 'Owner!Pass1', deviceToken: tampered }
    });
    expect(t.json.trusted).toBeUndefined();
  });

  it('is revoked by a password reset', async () => {
    const deviceToken = await trustedSignIn('reset-trust@example.test', 'Before!Pass1');
    await api!.call('POST', '/api/auth/request-reset', { body: { email: 'reset-trust@example.test' } });
    const reset = await api!.call('POST', '/api/auth/reset-password', {
      body: { email: 'reset-trust@example.test', code: api!.lastCode('reset-trust@example.test'), newPassword: 'After!Pass1' }
    });
    expect(reset.status).toBe(200);

    const r = await api!.call('POST', '/api/auth/request-otp', {
      body: { mode: 'signin', email: 'reset-trust@example.test', password: 'After!Pass1', deviceToken }
    });
    expect(r.status).toBe(200);
    expect(r.json.trusted).toBeUndefined();
  });
});

describe('share links', () => {
  const VENTURE_ID = '22222222-2222-4222-8222-222222222222';

  /** Registers on a storage-less API, then restarts with a fake Supabase holding one venture for that user. */
  async function withFakeSupabase() {
    api = await startApi();
    const { token, user } = await api.register('share@example.test', 'Share!Pass1');
    await api.close();

    const missing = () =>
      new Response(JSON.stringify({ code: 'PGRST205', message: 'Could not find the table' }), { status: 404 });
    api = await startApi(
      { SUPABASE_URL: 'https://fake.supabase.test', SUPABASE_SERVICE_ROLE_KEY: 'service-role-test' },
      url => {
        if (!url.startsWith('https://fake.supabase.test/rest/v1/')) return undefined;
        const path = decodeURIComponent(url.slice('https://fake.supabase.test/rest/v1/'.length));
        if (path.startsWith('ventures?')) {
          const own = path.includes(`id=eq.${VENTURE_ID}`) && path.includes(`user_id=eq.${user.id}`);
          const rows = own
            ? [
                {
                  id: VENTURE_ID,
                  user_id: user.id,
                  name: 'Shared Cafe',
                  industry: 'Food',
                  venture_snapshot: {
                    operatingMetrics: { cashBalanceValue: 123456 },
                    refinementHistory: [{ changedField: 'secret' }],
                    marketAnalysis: { tam: '₹100 Cr' }
                  },
                  market_analysis: { tam: '₹100 Cr', sam: '₹10 Cr', som: '₹1 Cr' },
                  signals: [{ headline: 'private alert' }]
                }
              ]
            : [];
          return new Response(JSON.stringify(rows), { status: 200 });
        }
        // Migrations 004/005 "not applied": the server falls back to in-memory stores.
        return missing();
      }
    );
    return { token, user };
  }

  it('creates a read-only link that leaves out private data, and can be turned off', async () => {
    const { token } = await withFakeSupabase();

    const created = await api!.call('POST', '/api/data/ventures/share', { token, body: { ventureId: VENTURE_ID } });
    expect(created.status).toBe(200);
    expect(created.json.token).toMatch(/^[A-Za-z0-9_-]{20,64}$/);

    const view = await api!.call('GET', `/api/share?token=${created.json.token}`);
    expect(view.status).toBe(200);
    expect(view.json.venture.startupDetails.name).toBe('Shared Cafe');
    expect(view.json.venture.marketAnalysis.tam).toBe('₹100 Cr');
    for (const k of ['operatingMetrics', 'signals', 'refinementHistory', 'id']) expect(view.json.venture[k]).toBeUndefined();

    // A new link replaces the old one.
    const second = await api!.call('POST', '/api/data/ventures/share', { token, body: { ventureId: VENTURE_ID } });
    expect((await api!.call('GET', `/api/share?token=${created.json.token}`)).status).toBe(404);
    expect((await api!.call('GET', `/api/share?token=${second.json.token}`)).status).toBe(200);

    await api!.call('POST', '/api/data/ventures/unshare', { token, body: { ventureId: VENTURE_ID } });
    expect((await api!.call('GET', `/api/share?token=${second.json.token}`)).status).toBe(404);
  });

  it("refuses to share someone else's or an unsaved venture", async () => {
    const { token } = await withFakeSupabase();
    const notMine = await api!.call('POST', '/api/data/ventures/share', {
      token,
      body: { ventureId: '33333333-3333-4333-8333-333333333333' }
    });
    expect(notMine.status).toBe(404);
    const local = await api!.call('POST', '/api/data/ventures/share', { token, body: { ventureId: 'v_local123' } });
    expect(local.status).toBe(400);
    const anon = await api!.call('POST', '/api/data/ventures/share', { body: { ventureId: VENTURE_ID } });
    expect(anon.status).toBe(401);
  });

  it('rejects malformed and unknown tokens', async () => {
    api = await startApi();
    expect((await api.call('GET', '/api/share?token=short')).status).toBe(404);
    expect((await api.call('GET', `/api/share?token=${'x'.repeat(32)}`)).status).toBe(404);
  });
});

describe('metrics', () => {
  it('records only known events and sanitises their fields', async () => {
    api = await startApi();
    const r = await api.call('POST', '/api/metrics', {
      body: {
        anonId: 'abcdef1234567890',
        events: [
          { name: 'LCP', value: 1234, props: { rating: 'good' } },
          { name: 'stage_view', stage: 'market' },
          { name: 'not_allowed', value: 1 },
          { name: 'CLS', value: 'NaN-ish' },
          null
        ]
      }
    });
    expect(r.status).toBe(200);
    expect(r.json.recorded).toBe(3);
  });

  it('caps the batch size', async () => {
    api = await startApi();
    const events = Array.from({ length: 40 }, () => ({ name: 'stage_view', stage: 'dna' }));
    const r = await api.call('POST', '/api/metrics', { body: { events } });
    expect(r.json.recorded).toBe(25);
  });
});
