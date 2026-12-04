import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { startApi, type TestApi } from './helpers';

let api: TestApi;
let token: string;
beforeEach(async () => {
  api = await startApi();
  token = (await api.register('founder@example.test')).token;
});
afterEach(async () => {
  await api.close();
});

const plan = (extra: Record<string, unknown> = {}) => ({
  ventureId: 'v1',
  ventureName: 'Chai Cart',
  time: '09:00',
  days: [0, 1, 2, 3, 4, 5, 6],
  endDate: null,
  timeZone: 'Asia/Kolkata',
  ...extra
});
const save = (body: unknown, auth = token) => api.call('PUT', '/api/checkins', { token: auth, body });
// January 2030 in India: the 7th is a Monday.
const at = (day: number, hhmm: string) => new Date(`2030-01-${String(day).padStart(2, '0')}T${hhmm}:00+05:30`);
const reminders = () => api.emails.filter(m => m.subject.startsWith('Check-in time'));

describe('check-in reminders', () => {
  it('need a signed-in founder and a sensible plan', async () => {
    expect((await save(plan(), '')).status).toBe(401);
    expect((await save(plan({ time: '9am' }))).status).toBe(400);
    expect((await save(plan({ days: [] }))).status).toBe(400);
    expect((await save(plan({ days: [7, -1, 'x'] }))).status).toBe(400);
    expect((await save(plan({ endDate: '2030-02-30' }))).status).toBe(400);
    expect((await save(plan({ timeZone: 'Mars/Olympus' }))).status).toBe(400);
  });

  it("go out once a day, at the founder's local time, on their days", async () => {
    expect((await save(plan({ days: [1, 3] }))).status).toBe(200); // Mondays and Wednesdays
    expect(await api.runReminders(at(7, '08:55'))).toBe(0);
    expect(await api.runReminders(at(7, '09:05'))).toBe(1);
    expect(await api.runReminders(at(7, '18:00'))).toBe(0); // already sent today
    expect(await api.runReminders(at(8, '09:05'))).toBe(0); // Tuesday
    expect(await api.runReminders(at(9, '09:05'))).toBe(1); // Wednesday

    const [mail] = reminders();
    expect(mail.to).toBe('founder@example.test');
    expect(mail.subject).toBe('Check-in time: Chai Cart');
    expect(mail.html).toContain('Good morning, Test.');
    expect(mail.html).toContain('Chai Cart check-in with Nova');
  });

  it('stop after the end date, and when turned off', async () => {
    await save(plan({ endDate: '2030-01-07' }));
    expect(await api.runReminders(at(8, '09:05'))).toBe(0);
    // The finished plan was cleared, so an earlier day finds nothing either.
    expect(await api.runReminders(at(7, '09:05'))).toBe(0);

    await save(plan());
    expect((await save({ ventureId: 'v1', off: true })).json).toEqual({ reminder: false });
    expect(await api.runReminders(at(7, '09:05'))).toBe(0);
  });

  it('stay one per venture when its id changes on saving to the cloud', async () => {
    await save(plan({ ventureId: 'v_local_1' }));
    await save(plan({ ventureId: '6f1c2d4e-0000-4000-8000-000000000001' }));
    expect(await api.runReminders(at(7, '09:05'))).toBe(1);
  });

  it('are capped per founder per day, to protect the email quota', async () => {
    for (let i = 1; i <= 6; i++) await save(plan({ ventureId: `v${i}`, ventureName: `Venture ${i}` }));
    expect(await api.runReminders(at(7, '09:05'))).toBe(5);
  });

  it('escape the venture name', async () => {
    await save(plan({ ventureName: '<img src=x onerror=alert(1)>' }));
    await api.runReminders(at(7, '09:05'));
    expect(reminders()[0].html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(reminders()[0].html).not.toContain('<img');
  });

  it('end with the account', async () => {
    await save(plan());
    expect((await api.call('DELETE', '/api/data/account', { token })).status).toBe(200);
    expect(await api.runReminders(at(7, '09:05'))).toBe(0);
  });
});
