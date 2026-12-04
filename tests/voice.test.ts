import { afterEach, describe, expect, it } from 'vitest';
import { startApi, type TestApi } from './helpers';

const SARVAM_ENV = { SARVAM_API_KEY: 'sarvam-test-key' };
const recording = Buffer.alloc(4000, 1).toString('base64');
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

/** Stands in for Sarvam AI and keeps what Genesis sent it. */
function fakeSarvam() {
  const sent: Array<{ path: string; key: string | null; form?: FormData; body?: any }> = [];
  const handler = (url: string, init?: any) => {
    if (!url.startsWith('https://api.sarvam.ai/')) return undefined;
    const path = url.slice('https://api.sarvam.ai'.length);
    const key = new Headers(init?.headers).get('api-subscription-key');
    if (init?.body instanceof FormData) sent.push({ path, key, form: init.body });
    else sent.push({ path, key, body: JSON.parse(init.body) });
    if (path === '/speech-to-text') return json({ transcript: ' take me to my plan ', language_code: 'hi-IN' });
    if (path === '/translate') return json({ translated_text: 'आपकी 90 दिन की योजना खोल रही हूँ।' });
    if (path === '/text-to-speech') return json({ audios: ['bXAz'] });
    return undefined;
  };
  return { sent, handler };
}

let api: TestApi;
afterEach(async () => {
  await api?.close();
});

async function signedIn(env: Record<string, string> = SARVAM_ENV, sarvam = fakeSarvam()) {
  api = await startApi(env, sarvam.handler);
  const { token } = await api.register('voice@example.test');
  return { token, sarvam };
}

describe('Nova voice', () => {
  it('is off without a Sarvam key', async () => {
    const { token } = await signedIn({});
    expect((await api.call('GET', '/api/status')).json.voice).toBe(false);
    const r = await api.call('POST', '/api/voice/transcribe', { token, body: { audio: recording, mimeType: 'audio/webm' } });
    expect(r.status).toBe(503);
  });

  it('turns speech in any language into English text, and names the language', async () => {
    const { token, sarvam } = await signedIn();
    expect((await api.call('GET', '/api/status')).json.voice).toBe(true);

    const r = await api.call('POST', '/api/voice/transcribe', {
      token,
      body: { audio: recording, mimeType: 'audio/webm;codecs=opus' }
    });
    expect(r.status).toBe(200);
    expect(r.json).toEqual({ text: 'take me to my plan', language: 'hi-IN' });

    const [call] = sarvam.sent;
    expect(call.path).toBe('/speech-to-text');
    expect(call.key).toBe('sarvam-test-key');
    expect(call.form?.get('mode')).toBe('translate');
    expect(call.form?.get('model')).toBe('saaras:v4');
    expect((call.form?.get('file') as File).name).toBe('speech.webm');
  });

  it('refuses unknown formats, empty recordings and signed-out callers', async () => {
    const { token, sarvam } = await signedIn();
    const transcribe = (body: unknown, auth = token) => api.call('POST', '/api/voice/transcribe', { token: auth, body });
    expect((await transcribe({ audio: recording, mimeType: 'text/html' })).status).toBe(400);
    expect((await transcribe({ audio: 'AAAA', mimeType: 'audio/webm' })).status).toBe(400);
    expect((await transcribe({ audio: recording, mimeType: 'audio/webm' }, '')).status).toBe(401);
    expect(sarvam.sent).toHaveLength(0);
  });

  it("answers aloud in the founder's language", async () => {
    const { token, sarvam } = await signedIn();
    const r = await api.call('POST', '/api/voice/reply', {
      token,
      body: { text: 'Opening your 90-day brief.', language: 'hi-IN' }
    });
    expect(r.status).toBe(200);
    expect(r.json).toEqual({ text: 'आपकी 90 दिन की योजना खोल रही हूँ।', audio: 'bXAz', mimeType: 'audio/mpeg' });
    expect(sarvam.sent.map(s => s.path)).toEqual(['/translate', '/text-to-speech']);
    expect(sarvam.sent[1].body).toMatchObject({ language_code: 'hi-IN', model: 'bulbul:v3' });
  });

  it('speaks English for a language it cannot speak', async () => {
    const { token, sarvam } = await signedIn();
    const r = await api.call('POST', '/api/voice/reply', { token, body: { text: 'Hello', language: 'fr-FR' } });
    expect(r.json.text).toBe('Hello');
    expect(sarvam.sent.map(s => s.path)).toEqual(['/text-to-speech']);
    expect(sarvam.sent[0].body.language_code).toBe('en-IN');
  });
});
