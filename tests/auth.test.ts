import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { startApi, type TestApi } from './helpers';

let api: TestApi;
beforeEach(async () => {
  api = await startApi();
});
afterEach(async () => {
  await api.close();
});

describe('status & routing', () => {
  it('reports configured integrations without auth', async () => {
    const r = await api.call('GET', '/api/status');
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ email: true, payments: true, storage: false });
  });

  it('returns 404 for unknown and 405 for wrong-method API routes', async () => {
    expect((await api.call('GET', '/api/nope')).status).toBe(404);
    expect((await api.call('GET', '/api/auth/request-otp')).status).toBe(405);
  });

  it('rejects malformed JSON', async () => {
    const r = await api.call('POST', '/api/auth/request-otp', { rawBody: '{bad' });
    expect(r.status).toBe(400);
  });
});

describe('sessions', () => {
  it('requires a token on protected routes', async () => {
    expect((await api.call('GET', '/api/auth/session')).status).toBe(401);
    expect((await api.call('GET', '/api/billing/plan')).status).toBe(401);
  });

  it('rejects forged and tampered tokens', async () => {
    const { token } = await api.register('founder@example.test');
    const [payload, sig] = token.split('.');
    const forgedPayload = Buffer.from(JSON.stringify({ uid: 'someone-else', email: 'x@y.z', exp: Date.now() + 1e9 })).toString(
      'base64url'
    );
    expect((await api.call('GET', '/api/auth/session', { token: `${forgedPayload}.${sig}` })).status).toBe(401);
    expect((await api.call('GET', '/api/auth/session', { token: `${payload}.AAAA` })).status).toBe(401);
    expect((await api.call('GET', '/api/auth/session', { token: 'garbage' })).status).toBe(401);
  });
});

describe('registration & sign-in', () => {
  it('registers with an emailed code and returns a working session', async () => {
    const email = 'new@example.test';
    const r1 = await api.call('POST', '/api/auth/request-otp', {
      body: { mode: 'register', email, password: 'Str0ng!Pass', fullName: 'Ada' }
    });
    expect(r1.status).toBe(200);
    expect(api.emails).toHaveLength(1);

    const code = api.lastCode(email);
    const wrong = code === '000000' ? '111111' : '000000';
    const bad = await api.call('POST', '/api/auth/verify-otp', { body: { email, code: wrong } });
    expect(bad.status).toBe(400);

    const ok = await api.call('POST', '/api/auth/verify-otp', { body: { email, code } });
    expect(ok.status).toBe(200);
    expect(ok.json.isNewAccount).toBe(true);

    const session = await api.call('GET', '/api/auth/session', { token: ok.json.token });
    expect(session.status).toBe(200);
    expect(session.json.user.email).toBe(email);

    // A code works only once.
    expect((await api.call('POST', '/api/auth/verify-otp', { body: { email, code } })).status).toBe(400);
  });

  it('refuses to register the same email twice', async () => {
    await api.register('dup@example.test');
    const r = await api.call('POST', '/api/auth/request-otp', {
      body: { mode: 'register', email: 'dup@example.test', password: 'Str0ng!Pass' }
    });
    expect(r.status).toBe(409);
  });

  it('rejects a wrong password at sign-in without sending an email', async () => {
    await api.register('signin@example.test', 'Correct!Pass1');
    const before = api.emails.length;
    const r = await api.call('POST', '/api/auth/request-otp', {
      body: { mode: 'signin', email: 'signin@example.test', password: 'Wrong!Pass1' }
    });
    expect(r.status).toBe(401);
    expect(api.emails.length).toBe(before);
  });

  it('signs in with the right password plus code', async () => {
    await api.register('back@example.test', 'Correct!Pass1');
    const r = await api.call('POST', '/api/auth/request-otp', {
      body: { mode: 'signin', email: 'back@example.test', password: 'Correct!Pass1' }
    });
    expect(r.status).toBe(200);
    const v = await api.call('POST', '/api/auth/verify-otp', {
      body: { email: 'back@example.test', code: api.lastCode('back@example.test') }
    });
    expect(v.status).toBe(200);
    expect(v.json.isNewAccount).toBe(false);
  });

  it('locks a code after 5 wrong attempts', async () => {
    const email = 'lock@example.test';
    await api.call('POST', '/api/auth/request-otp', { body: { mode: 'register', email, password: 'Str0ng!Pass' } });
    const code = api.lastCode(email);
    const wrong = code === '123456' ? '654321' : '123456';
    const results: string[] = [];
    for (let i = 0; i < 5; i++) {
      results.push((await api.call('POST', '/api/auth/verify-otp', { body: { email, code: wrong } })).json.error);
    }
    expect(results[4]).toMatch(/Too many incorrect attempts/);
    const after = await api.call('POST', '/api/auth/verify-otp', { body: { email, code } });
    expect(after.status).toBe(400);
  });

  it('escapes user-controlled text in emails', async () => {
    await api.call('POST', '/api/auth/request-otp', {
      body: { mode: 'register', email: 'xss@example.test', password: 'Str0ng!Pass', fullName: '<img src=x onerror=alert(1)>' }
    });
    const html = api.emails[0].html;
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });
});

describe('password reset', () => {
  it('answers the same for unknown emails and sends nothing', async () => {
    const r = await api.call('POST', '/api/auth/request-reset', { body: { email: 'ghost@example.test' } });
    expect(r.status).toBe(200);
    expect(r.json).toEqual({ ok: true });
    expect(api.emails).toHaveLength(0);
  });

  it('replaces the password and signs the user in', async () => {
    const email = 'reset@example.test';
    await api.register(email, 'Old!Passw0rd');
    const r = await api.call('POST', '/api/auth/request-reset', { body: { email } });
    expect(r.status).toBe(200);
    const code = api.lastCode(email);

    // A reset code can't be used as a sign-in code.
    const misuse = await api.call('POST', '/api/auth/verify-otp', { body: { email, code } });
    expect(misuse.status).toBe(400);

    await api.call('POST', '/api/auth/request-reset', { body: { email } });
    const done = await api.call('POST', '/api/auth/reset-password', {
      body: { email, code: api.lastCode(email), newPassword: 'New!Passw0rd' }
    });
    expect(done.status).toBe(200);
    expect((await api.call('GET', '/api/auth/session', { token: done.json.token })).status).toBe(200);

    const oldPw = await api.call('POST', '/api/auth/request-otp', { body: { mode: 'signin', email, password: 'Old!Passw0rd' } });
    expect(oldPw.status).toBe(401);
    const newPw = await api.call('POST', '/api/auth/request-otp', { body: { mode: 'signin', email, password: 'New!Passw0rd' } });
    expect(newPw.status).toBe(200);
  });

  it('rejects short new passwords and wrong codes', async () => {
    const email = 'weak@example.test';
    await api.register(email);
    await api.call('POST', '/api/auth/request-reset', { body: { email } });
    const code = api.lastCode(email);
    expect((await api.call('POST', '/api/auth/reset-password', { body: { email, code, newPassword: 'short' } })).status).toBe(400);
    const wrong = code === '000000' ? '111111' : '000000';
    expect(
      (await api.call('POST', '/api/auth/reset-password', { body: { email, code: wrong, newPassword: 'Long!Enough1' } })).status
    ).toBe(400);
  });

  it('rate-limits reset requests per email', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 4; i++) {
      statuses.push((await api.call('POST', '/api/auth/request-reset', { body: { email: 'spam@example.test' } })).status);
    }
    expect(statuses).toEqual([200, 200, 200, 429]);
  });
});
