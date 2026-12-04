import { afterEach, describe, expect, it } from 'vitest';
import { startApi, type TestApi } from './helpers';

let api: TestApi;
afterEach(async () => {
  await api.close();
});

const KEYS = { GEMINI_API_KEY: 'gemini-test' };
const VENTURE = { ventureId: 'b3b0c1d2-0000-4000-8000-000000000001', ventureName: 'Chai Point' };
const PDF = Buffer.from('%PDF-1.4 FSSAI licence for Chai Point, valid till 15 Jan 2099').toString('base64');
const FSSAI = {
  title: 'FSSAI licence',
  category: 'registration',
  summary: 'Food business licence for Chai Point, issued by FSSAI.',
  issuedOn: '2094-01-16',
  expiresOn: '2099-01-15',
  secrets: false
};
const SB = 'https://fake.supabase.test';
/** 10 am (or `time`) India time on `day`. */
const at = (day: string, time = '10:00') => new Date(`${day}T${time}:00+05:30`);

/**
 * A founder on a server whose Gemini calls are answered here; `extra` answers other outbound calls. With `token`,
 * that founder is used instead of registering one.
 */
async function setUp(
  env: Record<string, string> = KEYS,
  extra?: (url: string, init: any) => Response | undefined,
  given?: string
) {
  const reads: Array<{ prompt: string; file: { mimeType: string; data: string } }> = [];
  /** Gemini's next reply; 'fail' makes it answer with an error. */
  let reply: unknown = FSSAI;
  api = await startApi(env, (url, init) => {
    if (url.startsWith('https://generativelanguage.googleapis.com/')) {
      const [file, prompt] = JSON.parse(init.body).contents[0].parts;
      reads.push({ prompt: prompt.text, file: file.inlineData });
      if (reply === 'fail') return new Response('overloaded', { status: 503 });
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }] }), { status: 200 });
    }
    return extra?.(url, init);
  });
  const token = given ?? (await api.register('founder@example.test')).token;
  const upload = (extra: Record<string, unknown> = {}, auth = token) =>
    api.call('POST', '/api/vault', {
      token: auth,
      body: { ...VENTURE, fileName: 'scan.pdf', mimeType: 'application/pdf', data: PDF, ...extra }
    });
  const list = (auth = token) => api.call('GET', `/api/vault?ventureId=${VENTURE.ventureId}`, { token: auth });
  const open = (id: string, auth = token) => api.call('GET', `/api/vault/file?id=${id}`, { token: auth });
  const edit = (body: Record<string, unknown>, auth = token) => api.call('PATCH', '/api/vault', { token: auth, body });
  const remove = (id: string, auth = token) => api.call('DELETE', '/api/vault', { token: auth, body: { id } });
  const activity = async (auth = token) => (await api.call('GET', '/api/activity', { token: auth })).json.entries as any[];
  const setReply = (r: unknown) => {
    reply = r;
  };
  return { token, reads, setReply, upload, list, open, edit, remove, activity };
}

describe('the document vault', () => {
  it('files an upload with what the AI read, and shows it only to its founder', async () => {
    const { upload, list, open, edit, remove, activity, reads } = await setUp();
    const res = await upload();
    expect(res.status).toBe(200);
    expect(res.json).toEqual({
      read: true,
      document: {
        id: expect.stringMatching(/^[0-9a-f-]{36}$/),
        ventureId: VENTURE.ventureId,
        ventureName: 'Chai Point',
        fileName: 'scan.pdf',
        mimeType: 'application/pdf',
        size: Buffer.from(PDF, 'base64').length,
        category: 'registration',
        title: 'FSSAI licence',
        summary: 'Food business licence for Chai Point, issued by FSSAI.',
        issuedOn: '2094-01-16',
        expiresOn: '2099-01-15',
        remindOn: '2098-12-16',
        uploadedAt: expect.any(Number)
      }
    });
    expect(reads[0].file).toEqual({ mimeType: 'application/pdf', data: PDF });
    expect(reads[0].prompt).toContain('called "Chai Point"');

    const id = res.json.document.id;
    expect((await list()).json).toEqual({ documents: [res.json.document], filing: true });
    expect((await open(id)).json).toEqual({ fileName: 'scan.pdf', mimeType: 'application/pdf', data: PDF });
    expect((await activity())[0]).toMatchObject({
      action: 'document_filed',
      text: 'Filed FSSAI licence',
      details: { documentId: id, category: 'registration' }
    });

    const other = (await api.register('other@example.test')).token;
    expect((await list(other)).json.documents).toEqual([]);
    expect((await open(id, other)).status).toBe(404);
    expect((await edit({ id, title: 'Mine now' }, other)).status).toBe(404);
    expect((await remove(id, other)).status).toBe(404);
    expect(await activity(other)).toEqual([]);
  });

  it('never keeps a document that shows a password, PIN or OTP', async () => {
    const { upload, list, activity, setReply } = await setUp();
    setReply({ ...FSSAI, title: 'Net banking welcome letter', secrets: true });
    const res = await upload();
    expect(res.status).toBe(422);
    expect(res.json.error).toBe('SECRETS_FOUND');
    expect((await list()).json.documents).toEqual([]);
    expect((await activity()).some(e => e.action === 'document_filed')).toBe(false);
  });

  it("keeps a document the AI can't read under Other, for the founder to name and date", async () => {
    const { upload, list, open, edit, remove, setReply } = await setUp();
    setReply('fail');
    const res = await upload({ fileName: 'IMG_2041.jpg', mimeType: 'image/jpeg' });
    expect(res.json).toMatchObject({
      read: false,
      document: { title: 'IMG_2041', category: 'other', summary: '', expiresOn: null, remindOn: null }
    });
    const id = res.json.document.id;

    const edited = await edit({ id, title: 'Shop rent agreement', category: 'contracts', expiresOn: '2099-03-31' });
    expect(edited.json.document).toMatchObject({
      title: 'Shop rent agreement',
      category: 'contracts',
      expiresOn: '2099-03-31',
      remindOn: '2099-03-01'
    });
    // Without an expiry date there is nothing to remind about.
    expect((await edit({ id, expiresOn: null })).json.document).toMatchObject({ expiresOn: null, remindOn: null });
    expect((await edit({ id, category: 'secret-stuff' })).status).toBe(400);
    expect((await edit({ id, expiresOn: '2099-02-30' })).status).toBe(400);
    expect((await edit({ id, title: '   ' })).status).toBe(400);
    expect((await edit({ id })).status).toBe(400);

    expect((await remove(id)).json).toEqual({ removed: true });
    expect((await list()).json.documents).toEqual([]);
    expect((await open(id)).status).toBe(404);

    await api.close();
    const bare = await setUp({});
    expect((await bare.upload()).json).toMatchObject({ read: false, document: { title: 'scan', category: 'other' } });
    expect((await bare.list()).json.filing).toBe(false);
  });

  it('emails renewal reminders 30 and 7 days before expiry, from 9 am India time, once each', async () => {
    const { upload, activity, setReply } = await setUp({ ...KEYS, APP_PUBLIC_URL: 'https://genesis.example' });
    await upload(); // expires 15 Jan 2099: reminders on 16 Dec 2098 and 8 Jan 2099
    setReply({ ...FSSAI, title: 'Shop and establishment licence', expiresOn: '2099-02-07' });
    await upload(); // expires 7 Feb 2099: reminders on 8 Jan and 31 Jan 2099
    const renewals = () => api.emails.filter(m => m.subject.startsWith('Renewal due'));

    expect(await api.runDocumentReminders(at('2098-12-15'))).toBe(0);
    expect(await api.runDocumentReminders(at('2098-12-16', '08:59'))).toBe(0);
    expect(await api.runDocumentReminders(at('2098-12-16'))).toBe(1);
    expect(await api.runDocumentReminders(at('2098-12-16', '10:01'))).toBe(0);
    expect(renewals()).toHaveLength(1);
    expect(renewals()[0]).toMatchObject({ to: 'founder@example.test', subject: 'Renewal due: FSSAI licence expires on 15 Jan 2099' });
    expect(renewals()[0].html).toContain('Time to renew your FSSAI licence.');
    expect(renewals()[0].html).toContain('expires on 15 Jan 2099, in 30 days.');
    expect(renewals()[0].html).toContain(`href="https://genesis.example/venture/documents?v=${VENTURE.ventureId}"`);

    // Both due the same day: one email.
    expect(await api.runDocumentReminders(at('2099-01-08'))).toBe(1);
    expect(renewals()[1].subject).toBe('Renewal due: 2 documents expire soon');
    expect(renewals()[1].html).toContain('<strong>FSSAI licence</strong> for Chai Point expires on 15 Jan 2099, in 7 days.');
    expect(renewals()[1].html).toContain('<strong>Shop and establishment licence</strong> for Chai Point expires on 7 Feb 2099, in 30 days.');

    expect(await api.runDocumentReminders(at('2099-01-31'))).toBe(1);
    expect(await api.runDocumentReminders(at('2099-02-08'))).toBe(0);
    const lines = (await activity()).filter(e => e.action === 'renewal_reminder_sent');
    expect(lines).toHaveLength(4);
    expect(lines[0].text).toBe('Emailed a reminder to renew Shop and establishment licence, which expires on 7 Feb 2099');
  });

  it('takes PDFs and photos up to 5 MB from a signed-in founder, and ends with the account', async () => {
    const { token, upload, list } = await setUp();
    expect((await api.call('POST', '/api/vault', { body: { ...VENTURE, mimeType: 'application/pdf', data: PDF } })).status).toBe(401);
    expect((await api.call('GET', `/api/vault?ventureId=${VENTURE.ventureId}`)).status).toBe(401);
    expect((await upload({ mimeType: 'image/gif' })).status).toBe(400);
    expect((await upload({ data: 'not base64!' })).status).toBe(400);
    expect((await upload({ ventureId: '' })).status).toBe(400);
    const tooBig = await upload({ data: Buffer.alloc(5 * 1024 * 1024 + 1, 1).toString('base64') });
    expect(tooBig.status).toBe(413);
    expect(tooBig.json.error).toBe('Files can be up to 5 MB.');

    await upload();
    expect((await api.call('DELETE', '/api/data/account', { token })).status).toBe(200);
    expect((await list()).json.documents).toEqual([]);
  });

  it('keeps files, and what they say, only encrypted in Supabase', async () => {
    // Registered on a storage-less server, then served from a fake Supabase.
    api = await startApi();
    const { token, user } = await api.register('vault@example.test');
    await api.close();

    const objects = new Map<string, Buffer>();
    const rows: Record<string, any>[] = [];
    const audit: Record<string, any>[] = [];
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
    const { upload, list, open, remove } = await setUp(
      { ...KEYS, SUPABASE_URL: SB, SUPABASE_SERVICE_ROLE_KEY: 'service-role-test' },
      (url, init) => {
        const method = init?.method || 'GET';
        if (url.startsWith(`${SB}/storage/v1/object/vault`)) {
          const key = url.slice(`${SB}/storage/v1/object/vault/`.length);
          if (method === 'POST') {
            objects.set(key, Buffer.from(init.body));
            return json({ Key: `vault/${key}` });
          }
          if (method === 'DELETE') {
            for (const k of JSON.parse(init.body).prefixes) objects.delete(k);
            return json([]);
          }
          const file = objects.get(key);
          // Storage answers a missing file with HTTP 400 and the real status in the body.
          return file ? new Response(file) : json({ statusCode: '404', error: 'not_found', message: 'Object not found' }, 400);
        }
        if (url.startsWith(`${SB}/rest/v1/vault_documents`)) {
          const q = [...new URL(url).searchParams].filter(([, v]) => v.startsWith('eq.'));
          const hit = (r: Record<string, any>) => q.every(([k, v]) => String(r[k]) === v.slice(3));
          if (method === 'POST') {
            rows.push(JSON.parse(init.body));
            return new Response(null, { status: 201 });
          }
          const found = rows.filter(hit);
          if (method === 'DELETE') rows.splice(0, rows.length, ...rows.filter(r => !hit(r)));
          return json(found);
        }
        if (url === `${SB}/rest/v1/audit_logs` && method === 'POST') {
          audit.push(JSON.parse(init.body));
          return new Response(null, { status: 201 });
        }
        // Every other table "not migrated": the server uses memory for it.
        if (url.startsWith(`${SB}/rest/v1/`)) return json({ code: 'PGRST205', message: 'Could not find the table' }, 404);
        return undefined;
      },
      token
    );

    const id = (await upload()).json.document.id;
    const stored = objects.get(`${user.id}/${id}`)!;
    expect(stored).toBeDefined();
    expect(stored.equals(Buffer.from(PDF, 'base64'))).toBe(false);
    expect(stored.toString('latin1')).not.toContain('FSSAI');
    expect(rows[0]).toMatchObject({ user_id: user.id, category: 'registration', expires_on: '2099-01-15', remind_on: '2098-12-16' });
    for (const field of ['title', 'file_name', 'summary']) expect(rows[0][field]).toMatch(/^enc_v2:/);
    expect(audit[0]).toMatchObject({ user_id: user.id, action: 'document_filed', metadata: { sealed: expect.stringMatching(/^enc_v2:/) } });
    expect(JSON.stringify(audit[0])).not.toContain('FSSAI');

    expect((await list()).json.documents[0]).toMatchObject({ title: 'FSSAI licence', fileName: 'scan.pdf' });
    expect((await open(id)).json.data).toBe(PDF);
    expect((await remove(id)).status).toBe(200);
    expect(objects.size).toBe(0);
    expect(rows).toEqual([]);
    expect((await open(id)).status).toBe(404);
  });
});
