import { afterEach, describe, expect, it } from 'vitest';
import { startApi, type TestApi } from './helpers';

let api: TestApi;
afterEach(async () => {
  await api.close();
});

async function setUp() {
  api = await startApi();
  const token = (await api.register('founder@example.test')).token;
  const note = (body: Record<string, unknown>, auth = token) => api.call('POST', '/api/data/audit', { token: auth, body });
  const read = (before?: number, auth = token) => api.call('GET', `/api/activity${before ? `?before=${before}` : ''}`, { token: auth });
  return { token, note, read };
}

describe('the activity log', () => {
  it("shows the founder's lines newest first, with the readable text the browser sent", async () => {
    const { note, read } = await setUp();
    await note({ action: 'nova_navigate', metadata: { page: 'money' } });
    // A browser can't forge the encrypted part: it is always the server's own.
    await note({
      action: 'nova_action',
      text: 'Log a sale of ₹1,200 to Cash box',
      metadata: { type: 'log_sale', outcome: 'done', sealed: 'enc_v2:forged' }
    });
    const { json } = await read();
    expect(json.more).toBe(false);
    expect(json.entries).toEqual([
      {
        id: expect.any(Number),
        action: 'nova_action',
        at: expect.any(Number),
        text: 'Log a sale of ₹1,200 to Cash box',
        details: { type: 'log_sale', outcome: 'done' }
      },
      { id: expect.any(Number), action: 'nova_navigate', at: expect.any(Number), text: '', details: { page: 'money' } }
    ]);
    expect(json.entries[0].id).toBeGreaterThan(json.entries[1].id);
  });

  it('pages through older lines, 50 at a time, and shows no founder anyone else’s', async () => {
    const { note, read } = await setUp();
    for (let i = 0; i < 55; i++) await note({ action: 'nova_action', text: `Line ${i}` });
    const first = (await read()).json;
    expect(first.entries).toHaveLength(50);
    expect(first.more).toBe(true);
    expect(first.entries[0].text).toBe('Line 54');
    const rest = (await read(first.entries[49].id)).json;
    expect(rest.entries.map((e: { text: string }) => e.text)).toEqual(['Line 4', 'Line 3', 'Line 2', 'Line 1', 'Line 0']);
    expect(rest.more).toBe(false);

    const other = (await api.register('other@example.test')).token;
    expect((await read(undefined, other)).json.entries).toEqual([]);
  });

  it('needs a signed-in founder, keeps details small, and ends with the account', async () => {
    const { token, note, read } = await setUp();
    expect((await api.call('GET', '/api/activity')).status).toBe(401);
    expect((await api.call('POST', '/api/data/audit', { body: { action: 'x' } })).status).toBe(401);
    expect((await note({ action: 'x', metadata: { blob: 'x'.repeat(3000) } })).status).toBe(413);

    await note({ action: 'nova_action', text: 'Mark all alerts as read' });
    expect((await api.call('DELETE', '/api/data/account', { token })).status).toBe(200);
    expect((await read()).json.entries).toEqual([]);
  });
});
