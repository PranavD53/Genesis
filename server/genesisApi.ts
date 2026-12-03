/**
 * Genesis server API (mounted into the Vite dev + preview servers by vite.config.ts).
 *
 * Every secret (AI, search, email, Supabase service role, Razorpay, Neo4j) stays on this side.
 * The browser only ever holds a signed session token issued after server-side OTP verification.
 */
import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { VETTED_EXPERTS_DIRECTORY, VENTURE_OS_PLANS, chargeAmountInr } from '../src/data/ventureOsCatalog';
import { createMemoryStores, createSupabaseStores, OrderRecord, Stores, withMissingSchemaFallback } from './stores';

type Env = Record<string, string>;
type Next = (err?: unknown) => void;

interface Session {
  uid: string;
  email: string;
  name: string;
  exp: number;
}

interface Ctx {
  req: IncomingMessage;
  res: ServerResponse;
  url: URL;
  body: any;
  rawBody: Buffer;
  session: Session | null;
}

type Handler = (ctx: Ctx) => Promise<unknown>;

export interface GenesisApiOptions {
  /** Override the persistence layer (tests). Defaults to Supabase when configured, else memory. */
  stores?: Stores;
}

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (v: unknown): v is string => typeof v === 'string' && UUID_REGEX.test(v);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BODY_BYTES = 1_000_000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const TRUSTED_DEVICE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const OTP_TTL_MS = 15 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const PLAN_PERIOD_MS = 31 * 24 * 60 * 60 * 1000;

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeHttpUrl(value: unknown): string {
  try {
    const u = new URL(String(value || ''));
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : '';
  } catch {
    return '';
  }
}

function b64url(buf: Buffer | string): string {
  return Buffer.from(buf).toString('base64url');
}

export function pickSectorSymbol(industry: string): { symbol: string; sectorName: string } {
  const s = (industry || '').toLowerCase();
  if (/fin|bank|pay|insur|crypto|wealth|loan/.test(s)) return { symbol: 'XLF', sectorName: 'Financials ETF' };
  if (/health|med|bio|pharma|clinic|dental/.test(s)) return { symbol: 'XLV', sectorName: 'Healthcare ETF' };
  if (/food|coffee|beverage|retail|d2c|commerce|consumer|restaurant/.test(s)) {
    return { symbol: 'XLP', sectorName: 'Consumer Staples ETF' };
  }
  if (/energy|solar|climate|\bev\b|clean|green/.test(s)) return { symbol: 'XLE', sectorName: 'Clean/Energy ETF' };
  if (/\bai\b|saas|software|tech|cloud|cyber|data|edtech/.test(s)) return { symbol: 'XLK', sectorName: 'Technology ETF' };
  return { symbol: 'SPY', sectorName: 'S&P 500 Market Index' };
}

/** Rupee amount charged for a catalog price string (shared with the checkout dialog). */
export const firstAmount = chargeAmountInr;

export function createGenesisApi(env: Env, options: GenesisApiOptions = {}) {
  const pick = (...keys: string[]) => keys.map(k => (env[k] || '').trim()).find(Boolean) || '';

  // ---------------------------------------------------------------- secrets & keys
  const masterSecret = pick('APP_ENCRYPTION_SECRET', 'SUPABASE_SERVICE_ROLE_KEY', 'BREVO_API_KEY');
  const effectiveMaster = masterSecret || crypto.randomBytes(32).toString('hex');
  if (!masterSecret) {
    console.warn(
      '[genesis-api] APP_ENCRYPTION_SECRET is not set: using a random per-process key. Sessions and encrypted data will not survive a restart.'
    );
  }
  // Legacy v1 key (kept so data written by earlier builds stays readable).
  const legacyAesKey = crypto.createHash('sha256').update(masterSecret || 'genesis-default-vault-key-change-me').digest();
  const legacyBrowserKey = crypto.createHash('sha256').update('genesis-browser-vault-aes-256-gcm-key-v1').digest();
  const sessionKey = pick('APP_SESSION_SECRET') || deriveKey('genesis-session-signing').toString('hex');

  function deriveKey(info: string): Buffer {
    return Buffer.from(crypto.hkdfSync('sha256', effectiveMaster, 'genesis-v2', info, 32));
  }

  function encryptForUser(uid: string, plaintext: string): string {
    if (!plaintext) return '';
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', deriveKey(`user-data:${uid}`), iv);
    const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    return `enc_v2:${iv.toString('base64')}:${cipher.getAuthTag().toString('base64')}:${ct.toString('base64')}`;
  }

  function decryptForUser(uid: string, payload: string | null | undefined): string {
    if (!payload) return '';
    try {
      const parts = payload.split(':');
      if ((parts[0] === 'enc_v2' || parts[0] === 'enc_v1') && parts.length === 4) {
        const key = parts[0] === 'enc_v2' ? deriveKey(`user-data:${uid}`) : legacyAesKey;
        const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(parts[1], 'base64'));
        decipher.setAuthTag(Buffer.from(parts[2], 'base64'));
        return Buffer.concat([decipher.update(Buffer.from(parts[3], 'base64')), decipher.final()]).toString('utf8');
      }
      if (parts[0] === 'wenc_v1' && parts.length === 3) {
        // Legacy browser-side ciphertext: Web Crypto appends the 16-byte tag to the ciphertext.
        const raw = Buffer.from(parts[2], 'base64');
        const decipher = crypto.createDecipheriv('aes-256-gcm', legacyBrowserKey, Buffer.from(parts[1], 'base64'));
        decipher.setAuthTag(raw.subarray(raw.length - 16));
        return Buffer.concat([decipher.update(raw.subarray(0, raw.length - 16)), decipher.final()]).toString('utf8');
      }
      return payload;
    } catch {
      return '';
    }
  }

  // ---------------------------------------------------------------- sessions
  function signSession(s: Omit<Session, 'exp'>): string {
    const payload = b64url(JSON.stringify({ ...s, exp: Date.now() + SESSION_TTL_MS }));
    const sig = b64url(crypto.createHmac('sha256', sessionKey).update(payload).digest());
    return `${payload}.${sig}`;
  }

  function readSession(req: IncomingMessage): Session | null {
    const header = String(req.headers.authorization || '');
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return null;
    const expected = crypto.createHmac('sha256', sessionKey).update(payload).digest();
    const given = Buffer.from(sig, 'base64url');
    if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
    try {
      const s = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Session;
      return s.exp > Date.now() && s.uid && s.email ? s : null;
    } catch {
      return null;
    }
  }

  // ---------------------------------------------------------------- trusted devices
  // "Trust this device for 30 days" lets a known browser skip the email code (the password is still
  // required). Signed with its own key so it can never pass as a session token, and bound to the
  // current password hash so a password change or reset revokes every trusted device.
  const deviceKey = crypto.createHmac('sha256', sessionKey).update('genesis-trusted-device-v1').digest();
  const passwordVersion = (passwordHash: string) =>
    crypto.createHash('sha256').update(passwordHash || '').digest('base64url').slice(0, 22);

  function signDeviceToken(uid: string, email: string, passwordHash: string): string {
    const payload = b64url(JSON.stringify({ uid, email, pwv: passwordVersion(passwordHash), exp: Date.now() + TRUSTED_DEVICE_TTL_MS }));
    return `${payload}.${b64url(crypto.createHmac('sha256', deviceKey).update(payload).digest())}`;
  }

  function deviceTokenValid(token: unknown, uid: string, email: string, passwordHash: string): boolean {
    if (typeof token !== 'string' || token.length > 1024) return false;
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return false;
    const expected = crypto.createHmac('sha256', deviceKey).update(payload).digest();
    const given = Buffer.from(sig, 'base64url');
    if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return false;
    try {
      const d = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      return d.uid === uid && d.email === email && d.pwv === passwordVersion(passwordHash) && d.exp > Date.now();
    } catch {
      return false;
    }
  }

  // ---------------------------------------------------------------- passwords
  function hashPassword(password: string): string {
    const salt = crypto.randomBytes(16);
    const hash = crypto.scryptSync(password, salt, 64);
    return `scrypt:v1:${salt.toString('base64')}:${hash.toString('base64')}`;
  }

  function verifyPassword(password: string, email: string, stored: string): { ok: boolean; upgrade: boolean } {
    if (stored.startsWith('scrypt:v1:')) {
      const [, , saltB64, hashB64] = stored.split(':');
      const expected = Buffer.from(hashB64, 'base64');
      const actual = crypto.scryptSync(password, Buffer.from(saltB64, 'base64'), expected.length);
      return { ok: crypto.timingSafeEqual(actual, expected), upgrade: false };
    }
    // Legacy: unsalted SHA-256 digest computed in the browser by earlier builds.
    const legacy = crypto.createHash('sha256').update(`genesis:${email}:${password}`).digest('hex');
    const a = Buffer.from(legacy);
    const b = Buffer.from(stored);
    const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
    return { ok, upgrade: ok };
  }

  // ---------------------------------------------------------------- Supabase (service role, server only)
  const sbBase = pick('SUPABASE_URL', 'VITE_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL').replace(/\/$/, '');
  const sbKey = pick('SUPABASE_SERVICE_ROLE_KEY');
  const supabaseEnabled = Boolean(sbBase && sbKey);

  async function sb(path: string, init: { method?: string; body?: unknown; prefer?: string } = {}): Promise<any> {
    if (!supabaseEnabled) throw new HttpError(503, 'storage_unavailable');
    const res = await fetch(`${sbBase}/rest/v1/${path}`, {
      method: init.method || 'GET',
      headers: {
        apikey: sbKey,
        Authorization: `Bearer ${sbKey}`,
        'Content-Type': 'application/json',
        ...(init.prefer ? { Prefer: init.prefer } : {})
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(8000)
    });
    const text = await res.text();
    let data: any = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    if (!res.ok) {
      throw new HttpError(502, `Supabase ${res.status}: ${data?.message || String(text).slice(0, 200)}`);
    }
    return data;
  }
  const eq = (v: string) => `eq.${encodeURIComponent(v)}`;

  // Users: Supabase app_users when configured, otherwise an in-memory store (dev only).
  interface UserRow {
    id: string;
    email: string;
    full_name: string;
    password_hash: string;
    created_at: string;
  }
  const memoryUsers = new Map<string, UserRow>();
  if (!supabaseEnabled) {
    console.warn('[genesis-api] Supabase service role not configured: accounts are kept in memory only.');
  }

  async function findUser(email: string): Promise<UserRow | null> {
    if (!supabaseEnabled) return memoryUsers.get(email) || null;
    const rows = await sb(`app_users?email=${eq(email)}&select=id,email,full_name,password_hash,created_at`);
    return Array.isArray(rows) && rows[0] ? rows[0] : null;
  }

  async function createUser(row: UserRow): Promise<void> {
    if (!supabaseEnabled) {
      if (memoryUsers.has(row.email)) throw new HttpError(409, 'This email is already registered. Please sign in.');
      memoryUsers.set(row.email, row);
      return;
    }
    // Plain insert (no merge-duplicates): an existing account can never be overwritten.
    try {
      await sb('app_users', {
        method: 'POST',
        body: { ...row, otp_verified: true, last_otp_verified_at: new Date().toISOString() },
        prefer: 'return=minimal'
      });
    } catch (err: any) {
      if (/409|duplicate/i.test(err?.message || '')) {
        throw new HttpError(409, 'This email is already registered. Please sign in.');
      }
      throw err;
    }
    await ensureProfile(row.id, row.full_name);
  }

  async function updateUser(id: string, patch: Partial<UserRow> & Record<string, unknown>): Promise<void> {
    if (!supabaseEnabled) {
      for (const u of memoryUsers.values()) if (u.id === id) Object.assign(u, patch);
      return;
    }
    await sb(`app_users?id=${eq(id)}`, {
      method: 'PATCH',
      body: { ...patch, updated_at: new Date().toISOString() },
      prefer: 'return=minimal'
    });
  }

  async function ensureProfile(uid: string, fullName?: string): Promise<void> {
    await sb('profiles?on_conflict=id', {
      method: 'POST',
      body: { id: uid, full_name: fullName || null, onboarding_completed: true },
      prefer: 'resolution=ignore-duplicates,return=minimal'
    });
  }

  // ---------------------------------------------------------------- persistent state, rate limiting & OTP
  const stores: Stores =
    options.stores ||
    (supabaseEnabled ? withMissingSchemaFallback(createSupabaseStores(sb), createMemoryStores()) : createMemoryStores());
  const trustProxy = /^(1|true|yes)$/i.test(pick('TRUST_PROXY'));

  async function rateLimit(key: string, max: number, windowMs: number): Promise<void> {
    let allowed = true;
    try {
      allowed = await stores.rateHit(key, max, windowMs);
    } catch (err) {
      // Fail open on storage errors so an outage of the limiter can't lock everyone out.
      console.warn('[genesis-api] rate limiter unavailable', (err as Error)?.message);
    }
    if (!allowed) throw new HttpError(429, 'Too many attempts. Please wait a few minutes and try again.');
  }

  function clientIp(req: IncomingMessage): string {
    if (trustProxy) {
      const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
      if (fwd) return fwd;
    }
    return String(req.socket.remoteAddress || 'unknown');
  }

  interface PendingUser {
    id: string;
    email: string;
    fullName: string;
    createdAt: string;
  }
  const hashCode = (code: string) => crypto.createHash('sha256').update(code).digest('hex');
  const newCode = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');

  async function consumeCode(email: string, code: string) {
    const result = await stores.consumeOtp(email, hashCode(code), OTP_MAX_ATTEMPTS);
    switch (result.status) {
      case 'ok':
        return result;
      case 'expired':
        throw new HttpError(400, 'Your code has expired. Please request a new one.');
      case 'locked':
        throw new HttpError(400, 'Too many incorrect attempts. Please request a new code.');
      case 'invalid':
        throw new HttpError(400, 'Incorrect 6-digit code. Please try again.');
      default:
        throw new HttpError(400, 'No active verification for this email. Request a new code.');
    }
  }

  // ---------------------------------------------------------------- Brevo
  const brevoKey = pick('BREVO_API_KEY', 'VITE_BREVO_API_KEY');
  const brevoSender = pick('BREVO_SENDER_EMAIL');
  const brevoEnabled = brevoKey.startsWith('xkeysib-') && Boolean(brevoSender);

  async function sendBrevo(to: { email: string; name: string }, subject: string, htmlContent: string, senderName: string) {
    if (!brevoKey.startsWith('xkeysib-')) throw new HttpError(503, 'BREVO_API_KEY is missing in .env');
    if (!brevoSender) throw new HttpError(503, 'BREVO_SENDER_EMAIL (a Brevo-verified sender) is missing in .env');
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': brevoKey, accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify({ sender: { name: senderName, email: brevoSender }, to: [to], subject, htmlContent }),
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new HttpError(502, `Brevo error (${res.status}): ${errText.slice(0, 300)}`);
    }
    const data: any = await res.json();
    return data?.messageId as string | undefined;
  }

  function otpEmailHtml(name: string, code: string, magicLink: string): string {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Your Genesis Access Code</title></head>
<body style="margin:0;padding:0;background-color:#050505;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#F5F5F5;">
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#050505;padding:40px 20px;"><tr><td align="center">
<table width="100%" style="max-width:540px;background-color:#0B0B0D;border:1px solid rgba(184,167,255,0.25);border-radius:24px;padding:36px;text-align:center;">
<tr><td align="center"><h1 style="color:#F5F5F5;font-size:22px;font-weight:700;margin:0 0 6px 0;">GENESIS</h1>
<p style="color:#B8A7FF;font-size:11px;text-transform:uppercase;letter-spacing:2px;margin:0 0 24px 0;font-family:monospace;">Venture Intelligence Platform</p></td></tr>
<tr><td align="center" style="padding:0 10px 20px 10px;"><p style="color:#D1D1D6;font-size:14px;line-height:1.6;margin:0;">Hello <strong>${escapeHtml(name)}</strong>,<br>Here is your single-use 6-digit verification code for your Genesis workspace.</p></td></tr>
<tr><td align="center" style="padding:10px 0 24px 0;"><div style="background-color:#121216;border:1px solid rgba(255,255,255,0.15);border-radius:16px;padding:20px 30px;display:inline-block;">
<span style="font-size:11px;text-transform:uppercase;color:#A7A7AD;letter-spacing:2px;display:block;margin-bottom:8px;font-family:monospace;">YOUR 6-DIGIT CODE</span>
<span style="font-size:38px;font-weight:800;letter-spacing:10px;color:#B8A7FF;font-family:monospace;display:block;">${escapeHtml(code)}</span></div>
<p style="color:#74747B;font-size:11px;margin:10px 0 0 0;">Valid for 15 minutes. Do not share this code.</p></td></tr>
${magicLink ? `<tr><td align="center" style="padding:10px 0 20px 0;"><a href="${escapeHtml(magicLink)}" target="_blank" style="display:inline-block;background:#B8A7FF;color:#050505;text-decoration:none;font-weight:700;font-size:14px;padding:14px 32px;border-radius:50px;">Confirm Access &rarr;</a></td></tr>` : ''}
</table></td></tr></table></body></html>`;
  }

  function resetEmailHtml(name: string, code: string): string {
    return otpEmailHtml(name, code, '').replace(
      'Here is your single-use 6-digit verification code for your Genesis workspace.',
      'We received a request to reset your Genesis password. Use this code to choose a new one. If you did not ask for this, you can ignore this email.'
    );
  }

  function alertEmailHtml(ventureName: string, alert: any): string {
    const severity = String(alert?.severity || 'watch').toUpperCase();
    const badge = severity === 'CRITICAL' ? '#EF4444' : severity === 'OPPORTUNITY' ? '#10B981' : '#B8A7FF';
    const source = safeHttpUrl(alert?.sourceUrl);
    return `<!DOCTYPE html><html><body style="margin:0;padding:30px 16px;background-color:#050505;color:#F5F5F5;font-family:Arial,sans-serif;">
<div style="max-width:560px;margin:0 auto;background:#0B0B0D;border:1px solid rgba(184,167,255,0.25);border-radius:20px;padding:28px;">
<div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#B8A7FF;margin-bottom:8px;">GENESIS CONTINUOUS VENTURE MONITORING</div>
<h2 style="margin:0 0 12px 0;font-size:20px;color:#FFFFFF;">${escapeHtml(ventureName)} &mdash; Live Signal Alert</h2>
<div style="display:inline-block;padding:4px 10px;border-radius:99px;font-size:11px;font-weight:bold;background:${badge};color:#050505;margin-bottom:16px;">${escapeHtml(severity)} &bull; ${escapeHtml(alert?.category)}</div>
<h3 style="margin:0 0 10px 0;font-size:16px;color:#F5F5F5;">${escapeHtml(alert?.headline)}</h3>
<p style="font-size:13px;line-height:1.6;color:#D1D1D6;margin:0 0 16px 0;"><strong>Venture Impact:</strong> ${escapeHtml(alert?.relevanceImpact)}</p>
<div style="padding:14px;border-radius:12px;background:#141418;border:1px solid rgba(255,255,255,0.1);font-size:13px;color:#B8A7FF;"><strong>Recommended Founder Action:</strong><br/>${escapeHtml(alert?.suggestedAction)}</div>
${source ? `<p style="margin-top:16px;font-size:12px;"><a href="${escapeHtml(source)}" style="color:#B8A7FF;">Inspect Live Source &rarr;</a></p>` : ''}
</div></body></html>`;
  }

  // ---------------------------------------------------------------- AI providers
  const geminiKey = pick('GEMINI_API_KEY', 'VITE_GEMINI_API_KEY');
  const groqKey = pick('GROQ_API_KEY', 'VITE_GROQ_API_KEY');
  const geminiModel = pick('GEMINI_MODEL') || 'gemini-flash-latest';
  const groqModels = (pick('GROQ_MODELS') || 'openai/gpt-oss-120b,llama-3.3-70b-versatile')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  async function callGemini(prompt: string, jsonMode: boolean): Promise<string> {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: jsonMode ? { temperature: 0.35, responseMimeType: 'application/json' } : { temperature: 0.55 }
        }),
        signal: AbortSignal.timeout(90_000)
      }
    );
    if (!res.ok) throw new Error(`Gemini API Error (${res.status}): ${(await res.text()).slice(0, 300)}`);
    const json: any = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text || '').join('');
    if (!text) throw new Error('Empty response received from Gemini API');
    return text;
  }

  async function callGroq(prompt: string, jsonMode: boolean): Promise<string> {
    let lastError: unknown = null;
    for (const model of groqModels) {
      try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
          body: JSON.stringify({
            model,
            messages: [
              {
                role: 'system',
                content: jsonMode
                  ? 'You are an elite Venture Operating System Architect, CFO, and Startup Legal/Execution Strategist. Always reply in valid, well-formed JSON matching the required schema.'
                  : 'You are an elite, proactive startup cofounder and Venture Operating System Strategist. Be direct, practical, and clear.'
              },
              { role: 'user', content: prompt }
            ],
            ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
            temperature: jsonMode ? 0.35 : 0.55
          }),
          signal: AbortSignal.timeout(90_000)
        });
        if (!res.ok) throw new Error(`Groq API Error (${res.status}) with ${model}: ${(await res.text()).slice(0, 300)}`);
        const json: any = await res.json();
        const text = json?.choices?.[0]?.message?.content;
        if (!text) throw new Error(`Empty response from Groq model ${model}`);
        return text;
      } catch (err) {
        lastError = err;
        console.warn(`[genesis-api] Groq model ${model} failed, trying next`, (err as Error)?.message);
      }
    }
    throw lastError || new Error('All Groq models failed');
  }

  // ---------------------------------------------------------------- search providers
  const tavilyKey = pick('TAVILY_API_KEY', 'VITE_TAVILY_API_KEY');
  const serperKey = pick('SERPER_API_KEY', 'VITE_SERPER_API_KEY');

  async function webSearch(query: string, maxResults: number) {
    if (tavilyKey) {
      try {
        const res = await fetch('https://api.tavily.com/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ api_key: tavilyKey, query, search_depth: 'basic', include_answer: true, max_results: maxResults }),
          signal: AbortSignal.timeout(8000)
        });
        if (!res.ok) throw new Error(`Tavily ${res.status}`);
        const data: any = await res.json();
        return {
          provider: 'tavily',
          query,
          summary: data.answer || '',
          sources: (data.results || []).map((r: any) => ({ title: r.title || 'Market Source', url: r.url || '', snippet: r.content || '' }))
        };
      } catch (err) {
        console.warn('[genesis-api] Tavily failed, trying Serper', (err as Error)?.message);
      }
    }
    if (serperKey) {
      try {
        const res = await fetch('https://google.serper.dev/search', {
          method: 'POST',
          headers: { 'X-API-KEY': serperKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ q: query, num: maxResults }),
          signal: AbortSignal.timeout(8000)
        });
        if (!res.ok) throw new Error(`Serper ${res.status}`);
        const data: any = await res.json();
        return {
          provider: 'serper',
          query,
          summary: data.answerBox?.snippet || data.knowledgeGraph?.description || '',
          sources: (data.organic || []).map((r: any) => ({ title: r.title || 'Market Reference', url: r.link || '', snippet: r.snippet || '' }))
        };
      } catch (err) {
        console.warn('[genesis-api] Serper failed', (err as Error)?.message);
      }
    }
    return null;
  }

  // ---------------------------------------------------------------- Razorpay
  const rzpKeyId = pick('RAZORPAY_KEY_ID', 'VITE_RAZORPAY_KEY_ID', 'NEXT_PUBLIC_RAZORPAY_KEY_ID');
  const rzpSecret = pick('RAZORPAY_KEY_SECRET');
  const rzpWebhookSecret = pick('RAZORPAY_WEBHOOK_SECRET');

  function priceFor(kind: string, itemId: string): { amountInr: number; label: string } {
    if (kind === 'plan') {
      const plan = VENTURE_OS_PLANS.find(p => p.name === itemId);
      const amountInr = plan ? firstAmount(plan.price) : 0;
      if (!plan || amountInr <= 0) throw new HttpError(400, 'This plan cannot be purchased online.');
      return { amountInr, label: `Genesis OS — ${plan.name} Plan` };
    }
    if (kind === 'expert') {
      const expert = VETTED_EXPERTS_DIRECTORY.find(e => e.id === itemId);
      const amountInr = expert ? firstAmount(expert.rate) : 0;
      if (!expert || amountInr <= 0) throw new HttpError(400, 'Unknown expert.');
      return { amountInr, label: `Expert Session: ${expert.name}` };
    }
    throw new HttpError(400, 'Unknown purchase type.');
  }

  // ---------------------------------------------------------------- Neo4j
  const neoUri = pick('NEO4J_URI');
  const neoUser = pick('NEO4J_USERNAME', 'NEO4J_USER');
  const neoPassword = pick('NEO4J_PASSWORD');
  const neoDb = pick('NEO4J_DATABASE') || 'neo4j';

  // ---------------------------------------------------------------- venture (de)serialisation
  const SENSITIVE_DETAIL_KEYS = ['initialBudget', 'legalStructure', 'founderSkills', 'goal90Day'] as const;

  function ventureRow(uid: string, v: any, organizationId: string | null) {
    const details = { ...(v?.startupDetails || {}) };
    const sensitive: Record<string, unknown> = { financialProfile: v?.financialProfile || {} };
    for (const k of SENSITIVE_DETAIL_KEYS) {
      sensitive[k] = details[k] || '';
      delete details[k];
    }
    // The snapshot must not carry the fields that are stored encrypted.
    const snapshot = { ...v, startupDetails: details, financialProfile: undefined, id: undefined, organizationId: undefined };
    return {
      user_id: uid,
      organization_id: organizationId,
      name: String(details.name || 'Untitled Venture').slice(0, 255),
      idea: details.idea || null,
      description: details.description || null,
      industry: details.industry ? String(details.industry).slice(0, 255) : null,
      stage: details.stage ? String(details.stage).slice(0, 100) : 'Concept',
      location: details.location ? String(details.location).slice(0, 255) : null,
      current_stage: v?.currentStage || 'dna',
      problem: v?.problem || {},
      solution: v?.solution || {},
      target_customers: v?.targetCustomers || {},
      business_dna: v?.businessDNA || {},
      derived_insights: v?.derivedInsights || {},
      market_analysis: v?.marketAnalysis || {},
      competitor_analysis: v?.competitorAnalysis || {},
      business_model: v?.businessModel || {},
      financial_profile: {},
      risk_opportunity: v?.riskOpportunity || {},
      venture_snapshot: snapshot,
      signals: Array.isArray(v?.signals) ? v.signals : [],
      verdict: v?.derivedInsights?.verdict ? String(v.derivedInsights.verdict).slice(0, 50) : 'PROMISING',
      encrypted_sensitive_notes: encryptForUser(uid, JSON.stringify(sensitive)) || null,
      is_demo_mode: Boolean(v?.isDemoMode),
      updated_at: new Date().toISOString()
    };
  }

  function ventureFromRow(uid: string, row: any) {
    let sensitive: Record<string, any> = {};
    try {
      const plain = decryptForUser(uid, row.encrypted_sensitive_notes);
      sensitive = plain ? JSON.parse(plain) : {};
    } catch {
      sensitive = {};
    }
    const snap = row.venture_snapshot || {};
    return {
      ...snap,
      id: row.id,
      organizationId: row.organization_id,
      currentStage: row.current_stage || 'dna',
      startupDetails: {
        ...(snap.startupDetails || {}),
        name: row.name || 'Untitled Venture',
        idea: row.idea || '',
        description: row.description || '',
        industry: row.industry || 'General',
        stage: row.stage || 'Concept',
        location: row.location || 'Global',
        initialBudget: sensitive.initialBudget || undefined,
        legalStructure: sensitive.legalStructure || undefined,
        founderSkills: sensitive.founderSkills || undefined,
        goal90Day: sensitive.goal90Day || undefined
      },
      problem: row.problem || snap.problem,
      solution: row.solution || snap.solution,
      targetCustomers: row.target_customers || snap.targetCustomers,
      businessDNA: row.business_dna || snap.businessDNA,
      derivedInsights: row.derived_insights || {},
      marketAnalysis: row.market_analysis || {},
      competitorAnalysis: row.competitor_analysis || {},
      businessModel: row.business_model || {},
      financialProfile:
        sensitive.financialProfile && Object.keys(sensitive.financialProfile).length > 0
          ? sensitive.financialProfile
          : row.financial_profile || {},
      riskOpportunity: row.risk_opportunity || { topRisks: [] },
      signals: Array.isArray(row.signals) ? row.signals : [],
      refinementHistory: snap.refinementHistory || [],
      isDemoMode: Boolean(row.is_demo_mode)
    };
  }

  function slugifyOrg(name: string): string {
    const base = (name || 'venture').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 36);
    return `${base || 'venture'}-${crypto.randomBytes(4).toString('hex')}`;
  }

  // ---------------------------------------------------------------- routes
  const routes: Record<string, Handler> = {};
  const authed: Record<string, true> = {};
  const route = (key: string, handler: Handler, requiresAuth = true) => {
    routes[key] = handler;
    if (requiresAuth) authed[key] = true;
  };

  route(
    'GET /api/status',
    async () => ({
      ai: { gemini: Boolean(geminiKey), groq: Boolean(groqKey) },
      search: { tavily: Boolean(tavilyKey), serper: Boolean(serperKey), serpApi: Boolean(pick('SERPAPI_KEY')) },
      email: brevoEnabled,
      storage: supabaseEnabled,
      graph: Boolean(neoUri && neoUser && neoPassword),
      payments: Boolean(rzpKeyId && rzpSecret),
      paymentWebhook: Boolean(rzpWebhookSecret)
    }),
    false
  );

  // ---- Auth: password check + OTP are both enforced here, never in the browser.
  route(
    'POST /api/auth/request-otp',
    async ({ req, body }) => {
      const mode = body.mode === 'register' ? 'register' : 'signin';
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const ip = clientIp(req);
      if (!EMAIL_REGEX.test(email)) throw new HttpError(400, 'Please enter a valid email address.');
      if (password.length < 8 && mode === 'register') throw new HttpError(400, 'Password must be at least 8 characters.');
      if (!password) throw new HttpError(400, 'Please enter your password.');
      await rateLimit(`otp:${email}`, 5, 15 * 60 * 1000);
      await rateLimit(`otp-ip:${ip}`, 20, 15 * 60 * 1000);

      const existing = await findUser(email);
      let pending: { mode: 'register' | 'signin'; user: PendingUser; passwordHash?: string; upgradeHash?: string };

      if (mode === 'register') {
        if (existing) throw new HttpError(409, 'This email is already registered. Please sign in instead.');
        const fullName = String(body.fullName || '').trim().slice(0, 80) || email.split('@')[0];
        pending = {
          mode,
          user: { id: crypto.randomUUID(), email, fullName, createdAt: new Date().toISOString() },
          passwordHash: hashPassword(password)
        };
      } else {
        const check = existing ? verifyPassword(password, email, existing.password_hash || '') : { ok: false, upgrade: false };
        if (!existing || !check.ok) throw new HttpError(401, 'Incorrect email or password.');
        // Password is right and this browser was trusted after an earlier email code: sign straight in.
        if (!check.upgrade && deviceTokenValid(body.deviceToken, existing.id, email, existing.password_hash || '')) {
          const user = {
            id: existing.id,
            email,
            fullName: existing.full_name || email.split('@')[0],
            createdAt: existing.created_at
          };
          await updateUser(existing.id, { last_otp_verified_at: new Date().toISOString() }).catch(() => {});
          return {
            ok: true,
            trusted: true,
            token: signSession({ uid: user.id, email, name: user.fullName }),
            user,
            isNewAccount: false
          };
        }
        pending = {
          mode,
          user: {
            id: existing.id,
            email,
            fullName: existing.full_name || email.split('@')[0],
            createdAt: existing.created_at
          },
          upgradeHash: check.upgrade ? hashPassword(password) : undefined
        };
      }

      const code = newCode();
      const origin = safeHttpUrl(pick('APP_PUBLIC_URL') || req.headers.origin || '');
      const magicLink = origin
        ? `${origin.replace(/\/$/, '')}/?token=${code}&email=${encodeURIComponent(email)}`
        : '';
      await sendBrevo(
        { email, name: pending.user.fullName },
        `Your Genesis verification code: ${code}`,
        otpEmailHtml(pending.user.fullName, code, magicLink),
        'Genesis AI Platform'
      );
      await stores.putOtp(email, {
        mode: pending.mode,
        codeHash: hashCode(code),
        expiresAt: Date.now() + OTP_TTL_MS,
        payload: { user: pending.user, passwordHash: pending.passwordHash, upgradeHash: pending.upgradeHash }
      });
      return { ok: true };
    },
    false
  );

  route(
    'POST /api/auth/verify-otp',
    async ({ body }) => {
      const email = String(body.email || '').trim().toLowerCase();
      const code = String(body.code || '').trim();
      if (!/^\d{6}$/.test(code)) throw new HttpError(400, 'Please enter the 6-digit code from your email.');
      const result = await consumeCode(email, code);
      if (result.mode === 'reset') throw new HttpError(400, 'This code is for a password reset. Use the reset form.');
      const pending = {
        mode: result.mode,
        user: result.payload.user as PendingUser,
        passwordHash: result.payload.passwordHash as string | undefined,
        upgradeHash: result.payload.upgradeHash as string | undefined
      };

      const u = pending.user;
      if (pending.mode === 'register') {
        await createUser({
          id: u.id,
          email: u.email,
          full_name: u.fullName,
          password_hash: pending.passwordHash || '',
          created_at: u.createdAt
        });
      } else {
        await updateUser(u.id, {
          last_otp_verified_at: new Date().toISOString(),
          ...(pending.upgradeHash ? { password_hash: pending.upgradeHash } : {})
        }).catch(err => console.warn('[genesis-api] user update notice', err?.message));
        if (supabaseEnabled) await ensureProfile(u.id, u.fullName).catch(() => {});
      }

      let deviceToken: string | undefined;
      if (body.trustDevice === true) {
        const hash =
          pending.mode === 'register'
            ? pending.passwordHash || ''
            : pending.upgradeHash || (await findUser(email))?.password_hash || '';
        if (hash) deviceToken = signDeviceToken(u.id, u.email, hash);
      }

      return {
        token: signSession({ uid: u.id, email: u.email, name: u.fullName }),
        user: u,
        isNewAccount: pending.mode === 'register',
        ...(deviceToken ? { deviceToken } : {})
      };
    },
    false
  );

  // ---- Password reset: always answers the same way, so it can't be used to discover accounts.
  route(
    'POST /api/auth/request-reset',
    async ({ req, body }) => {
      const email = String(body.email || '').trim().toLowerCase();
      if (!EMAIL_REGEX.test(email)) throw new HttpError(400, 'Please enter a valid email address.');
      await rateLimit(`reset:${email}`, 3, 15 * 60 * 1000);
      await rateLimit(`reset-ip:${clientIp(req)}`, 10, 15 * 60 * 1000);

      const existing = await findUser(email);
      if (existing) {
        const code = newCode();
        const name = existing.full_name || email.split('@')[0];
        await stores.putOtp(email, {
          mode: 'reset',
          codeHash: hashCode(code),
          expiresAt: Date.now() + OTP_TTL_MS,
          payload: { userId: existing.id }
        });
        await sendBrevo({ email, name }, `Your Genesis password reset code: ${code}`, resetEmailHtml(name, code), 'Genesis AI Platform');
      }
      return { ok: true };
    },
    false
  );

  route(
    'POST /api/auth/reset-password',
    async ({ body }) => {
      const email = String(body.email || '').trim().toLowerCase();
      const code = String(body.code || '').trim();
      const newPassword = String(body.newPassword || '');
      if (!/^\d{6}$/.test(code)) throw new HttpError(400, 'Please enter the 6-digit code from your email.');
      if (newPassword.length < 8) throw new HttpError(400, 'Password must be at least 8 characters.');

      const result = await consumeCode(email, code);
      if (result.mode !== 'reset') throw new HttpError(400, 'No active password reset for this email. Request a new code.');
      const existing = await findUser(email);
      if (!existing || existing.id !== result.payload.userId) throw new HttpError(400, 'Account not found.');

      await updateUser(existing.id, { password_hash: hashPassword(newPassword) });
      const user = {
        id: existing.id,
        email,
        fullName: existing.full_name || email.split('@')[0],
        createdAt: existing.created_at
      };
      return { token: signSession({ uid: user.id, email, name: user.fullName }), user, isNewAccount: false };
    },
    false
  );

  route('GET /api/auth/session', async ({ session }) => ({
    user: { id: session!.uid, email: session!.email, fullName: session!.name }
  }));

  // ---- Email: alerts go only to the signed-in user's own address, from a fixed template.
  route('POST /api/email/alert', async ({ session, body }) => {
    await rateLimit(`alert:${session!.uid}`, 20, 60 * 60 * 1000);
    const ventureName = String(body.ventureName || 'Your Venture').slice(0, 120);
    const alert = body.alert || {};
    const severity = String(alert.severity || 'watch').toUpperCase();
    const messageId = await sendBrevo(
      { email: session!.email, name: session!.name || 'Founder' },
      `[${severity}] ${ventureName}: ${String(alert.headline || 'Live alert').slice(0, 140)}`,
      alertEmailHtml(ventureName, alert),
      'Genesis Monitoring'
    );
    return { success: true, messageId };
  });

  // ---- AI proxy (Gemini primary, Groq failover)
  route('POST /api/ai/generate', async ({ session, body }) => {
    await rateLimit(`ai:${session!.uid}`, 60, 60 * 60 * 1000);
    const prompt = String(body.prompt || '');
    const jsonMode = body.jsonMode !== false;
    if (!prompt) throw new HttpError(400, 'Empty prompt');
    if (prompt.length > 200_000) throw new HttpError(413, 'Prompt too large');
    if (geminiKey) {
      try {
        return { text: await callGemini(prompt, jsonMode), provider: 'gemini' };
      } catch (err) {
        console.warn('[genesis-api] Gemini failed, falling back to Groq', (err as Error)?.message);
      }
    }
    if (groqKey) {
      try {
        return { text: await callGroq(prompt, jsonMode), provider: 'groq' };
      } catch (err) {
        console.error('[genesis-api] Groq failed', (err as Error)?.message);
      }
    }
    throw new HttpError(503, 'NO_AI_PROVIDER_AVAILABLE');
  });

  route('POST /api/search', async ({ session, body }) => {
    await rateLimit(`search:${session!.uid}`, 120, 60 * 60 * 1000);
    const query = String(body.query || '').slice(0, 400);
    const maxResults = Math.min(Math.max(Number(body.maxResults) || 5, 1), 10);
    if (!query) throw new HttpError(400, 'Empty query');
    return { result: await webSearch(query, maxResults) };
  });

  // ---- Live macro/news/sector intel
  route('GET /api/data/live-intel', async ({ url }) => {
    const industry = url.searchParams.get('industry') || 'Startup Business';
    const location = url.searchParams.get('location') || '';
    const customQuery = url.searchParams.get('q') || `${industry} ${location}`.trim();
    const { symbol, sectorName } = pickSectorSymbol(industry);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const newsKey = pick('NEWS_API_KEY');
    const fredKey = pick('FRED_API_KEY');
    const avKey = pick('ALPHA_VANTAGE_API_KEY');
    const serpKey = pick('SERPAPI_KEY');
    const get = (u: string) => fetch(u, { signal: AbortSignal.timeout(4500) }).then(r => r.json());

    const [newsRes, fredRateRes, fredCpiRes, avRes, serpRes] = await Promise.allSettled([
      newsKey
        ? get(
            `https://newsapi.org/v2/everything?q=${encodeURIComponent(
              `${industry} ${location ? `AND ${location}` : ''} (risk OR regulation OR competition OR cost OR market)`.trim()
            )}&from=${sevenDaysAgo}&sortBy=publishedAt&pageSize=6&language=en&apiKey=${encodeURIComponent(newsKey)}`
          )
        : Promise.resolve(null),
      fredKey
        ? get(
            `https://api.stlouisfed.org/fred/series/observations?series_id=FEDFUNDS&api_key=${encodeURIComponent(fredKey)}&file_type=json&sort_order=desc&limit=1`
          )
        : Promise.resolve(null),
      fredKey
        ? get(
            `https://api.stlouisfed.org/fred/series/observations?series_id=CPIAUCSL&api_key=${encodeURIComponent(fredKey)}&file_type=json&sort_order=desc&limit=2`
          )
        : Promise.resolve(null),
      avKey
        ? get(`https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${encodeURIComponent(avKey)}`)
        : Promise.resolve(null),
      serpKey
        ? get(`https://serpapi.com/search.json?q=${encodeURIComponent(customQuery)}&num=5&api_key=${encodeURIComponent(serpKey)}`)
        : Promise.resolve(null)
    ]);

    const val = (r: PromiseSettledResult<any>) => (r.status === 'fulfilled' ? r.value : null);
    const newsArticles = Array.isArray(val(newsRes)?.articles)
      ? val(newsRes).articles.slice(0, 6).map((a: any) => ({
          title: a.title || 'Industry News',
          url: safeHttpUrl(a.url),
          snippet: a.description || a.title || '',
          source: a.source?.name || 'NewsAPI',
          publishedAt: a.publishedAt ? String(a.publishedAt).split('T')[0] : ''
        }))
      : [];
    const fedObs = val(fredRateRes)?.observations?.[0];
    const cpiObs = val(fredCpiRes)?.observations?.[0];
    const macro =
      fedObs && fedObs.value !== '.'
        ? {
            fedFundsRate: `${fedObs.value}%`,
            cpiIndex: cpiObs?.value || undefined,
            observationDate: fedObs.date || '',
            source: 'Federal Reserve (FRED)'
          }
        : null;
    const avQuote = val(avRes)?.['Global Quote'];
    const sectorBenchmark =
      avQuote && avQuote['05. price']
        ? {
            symbol,
            sectorName,
            price: `$${Number(avQuote['05. price']).toFixed(2)}`,
            changePercent: avQuote['10. change percent'] || '0.00%',
            source: 'Alpha Vantage'
          }
        : null;
    const serpOrganic = Array.isArray(val(serpRes)?.organic_results)
      ? val(serpRes).organic_results.slice(0, 5).map((r: any) => ({ title: r.title || 'Web Source', url: safeHttpUrl(r.link), snippet: r.snippet || '' }))
      : [];

    return {
      ok: true,
      fetchedAt: new Date().toISOString(),
      providers: { news: newsArticles.length > 0, fred: Boolean(macro), alphaVantage: Boolean(sectorBenchmark), serpApi: serpOrganic.length > 0 },
      newsArticles,
      macro,
      sectorBenchmark,
      serpOrganic
    };
  });

  // ---- Neo4j knowledge graph
  route('POST /api/graph/sync', async ({ session, body }) => {
    if (!neoUri || !neoUser || !neoPassword) return { synced: false, reason: 'Neo4j not configured' };
    const host = neoUri.replace(/^(neo4j|bolt)(\+s|\+ssc)?:\/\//, 'https://').replace(/\/$/, '');
    const auth = Buffer.from(`${neoUser}:${neoPassword}`).toString('base64');
    const strList = (v: unknown) =>
      Array.isArray(v) ? v.filter(x => typeof x === 'string' && x.trim()).map(x => String(x).slice(0, 200)).slice(0, 25) : [];
    // FOREACH (not UNWIND) so an empty list cannot short-circuit the rest of the statement.
    const statement = `
      MERGE (v:Venture { key: $ventureKey })
      SET v.name = $ventureName, v.ownerId = $ownerId, v.industry = $industry, v.location = $location, v.updatedAt = datetime()
      MERGE (i:Industry { name: $industry })
      MERGE (v)-[:IN_INDUSTRY]->(i)
      FOREACH (locName IN $locations | MERGE (l:Location { name: locName }) MERGE (v)-[:TARGETS_LOCATION]->(l))
      FOREACH (peerName IN $peers | MERGE (p:Competitor { name: peerName }) MERGE (v)-[:COMPETES_WITH]->(p))
      RETURN v.key AS syncedVenture`;
    const ventureName = String(body.ventureName || 'Untitled Venture').slice(0, 200);
    try {
      const res = await fetch(`${host}/db/${encodeURIComponent(neoDb)}/query/v2`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: `Basic ${auth}` },
        body: JSON.stringify({
          statement,
          parameters: {
            ventureKey: `${session!.uid}:${isUuid(body.ventureId) ? body.ventureId : ventureName}`,
            ventureName,
            ownerId: session!.uid,
            industry: String(body.industry || 'General').slice(0, 200),
            location: String(body.location || 'Global').slice(0, 200),
            locations: strList(body.locations),
            peers: strList(body.peers)
          }
        }),
        signal: AbortSignal.timeout(6000)
      });
      if (!res.ok) return { synced: false, reason: `HTTP ${res.status}: ${(await res.text()).slice(0, 160)}` };
      return { synced: true };
    } catch (err: any) {
      return { synced: false, reason: err?.cause?.code || err?.message || 'Neo4j AuraDB unreachable/paused' };
    }
  });

  // ---- Razorpay: server decides the price; an order becomes "paid" only after signature verification,
  // either from the browser callback (/verify) or Razorpay's server-to-server webhook - whichever comes first.
  function timingSafeEqualStr(a: string, b: string): boolean {
    const x = Buffer.from(a);
    const y = Buffer.from(b);
    return x.length === y.length && crypto.timingSafeEqual(x, y);
  }

  async function finalizeOrder(orderId: string, paymentId: string): Promise<OrderRecord | null> {
    const order = await stores.markOrderPaid(orderId, paymentId);
    if (!order) return null; // already finalized by the other path, or unknown
    if (supabaseEnabled) {
      await sb('payments', {
        method: 'POST',
        body: {
          user_id: order.userId,
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          plan_or_item: `${order.kind}:${order.itemId}`,
          amount_inr: order.amountInr,
          status: 'paid'
        },
        prefer: 'return=minimal'
      }).catch(err => console.warn('[genesis-api] payment record notice', err?.message));
      if (order.kind === 'expert') {
        const expert = VETTED_EXPERTS_DIRECTORY.find(e => e.id === order.itemId);
        await sb('bookings', {
          method: 'POST',
          body: {
            user_id: order.userId,
            venture_id: order.ventureId,
            expert_id: order.itemId,
            expert_name: expert?.name || order.itemId,
            specialty: expert?.category || '',
            topic: order.topic,
            payment_id: paymentId
          },
          prefer: 'return=minimal'
        }).catch(err => console.warn('[genesis-api] booking record notice', err?.message));
      }
    }
    return order;
  }

  route('POST /api/razorpay/create-order', async ({ session, body }) => {
    if (!rzpKeyId || !rzpSecret) throw new HttpError(503, 'Razorpay credentials not configured');
    await rateLimit(`order:${session!.uid}`, 20, 60 * 60 * 1000);
    const kind = String(body.kind || '');
    const itemId = String(body.itemId || '');
    const { amountInr, label } = priceFor(kind, itemId);
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(`${rzpKeyId}:${rzpSecret}`).toString('base64')}`
      },
      body: JSON.stringify({
        amount: Math.round(amountInr * 100),
        currency: 'INR',
        receipt: `genesis_${Date.now()}`.slice(0, 40),
        notes: { kind, itemId, userId: session!.uid }
      }),
      signal: AbortSignal.timeout(8000)
    });
    const data: any = await res.json();
    if (!res.ok) throw new HttpError(res.status, data?.error?.description || 'Failed to create Razorpay order');
    await stores.putOrder({
      orderId: data.id,
      userId: session!.uid,
      kind: kind as 'plan' | 'expert',
      itemId,
      label,
      amountInr,
      ventureId: isUuid(body.ventureId) ? body.ventureId : null,
      topic: String(body.topic || '').slice(0, 500) || null,
      status: 'created',
      paymentId: null,
      paidAt: null
    });
    return { orderId: data.id, amount: data.amount, currency: data.currency, keyId: rzpKeyId, label };
  });

  route('POST /api/razorpay/verify', async ({ session, body }) => {
    const orderId = String(body.orderId || '');
    const paymentId = String(body.paymentId || '');
    const signature = String(body.signature || '');
    const order = await stores.getOrder(orderId);
    if (!order || order.userId !== session!.uid) throw new HttpError(400, 'Unknown order');
    const expected = crypto.createHmac('sha256', rzpSecret).update(`${orderId}|${paymentId}`).digest('hex');
    if (!timingSafeEqualStr(expected, signature)) throw new HttpError(400, 'Payment signature verification failed');
    if (order.status === 'paid' && order.paymentId !== paymentId) throw new HttpError(400, 'Order already paid');
    await finalizeOrder(orderId, paymentId);
    return { verified: true, paymentId, kind: order.kind, itemId: order.itemId };
  });

  // Razorpay -> server webhook (Dashboard > Settings > Webhooks; events: payment.captured, order.paid).
  route(
    'POST /api/razorpay/webhook',
    async ({ req, rawBody, body }) => {
      if (!rzpWebhookSecret) throw new HttpError(503, 'RAZORPAY_WEBHOOK_SECRET not configured');
      const signature = String(req.headers['x-razorpay-signature'] || '');
      const expected = crypto.createHmac('sha256', rzpWebhookSecret).update(rawBody).digest('hex');
      if (!signature || !timingSafeEqualStr(expected, signature)) throw new HttpError(400, 'Invalid webhook signature');

      const event = String(body.event || '');
      if (event !== 'payment.captured' && event !== 'order.paid') return { ok: true, ignored: event };
      const payment = body.payload?.payment?.entity || {};
      const orderId = String(payment.order_id || body.payload?.order?.entity?.id || '');
      const paymentId = String(payment.id || '');
      if (!orderId || !paymentId) return { ok: true, ignored: 'missing ids' };

      const order = await stores.getOrder(orderId);
      if (!order) return { ok: true, ignored: 'unknown order' };
      if (payment.amount !== undefined && Number(payment.amount) !== Math.round(order.amountInr * 100)) {
        console.error(`[genesis-api] webhook amount mismatch for ${orderId}`);
        return { ok: true, ignored: 'amount mismatch' };
      }
      const finalized = await finalizeOrder(orderId, paymentId);
      return { ok: true, finalized: Boolean(finalized) };
    },
    false
  );

  // The active plan comes from paid orders, never from the browser.
  route('GET /api/billing/plan', async ({ session }) => {
    const latest = await stores.latestPaidPlan(session!.uid, PLAN_PERIOD_MS).catch(() => null);
    if (!latest) return { plan: 'Free / Explorer', paidUntil: null };
    return { plan: latest.itemId, paidUntil: new Date(latest.paidAt + PLAN_PERIOD_MS).toISOString() };
  });

  // ---- Per-user data (service role, always scoped to the session's uid)
  route('GET /api/data/profile', async ({ session }) => {
    const uid = session!.uid;
    const rows = await sb(`profiles?id=${eq(uid)}&select=*`);
    const row = Array.isArray(rows) ? rows[0] : null;
    return {
      profile: {
        id: uid,
        fullName: row?.full_name || session!.name || '',
        phone: decryptForUser(uid, row?.encrypted_phone),
        country: decryptForUser(uid, row?.encrypted_country),
        timezone: row?.timezone || 'UTC',
        primaryRole: row?.primary_role || 'founder',
        personalNotes: decryptForUser(uid, row?.encrypted_personal_meta),
        onboardingCompleted: row ? Boolean(row.onboarding_completed) : true
      }
    };
  });

  route('PUT /api/data/profile', async ({ session, body }) => {
    const uid = session!.uid;
    // Only columns that were actually sent are written, so a partial update never wipes other fields.
    const row: Record<string, unknown> = { id: uid, updated_at: new Date().toISOString() };
    if (typeof body.fullName === 'string') row.full_name = body.fullName.slice(0, 120);
    if (typeof body.timezone === 'string') row.timezone = body.timezone.slice(0, 64);
    if (typeof body.phone === 'string') row.encrypted_phone = encryptForUser(uid, body.phone.slice(0, 40)) || null;
    if (typeof body.country === 'string') row.encrypted_country = encryptForUser(uid, body.country.slice(0, 80)) || null;
    if (typeof body.personalNotes === 'string') {
      row.encrypted_personal_meta = encryptForUser(uid, body.personalNotes.slice(0, 2000)) || null;
    }
    await sb('profiles?on_conflict=id', { method: 'POST', body: row, prefer: 'resolution=merge-duplicates,return=minimal' });
    return { saved: true };
  });

  route('GET /api/data/ventures', async ({ session }) => {
    const uid = session!.uid;
    const rows = await sb(`ventures?user_id=${eq(uid)}&select=*&order=updated_at.desc`);
    return { ventures: (Array.isArray(rows) ? rows : []).map(r => ventureFromRow(uid, r)) };
  });

  route('POST /api/data/ventures', async ({ session, body }) => {
    const uid = session!.uid;
    const v = body.venture;
    if (!v || typeof v !== 'object') throw new HttpError(400, 'Missing venture');

    if (isUuid(v.id)) {
      const updated = await sb(`ventures?id=${eq(v.id)}&user_id=${eq(uid)}&select=id`, {
        method: 'PATCH',
        body: ventureRow(uid, v, isUuid(v.organizationId) ? v.organizationId : null),
        prefer: 'return=representation'
      });
      if (Array.isArray(updated) && updated[0]?.id) return { id: updated[0].id, organizationId: v.organizationId || null };
    }

    await ensureProfile(uid, session!.name);
    let organizationId: string | null = isUuid(v.organizationId) ? v.organizationId : null;
    if (!organizationId) {
      try {
        const org = await sb('organizations?select=id', {
          method: 'POST',
          body: {
            name: String(v?.startupDetails?.name || 'Untitled Venture').slice(0, 200),
            slug: slugifyOrg(v?.startupDetails?.name),
            organization_type: 'startup',
            owner_id: uid
          },
          prefer: 'return=representation'
        });
        organizationId = org?.[0]?.id || null;
        if (organizationId) {
          await sb('organization_members?on_conflict=organization_id,user_id', {
            method: 'POST',
            body: { organization_id: organizationId, user_id: uid, role: 'owner' },
            prefer: 'resolution=ignore-duplicates,return=minimal'
          });
        }
      } catch (err) {
        console.warn('[genesis-api] organization notice', (err as Error)?.message);
      }
    }
    const inserted = await sb('ventures?select=id', {
      method: 'POST',
      body: ventureRow(uid, v, organizationId),
      prefer: 'return=representation'
    });
    return { id: inserted?.[0]?.id || null, organizationId };
  });

  route('POST /api/data/refinements', async ({ session, body }) => {
    if (!isUuid(body.ventureId)) return { saved: false };
    const r = body.refinement || {};
    await sb('venture_refinements', {
      method: 'POST',
      body: {
        venture_id: body.ventureId,
        user_id: session!.uid,
        changed_field: String(r.changedField || 'unknown').slice(0, 255),
        previous_value: String(r.previousValue || ''),
        new_value: String(r.newValue || ''),
        re_analysis_summary: String(r.reAnalysisSummary || '')
      },
      prefer: 'return=minimal'
    });
    return { saved: true };
  });

  route('GET /api/data/messages', async ({ session, url }) => {
    const uid = session!.uid;
    const ventureId = url.searchParams.get('ventureId') || '';
    if (!isUuid(ventureId)) return { messages: [] };
    const rows = await sb(
      `cofounder_messages?venture_id=${eq(ventureId)}&user_id=${eq(uid)}&select=role,content,encrypted_content,created_at&order=created_at.asc&limit=200`
    );
    return {
      messages: (Array.isArray(rows) ? rows : []).map(r => ({
        role: r.role === 'user' ? 'user' : 'assistant',
        content: decryptForUser(uid, r.encrypted_content) || (r.content !== '[ENCRYPTED]' ? r.content : ''),
        created_at: r.created_at
      }))
    };
  });

  route('POST /api/data/messages', async ({ session, body }) => {
    if (!isUuid(body.ventureId)) return { saved: false };
    const role = body.role === 'user' ? 'user' : 'assistant';
    await sb('cofounder_messages', {
      method: 'POST',
      body: {
        venture_id: body.ventureId,
        user_id: session!.uid,
        role,
        content: '[ENCRYPTED]',
        encrypted_content: encryptForUser(session!.uid, String(body.content || '').slice(0, 50_000))
      },
      prefer: 'return=minimal'
    });
    return { saved: true };
  });

  route('GET /api/data/notifications', async ({ session }) => {
    const rows = await sb(`notifications?user_id=${eq(session!.uid)}&select=*&order=created_at.desc&limit=30`);
    return {
      notifications: (Array.isArray(rows) ? rows : []).map(row => ({
        id: row.id,
        ventureId: row.venture_id,
        businessName: row.business_name || undefined,
        severity: row.severity || 'watch',
        category: row.category || 'Daily Risk',
        headline: row.headline,
        relevanceImpact: row.relevance_impact || '',
        suggestedAction: row.suggested_action || '',
        sourceUrl: row.source_url || undefined,
        isRead: Boolean(row.is_read),
        createdAt: row.created_at
      }))
    };
  });

  route('POST /api/data/notifications', async ({ session, body }) => {
    const uid = session!.uid;
    const s = body.signal || {};
    const headline = String(s.headline || '').slice(0, 500);
    if (!headline) return { saved: false };
    const dup = await sb(`notifications?user_id=${eq(uid)}&headline=${eq(headline)}&select=id&limit=1`);
    if (Array.isArray(dup) && dup.length > 0) return { saved: false, duplicate: true };
    await sb('notifications', {
      method: 'POST',
      body: {
        user_id: uid,
        venture_id: isUuid(body.ventureId) ? body.ventureId : null,
        business_name: body.businessName ? String(body.businessName).slice(0, 200) : null,
        severity: ['critical', 'opportunity', 'watch'].includes(s.severity) ? s.severity : 'watch',
        category: String(s.category || 'Daily Risk Monitor').slice(0, 120),
        headline,
        relevance_impact: String(s.relevanceImpact || ''),
        suggested_action: String(s.suggestedAction || ''),
        source_url: safeHttpUrl(s.sourceUrl) || null,
        is_read: Boolean(s.acknowledged)
      },
      prefer: 'return=minimal'
    });
    return { saved: true };
  });

  route('POST /api/data/notifications/read', async ({ session, body }) => {
    const uid = session!.uid;
    const filter = isUuid(body.id)
      ? `&id=${eq(body.id)}`
      : typeof body.headline === 'string' && body.headline
      ? `&headline=${eq(body.headline)}`
      : body.all === true
      ? ''
      : null;
    if (filter === null) return { updated: false };
    await sb(`notifications?user_id=${eq(uid)}${filter}`, { method: 'PATCH', body: { is_read: true }, prefer: 'return=minimal' });
    return { updated: true };
  });

  route('POST /api/data/audit', async ({ session, body }) => {
    await sb('audit_logs', {
      method: 'POST',
      body: {
        user_id: session!.uid,
        action: String(body.action || 'event').slice(0, 120),
        metadata: body.metadata && typeof body.metadata === 'object' ? body.metadata : {}
      },
      prefer: 'return=minimal'
    });
    return { saved: true };
  });

  // ---- Share links: a read-only copy of one venture brief. Only a hash of the token is stored,
  // links expire, and creating a new link (or turning sharing off) revokes the old ones.
  const SHARE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
  const hashToken = (t: string) => crypto.createHash('sha256').update(t).digest('hex');

  async function ownedVentureRow(uid: string, ventureId: unknown): Promise<any> {
    if (!isUuid(ventureId)) throw new HttpError(400, 'Save this venture to the cloud before sharing it.');
    const rows = await sb(`ventures?id=${eq(ventureId as string)}&user_id=${eq(uid)}&select=*`);
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row) throw new HttpError(404, 'Venture not found.');
    return row;
  }

  route('POST /api/data/ventures/share', async ({ session, body }) => {
    const uid = session!.uid;
    const row = await ownedVentureRow(uid, body.ventureId);
    await stores.revokeShares(row.id, uid);
    const token = crypto.randomBytes(24).toString('base64url');
    const expiresAt = Date.now() + SHARE_TTL_MS;
    await stores.putShare({ tokenHash: hashToken(token), ventureId: row.id, userId: uid, expiresAt });
    return { token, expiresAt: new Date(expiresAt).toISOString() };
  });

  route('POST /api/data/ventures/unshare', async ({ session, body }) => {
    const uid = session!.uid;
    const row = await ownedVentureRow(uid, body.ventureId);
    await stores.revokeShares(row.id, uid);
    return { revoked: true };
  });

  route(
    'GET /api/share',
    async ({ req, url }) => {
      await rateLimit(`share-ip:${clientIp(req)}`, 60, 15 * 60 * 1000);
      const token = String(url.searchParams.get('token') || '');
      if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) throw new HttpError(404, 'This link is invalid or has expired.');
      const share = await stores.getShare(hashToken(token));
      if (!share || share.revoked || share.expiresAt < Date.now()) {
        throw new HttpError(404, 'This link is invalid or has expired.');
      }
      const rows = await sb(`ventures?id=${eq(share.ventureId)}&user_id=${eq(share.userId)}&select=*`);
      const row = Array.isArray(rows) ? rows[0] : null;
      if (!row) throw new HttpError(404, 'This link is invalid or has expired.');
      const v: any = ventureFromRow(share.userId, row);
      // A brief, not the workspace: leave out operating numbers, chats, alerts, edit history and founder-only notes.
      for (const k of ['operatingMetrics', 'signals', 'refinementHistory', 'organizationId', 'id']) delete v[k];
      if (v.startupDetails) {
        delete v.startupDetails.founderSkills;
        delete v.startupDetails.goal90Day;
      }
      return { venture: v, expiresAt: new Date(share.expiresAt).toISOString() };
    },
    false
  );

  // ---- First-party usage metrics: web vitals and funnel steps. No names, emails or venture content.
  const EVENT_NAMES = new Set([
    'LCP',
    'CLS',
    'INP',
    'FCP',
    'TTFB',
    'stage_view',
    'venture_built',
    'venture_build_failed',
    'signup_completed',
    'signin_completed',
    'checkout_opened',
    'payment_completed',
    'export_markdown',
    'export_pdf',
    'share_created'
  ]);
  route(
    'POST /api/metrics',
    async ({ req, body, session }) => {
      await rateLimit(`metrics-ip:${clientIp(req)}`, 300, 15 * 60 * 1000);
      const anonId = typeof body.anonId === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(body.anonId) ? body.anonId : null;
      const events = (Array.isArray(body.events) ? body.events : [])
        .slice(0, 25)
        .filter((e: any) => e && EVENT_NAMES.has(e.name))
        .map((e: any) => {
          const props: Record<string, string | number | boolean> = {};
          if (e.props && typeof e.props === 'object') {
            for (const [k, val] of Object.entries(e.props).slice(0, 8)) {
              if (!/^[a-zA-Z_]{1,32}$/.test(k)) continue;
              if (typeof val === 'number' && Number.isFinite(val)) props[k] = val;
              else if (typeof val === 'boolean') props[k] = val;
              else if (typeof val === 'string') props[k] = val.slice(0, 64);
            }
          }
          return {
            name: e.name as string,
            stage: typeof e.stage === 'string' ? e.stage.slice(0, 32) : null,
            value: typeof e.value === 'number' && Number.isFinite(e.value) ? e.value : null,
            props,
            anonId,
            userId: session?.uid || null
          };
        });
      if (events.length > 0) {
        await stores.recordEvents(events).catch(err => console.warn('[genesis-api] metrics notice', err?.message));
      }
      return { recorded: events.length };
    },
    false
  );

  route('DELETE /api/data/account', async ({ session }) => {
    const uid = session!.uid;
    if (!supabaseEnabled) {
      for (const [email, u] of memoryUsers) if (u.id === uid) memoryUsers.delete(email);
      return { deleted: true };
    }
    // profiles, ventures, messages, notifications, refinements, orgs, bookings and payments all cascade.
    await sb(`app_users?id=${eq(uid)}`, { method: 'DELETE', prefer: 'return=minimal' });
    return { deleted: true };
  });

  // ---------------------------------------------------------------- dispatcher
  function send(res: ServerResponse, status: number, body: unknown) {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(body));
  }

  function readRawBody(req: IncomingMessage): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      let size = 0;
      req.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) {
          reject(new HttpError(413, 'Request body too large'));
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', () => resolve(Buffer.concat(chunks)));
      req.on('error', reject);
    });
  }

  function parseJson(raw: Buffer): any {
    if (raw.length === 0) return {};
    try {
      return JSON.parse(raw.toString('utf8'));
    } catch {
      throw new HttpError(400, 'Invalid JSON body');
    }
  }

  return async function genesisApiMiddleware(req: IncomingMessage, res: ServerResponse, next: Next) {
    const url = new URL(req.url || '/', 'http://localhost');
    if (!url.pathname.startsWith('/api/')) return next();

    const key = `${req.method} ${url.pathname.replace(/\/$/, '')}`;
    const handler = routes[key];
    if (!handler) {
      const pathExists = Object.keys(routes).some(k => k.endsWith(` ${url.pathname}`));
      return send(res, pathExists ? 405 : 404, { error: pathExists ? 'Method not allowed' : 'Not found' });
    }

    try {
      const session = readSession(req);
      if (authed[key] && !session) return send(res, 401, { error: 'Not signed in' });
      const rawBody = req.method === 'GET' || req.method === 'HEAD' ? Buffer.alloc(0) : await readRawBody(req);
      const body = parseJson(rawBody);
      const result = await handler({ req, res, url, body, rawBody, session });
      send(res, 200, result ?? {});
    } catch (err: any) {
      const status = err instanceof HttpError ? err.status : 500;
      if (status >= 500) console.error(`[genesis-api] ${key} failed:`, err?.message || err);
      send(res, status, { error: err?.message || 'Internal error' });
    }
  };
}
