import { afterEach, describe, expect, it } from 'vitest';
import { startApi, type TestApi } from './helpers';

let api: TestApi;
afterEach(async () => {
  await api.close();
});

const DAY = 24 * 60 * 60 * 1000;
const KEYS = { TAVILY_API_KEY: 'tvly-test', GEMINI_API_KEY: 'gemini-test' };
const VENTURE = {
  ventureId: 'b3b0c1d2-0000-4000-8000-000000000001',
  ventureName: 'Chai Point',
  industry: 'Food & beverage',
  location: 'Pune',
  focus: 'Tea stalls near offices'
};
type Result = { title: string; url: string; content: string };

/** A founder on a server whose Tavily and Gemini calls are answered here. */
async function setUp(env: Record<string, string> = KEYS) {
  const searches: string[] = [];
  const prompts: string[] = [];
  const web: Record<'funding' | 'scheme' | 'news', Result[]> = { funding: [], scheme: [], news: [] };
  /** Gemini's next reply; 'fail' makes it answer with an error. */
  let reply: unknown = { findings: [] };
  api = await startApi(env, (url, init) => {
    if (url === 'https://api.tavily.com/search') {
      const { query } = JSON.parse(init.body);
      searches.push(query);
      const kind = /grants/.test(query) ? 'funding' : /schemes/.test(query) ? 'scheme' : 'news';
      return new Response(JSON.stringify({ answer: '', results: web[kind] }), { status: 200 });
    }
    if (url.startsWith('https://generativelanguage.googleapis.com/')) {
      const parts = JSON.parse(init.body).contents[0].parts;
      prompts.push(parts[parts.length - 1].text);
      if (reply === 'fail') return new Response('overloaded', { status: 503 });
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }] }), { status: 200 });
    }
    return undefined;
  });
  const token = (await api.register('founder@example.test')).token;
  const watch = (body: Record<string, unknown> = VENTURE, auth = token) => api.call('PUT', '/api/monitor', { token: auth, body });
  const inbox = (ventureId = VENTURE.ventureId, since = 0, auth = token) =>
    api.call('GET', `/api/monitor?ventureId=${encodeURIComponent(ventureId)}&since=${since}`, { token: auth });
  const setReply = (r: unknown) => {
    reply = r;
  };
  return { token, searches, prompts, web, setReply, watch, inbox };
}

describe('daily venture checks', () => {
  it('start for a venture and say whether this server can run them', async () => {
    const { watch, inbox } = await setUp();
    expect((await watch()).json).toEqual({ watching: true, checkedAt: null, ready: true });
    expect((await inbox()).json).toEqual({ watching: true, checkedAt: null, ready: true, findings: [] });

    await api.close();
    const bare = await setUp({});
    expect((await bare.watch()).json).toEqual({ watching: true, checkedAt: null, ready: false });
    expect(await api.runMonitoring()).toBe(0);
  });

  it('run once a day and keep what the AI picks, with links from the search itself', async () => {
    const { token, watch, inbox, web, searches, prompts, setReply } = await setUp();
    await watch();
    web.funding = [{ title: 'Pune food startup grant', url: 'https://grants.example/pune', content: 'Applications open till 31 Dec' }];
    web.scheme = [{ title: 'PMFME subsidy', url: 'https://schemes.example/pmfme', content: '35% credit-linked subsidy' }];
    web.news = [
      { title: 'Milk prices rise', url: 'https://news.example/milk', content: 'Dairy costs up 8%' },
      { title: 'Celebrity gossip', url: 'https://news.example/gossip', content: 'Unrelated' },
      { title: 'Bad link', url: 'javascript:alert(1)', content: 'x' }
    ];
    setReply({
      findings: [
        { n: 1, kind: 'funding', severity: 'opportunity', headline: 'Pune grant open till 31 Dec', impact: 'Up to ₹5 lakh.', action: 'Apply this week.', url: 'https://evil.example' },
        { n: 3, kind: 'rumour', severity: 'panic', headline: 'Milk costs up 8%', impact: 'Chai costs more.', action: 'Revisit prices.' },
        { n: 9, kind: 'news', severity: 'watch', headline: 'Made up' },
        { n: 2, kind: 'scheme', severity: 'opportunity', headline: '' }
      ]
    });
    // Days in the past, so `since` below is a time the server accepts.
    const t0 = Date.now() - 3 * DAY;
    expect(await api.runMonitoring(t0)).toBe(1);
    expect(searches).toHaveLength(3);
    expect(searches.every(q => q.includes('Food & beverage') && q.includes('Pune'))).toBe(true);
    expect(prompts[0]).toContain('What it does: Tea stalls near offices');
    expect(prompts[0]).toContain('1. [funding] Pune food startup grant');
    expect(prompts[0]).not.toContain('Bad link');

    const first = (await inbox()).json;
    expect(first.checkedAt).toBe(t0);
    expect(first.findings).toEqual([
      {
        id: expect.stringMatching(/^mon-[0-9a-f]{16}$/),
        kind: 'funding',
        severity: 'opportunity',
        headline: 'Pune grant open till 31 Dec',
        impact: 'Up to ₹5 lakh.',
        action: 'Apply this week.',
        url: 'https://grants.example/pune',
        foundAt: t0
      },
      {
        id: expect.stringMatching(/^mon-[0-9a-f]{16}$/),
        kind: 'news',
        severity: 'watch',
        headline: 'Milk costs up 8%',
        impact: 'Chai costs more.',
        action: 'Revisit prices.',
        url: 'https://news.example/milk',
        foundAt: t0
      }
    ]);
    expect((await api.call('GET', '/api/activity', { token })).json.entries[0]).toMatchObject({
      action: 'daily_check',
      text: 'Daily check for Chai Point: 2 new alerts',
      details: { ventureId: VENTURE.ventureId, found: 2 }
    });

    // Not due again the same day.
    expect(await api.runMonitoring(t0 + 60_000)).toBe(0);
    // The next day the same links aren't looked at again, so with nothing new the AI isn't asked.
    expect(await api.runMonitoring(t0 + DAY + 1)).toBe(1);
    expect(searches).toHaveLength(6);
    expect(prompts).toHaveLength(1);
    // A new link is.
    web.news.push({ title: 'New GST rule for cafes', url: 'https://news.example/gst', content: 'From January' });
    setReply({ findings: [{ n: 1, kind: 'news', severity: 'critical', headline: 'GST changes for cafes', impact: 'Bills change.', action: 'Ask your CA.' }] });
    expect(await api.runMonitoring(t0 + 2 * DAY + 2)).toBe(1);
    expect(prompts[1]).toContain('1. [news] New GST rule for cafes');
    expect(prompts[1]).not.toContain('Milk prices rise');
    expect((await inbox(VENTURE.ventureId, t0 + 1)).json.findings.map((f: { headline: string }) => f.headline)).toEqual([
      'GST changes for cafes'
    ]);
  });

  it('look at the same links again the next day when the AI fails', async () => {
    const { watch, inbox, web, prompts, setReply } = await setUp();
    await watch();
    web.news = [{ title: 'Milk prices rise', url: 'https://news.example/milk', content: 'Dairy costs up 8%' }];
    setReply('fail');
    const t0 = Date.now() - 2 * DAY;
    expect(await api.runMonitoring(t0)).toBe(0);
    setReply({ findings: [{ n: 1, kind: 'news', severity: 'watch', headline: 'Milk costs up 8%', impact: '', action: '' }] });
    expect(await api.runMonitoring(t0 + DAY + 1)).toBe(1);
    expect(prompts[1]).toContain('Milk prices rise');
    expect((await inbox()).json.findings).toHaveLength(1);
  });

  it('end when the founder turns them off, and show no founder anyone else’s findings', async () => {
    const { watch, inbox, web, setReply } = await setUp();
    await watch();
    web.funding = [{ title: 'Grant', url: 'https://grants.example/a', content: 'Open' }];
    setReply({ findings: [{ n: 1, kind: 'funding', severity: 'opportunity', headline: 'Grant open', impact: '', action: '' }] });
    expect(await api.runMonitoring()).toBe(1);
    expect((await inbox()).json.findings).toHaveLength(1);

    const other = (await api.register('other@example.test')).token;
    expect((await inbox(VENTURE.ventureId, 0, other)).json).toEqual({ watching: false, checkedAt: null, ready: true, findings: [] });

    expect((await watch({ ventureId: VENTURE.ventureId, off: true })).json).toEqual({ watching: false, checkedAt: null, ready: true });
    expect((await inbox()).json).toMatchObject({ watching: false, findings: [] });
    expect(await api.runMonitoring(Date.now() + 2 * DAY)).toBe(0);
  });

  it("move from a venture's name to its cloud id once it is saved", async () => {
    const { watch, inbox } = await setUp();
    await watch({ ...VENTURE, ventureId: 'Chai Point' });
    await watch(VENTURE);
    expect((await inbox('Chai Point')).json.watching).toBe(false);
    expect((await inbox()).json.watching).toBe(true);
  });

  it('cover at most 10 ventures a founder a day, and end with the account', async () => {
    const { token, watch, inbox } = await setUp();
    for (let i = 0; i < 12; i++) await watch({ ...VENTURE, ventureId: `v${i}`, ventureName: `Venture ${i}` });
    let checked = 0;
    for (let tick = 0; tick < 3; tick++) checked += await api.runMonitoring();
    expect(checked).toBe(10);

    expect((await api.call('DELETE', '/api/data/account', { token })).status).toBe(200);
    expect((await inbox('v11')).json.watching).toBe(false);
  });

  it('need a signed-in founder and a venture', async () => {
    const { watch, inbox } = await setUp();
    expect((await api.call('PUT', '/api/monitor', { body: VENTURE })).status).toBe(401);
    expect((await api.call('GET', '/api/monitor?ventureId=x')).status).toBe(401);
    expect((await watch({ ventureName: 'No id' })).status).toBe(400);
    expect((await inbox('')).status).toBe(400);
  });
});
