/**
 * Server-side state that must survive restarts and be shared across instances:
 * pending email codes, Razorpay orders, rate-limit counters, check-in email reminders, the
 * founders' own Razorpay payments waiting for their money desk, the ventures Genesis checks
 * every day with what those checks found, each venture's document vault and each founder's activity log.
 * Supabase-backed when the service role is configured (see migrations/004, 006, 007, 008 and 009), in-memory otherwise.
 */

export type OtpMode = 'register' | 'signin' | 'reset';

export interface OtpRecord {
  mode: OtpMode;
  codeHash: string; // hex sha256 of the 6-digit code
  expiresAt: number; // epoch ms
  payload: Record<string, unknown>;
}

export type OtpResult =
  | { status: 'ok'; mode: OtpMode; payload: Record<string, any> }
  | { status: 'missing' | 'expired' | 'invalid' | 'locked' };

export interface OrderRecord {
  orderId: string;
  userId: string;
  kind: 'plan' | 'expert';
  itemId: string;
  label: string;
  amountInr: number;
  ventureId: string | null;
  topic: string | null;
  status: 'created' | 'paid';
  paymentId: string | null;
  paidAt: number | null;
}

export interface ShareRecord {
  tokenHash: string; // hex sha256 of the share token
  ventureId: string;
  userId: string;
  expiresAt: number;
  revoked: boolean;
}

export interface ClientEvent {
  name: string;
  stage: string | null;
  value: number | null;
  props: Record<string, string | number | boolean>;
  anonId: string | null;
  userId: string | null;
}

/** When to email a founder their daily check-in reminder, for one venture. */
export interface ReminderRecord {
  userId: string;
  ventureId: string;
  ventureName: string;
  email: string;
  founderName: string;
  /** 'HH:MM' in `timeZone`. */
  time: string;
  /** Days of the week, 0 = Sunday … 6 = Saturday. */
  days: number[];
  /** Last day of reminders, 'YYYY-MM-DD'; null runs until turned off. */
  endDate: string | null;
  timeZone: string;
  /** Last local day already reminded or checked in, 'YYYY-MM-DD'. */
  lastDay: string | null;
}

/** A Razorpay payment (a sale) or refund (money out) from a founder's own account, waiting for their money desk. */
export interface MoneyEventRecord {
  userId: string;
  hookId: string;
  /** Razorpay's payment or refund id. */
  eventId: string;
  kind: 'sale' | 'expense';
  /** Rupees. */
  amount: number;
  /** Rupees Razorpay kept from the sale (fee and tax). */
  fee: number;
  /** When it happened (epoch ms). */
  at: number;
  note: string;
  /** When this server got it (epoch ms): the desk picks up from here. */
  receivedAt: number;
}

/** Long enough for a founder who hasn't opened Genesis in a while; the desk keeps its own copy. */
export const MONEY_EVENT_TTL_MS = 90 * 24 * 60 * 60 * 1000;

/** A venture Genesis checks once a day for funding openings, government schemes and news. */
export interface WatchRecord {
  userId: string;
  ventureId: string;
  ventureName: string;
  industry: string;
  location: string;
  /** What the venture does, so a check can tell what matters to it. */
  focus: string;
  /** When the last check started (epoch ms); null before the first. */
  checkedAt: number | null;
  /** Hashes of the links already looked at, oldest first, so each check reports only new ones. */
  seen: string[];
}

/** Something a check found for a venture, waiting for the founder's browser to add it to the venture's alerts. */
export interface FindingRecord {
  /** 'mon-' and the hash of `url`: one link is one finding. */
  id: string;
  kind: 'funding' | 'scheme' | 'news';
  severity: 'critical' | 'opportunity' | 'watch';
  headline: string;
  /** How it affects the venture. */
  impact: string;
  /** The next step to take. */
  action: string;
  url: string;
  /** When the check found it (epoch ms): the browser picks up from here. */
  foundAt: number;
}

/** The venture keeps its own copy of each finding; the server's waits this long for the founder to come back. */
export const FINDING_TTL_MS = 30 * 24 * 60 * 60 * 1000;
/** Links remembered per venture: about 20 days of checks. */
export const MAX_SEEN = 300;

export const DOCUMENT_CATEGORIES = ['registration', 'tax', 'bank', 'bills', 'contracts', 'people', 'insurance', 'other'] as const;

/** A document in a venture's vault. Its file is kept apart, encrypted with the founder's own key. */
export interface DocumentRecord {
  id: string;
  userId: string;
  ventureId: string;
  ventureName: string;
  /** The name the file came with. */
  fileName: string;
  mimeType: string;
  /** Bytes before encryption. */
  size: number;
  category: (typeof DOCUMENT_CATEGORIES)[number];
  /** What it is, e.g. "FSSAI licence". */
  title: string;
  summary: string;
  /** 'YYYY-MM-DD' or null. */
  issuedOn: string | null;
  expiresOn: string | null;
  /** The next day to email a renewal reminder; null when none is left. */
  remindOn: string | null;
  uploadedAt: number;
}

export type DocumentPatch = Partial<Pick<DocumentRecord, 'title' | 'category' | 'expiresOn' | 'remindOn'>>;

/** One line of a founder's activity log: something they, Nova or Genesis did. */
export interface ActivityRecord {
  /** Grows with each line, so it orders the log and pages through it. */
  id: number;
  userId: string;
  /** e.g. 'nova_action', 'document_filed', 'signin_otp_verified'. */
  action: string;
  metadata: Record<string, unknown>;
  at: number;
}

/** Keeps vault files: Supabase Storage, or memory. */
export interface FileStore {
  put(key: string, bytes: Buffer): Promise<void>;
  /** The file, or null when there is none. */
  get(key: string): Promise<Buffer | null>;
  remove(keys: string[]): Promise<void>;
}

export interface Stores {
  /** Records one hit; resolves false once `max` hits have happened in the current window. */
  rateHit(key: string, max: number, windowMs: number): Promise<boolean>;
  putOtp(email: string, rec: OtpRecord): Promise<void>;
  consumeOtp(email: string, codeHash: string, maxAttempts: number): Promise<OtpResult>;
  putOrder(order: OrderRecord): Promise<void>;
  getOrder(orderId: string): Promise<OrderRecord | null>;
  /** Marks an order paid. Returns the order only if THIS call made the transition (idempotency). */
  markOrderPaid(orderId: string, paymentId: string): Promise<OrderRecord | null>;
  /** Most recent plan purchase paid within `withinMs`, or null. */
  latestPaidPlan(userId: string, withinMs: number): Promise<{ itemId: string; paidAt: number } | null>;
  putShare(share: Omit<ShareRecord, 'revoked'>): Promise<void>;
  getShare(tokenHash: string): Promise<ShareRecord | null>;
  /** Revokes every share link for a venture. */
  revokeShares(ventureId: string, userId: string): Promise<void>;
  recordEvents(events: ClientEvent[]): Promise<void>;
  /** Saves a venture's reminder, replacing an older one for the same venture (matched by id or name). */
  putReminder(rec: ReminderRecord): Promise<void>;
  removeReminder(userId: string, ventureId: string): Promise<void>;
  removeUserReminders(userId: string): Promise<void>;
  listReminders(): Promise<ReminderRecord[]>;
  /** Marks `day` as reminded. Resolves true only for the call that made the change, so one instance sends. */
  claimReminder(userId: string, ventureId: string, day: string): Promise<boolean>;
  /** Keeps one copy of each event: Razorpay may send it again. */
  putMoneyEvent(event: MoneyEventRecord): Promise<void>;
  /** A founder's events for one hook, received at or after `since`, oldest first, at most 500. */
  listMoneyEvents(userId: string, hookId: string, since: number): Promise<MoneyEventRecord[]>;
  removeUserMoneyEvents(userId: string): Promise<void>;
  /**
   * Starts or updates a venture's daily check, keeping when it last ran and what it has seen. The check kept
   * under the venture's name, from before the venture was saved to the cloud, ends.
   */
  putWatch(rec: Omit<WatchRecord, 'checkedAt' | 'seen'>): Promise<WatchRecord>;
  getWatch(userId: string, ventureId: string): Promise<WatchRecord | null>;
  /** Ends a venture's daily check and drops its findings. */
  removeWatch(userId: string, ventureId: string): Promise<void>;
  removeUserWatches(userId: string): Promise<void>;
  /** Up to `max` watches last checked before `before` (or never), marked checked at `now`. Each goes to one caller only. */
  claimDueWatches(before: number, now: number, max: number): Promise<WatchRecord[]>;
  /** Keeps a check's findings (one copy of each) and the links it looked at, and drops findings past FINDING_TTL_MS. */
  saveFindings(userId: string, ventureId: string, findings: FindingRecord[], seen: string[]): Promise<void>;
  /** A venture's findings found at or after `since`, oldest first, at most 100. */
  listFindings(userId: string, ventureId: string, since: number): Promise<FindingRecord[]>;
  /** Keeps a document and its file, as given (already encrypted). */
  putDocument(doc: DocumentRecord, file: Buffer): Promise<void>;
  /** A venture's documents, newest first. */
  listDocuments(userId: string, ventureId: string): Promise<DocumentRecord[]>;
  /** A founder's document with its file as stored, or null. */
  getDocumentFile(userId: string, id: string): Promise<{ doc: DocumentRecord; file: Buffer } | null>;
  updateDocument(userId: string, id: string, patch: DocumentPatch): Promise<DocumentRecord | null>;
  /** Removes a document and its file. Returns what was removed, or null. */
  removeDocument(userId: string, id: string): Promise<DocumentRecord | null>;
  removeUserDocuments(userId: string): Promise<void>;
  /**
   * Up to `max` documents whose renewal reminder is due by `day`, each moved on to `next(doc)` by this call only,
   * so one instance sends each reminder.
   */
  claimDocumentReminders(day: string, max: number, next: (doc: DocumentRecord) => string | null): Promise<DocumentRecord[]>;
  recordActivity(rec: Omit<ActivityRecord, 'id' | 'at'>): Promise<void>;
  /** A founder's activity, newest first: at most `limit` lines older than line `beforeId` (null for the newest). */
  listActivity(userId: string, beforeId: number | null, limit: number): Promise<ActivityRecord[]>;
  removeUserActivity(userId: string): Promise<void>;
}

// ------------------------------------------------------------------ in-memory

export function createMemoryStores(): Stores {
  const buckets = new Map<string, number>();
  const otps = new Map<string, OtpRecord & { attempts: number }>();
  const orders = new Map<string, OrderRecord>();
  const shares = new Map<string, ShareRecord>();
  const events: ClientEvent[] = [];
  const reminders = new Map<string, ReminderRecord>();
  const ventureKey = (userId: string, ventureId: string) => `${userId}|${ventureId}`;
  const moneyEvents = new Map<string, MoneyEventRecord>();
  const watches = new Map<string, WatchRecord>();
  const findings = new Map<string, FindingRecord[]>();
  const copyWatch = (w: WatchRecord): WatchRecord => ({ ...w, seen: [...w.seen] });
  // shortcut: vault files live in this process's memory without Supabase, so they are lost on restart; dev only.
  const documents = new Map<string, { doc: DocumentRecord; file: Buffer }>();
  const activity: ActivityRecord[] = [];
  let activitySeq = 0;

  return {
    async rateHit(key, max, windowMs) {
      const windowStart = Math.floor(Date.now() / windowMs) * windowMs;
      const bucketKey = `${key}@${windowStart}`;
      const hits = (buckets.get(bucketKey) || 0) + 1;
      buckets.set(bucketKey, hits);
      if (buckets.size > 10_000) {
        for (const k of buckets.keys()) if (Number(k.split('@').pop()) < Date.now() - 2 * 86_400_000) buckets.delete(k);
      }
      return hits <= max;
    },
    async putOtp(email, rec) {
      otps.set(email, { ...rec, attempts: 0 });
    },
    async consumeOtp(email, codeHash, maxAttempts) {
      const r = otps.get(email);
      if (!r) return { status: 'missing' };
      if (Date.now() > r.expiresAt) {
        otps.delete(email);
        return { status: 'expired' };
      }
      if (r.codeHash === codeHash) {
        otps.delete(email);
        return { status: 'ok', mode: r.mode, payload: r.payload };
      }
      if (r.attempts + 1 >= maxAttempts) {
        otps.delete(email);
        return { status: 'locked' };
      }
      r.attempts += 1;
      return { status: 'invalid' };
    },
    async putOrder(order) {
      orders.set(order.orderId, { ...order });
    },
    async getOrder(orderId) {
      const o = orders.get(orderId);
      return o ? { ...o } : null;
    },
    async markOrderPaid(orderId, paymentId) {
      const o = orders.get(orderId);
      if (!o || o.status === 'paid') return null;
      o.status = 'paid';
      o.paymentId = paymentId;
      o.paidAt = Date.now();
      return { ...o };
    },
    async latestPaidPlan(userId, withinMs) {
      let best: OrderRecord | null = null;
      for (const o of orders.values()) {
        if (o.userId !== userId || o.kind !== 'plan' || o.status !== 'paid' || !o.paidAt) continue;
        if (o.paidAt < Date.now() - withinMs) continue;
        if (!best || o.paidAt > (best.paidAt || 0)) best = o;
      }
      return best ? { itemId: best.itemId, paidAt: best.paidAt! } : null;
    },
    async putShare(share) {
      shares.set(share.tokenHash, { ...share, revoked: false });
    },
    async getShare(tokenHash) {
      const sh = shares.get(tokenHash);
      return sh ? { ...sh } : null;
    },
    async revokeShares(ventureId, userId) {
      for (const sh of shares.values()) if (sh.ventureId === ventureId && sh.userId === userId) sh.revoked = true;
    },
    async recordEvents(batch) {
      events.push(...batch);
      if (events.length > 5000) events.splice(0, events.length - 5000);
    },
    async putReminder(rec) {
      for (const [k, r] of reminders) {
        if (r.userId === rec.userId && (r.ventureId === rec.ventureId || r.ventureName === rec.ventureName)) reminders.delete(k);
      }
      reminders.set(ventureKey(rec.userId, rec.ventureId), { ...rec, days: [...rec.days] });
    },
    async removeReminder(userId, ventureId) {
      reminders.delete(ventureKey(userId, ventureId));
    },
    async removeUserReminders(userId) {
      for (const [k, r] of reminders) if (r.userId === userId) reminders.delete(k);
    },
    async listReminders() {
      return [...reminders.values()].map(r => ({ ...r, days: [...r.days] }));
    },
    async claimReminder(userId, ventureId, day) {
      const r = reminders.get(ventureKey(userId, ventureId));
      if (!r || (r.lastDay !== null && r.lastDay >= day)) return false;
      r.lastDay = day;
      return true;
    },
    async putMoneyEvent(e) {
      const key = `${e.hookId}|${e.eventId}`;
      if (!moneyEvents.has(key)) moneyEvents.set(key, { ...e });
      if (moneyEvents.size > 20_000) {
        for (const [k, old] of moneyEvents) if (old.receivedAt < Date.now() - MONEY_EVENT_TTL_MS) moneyEvents.delete(k);
      }
    },
    async listMoneyEvents(userId, hookId, since) {
      return [...moneyEvents.values()]
        .filter(e => e.userId === userId && e.hookId === hookId && e.receivedAt >= since)
        .sort((a, b) => a.receivedAt - b.receivedAt)
        .slice(0, 500)
        .map(e => ({ ...e }));
    },
    async removeUserMoneyEvents(userId) {
      for (const [k, e] of moneyEvents) if (e.userId === userId) moneyEvents.delete(k);
    },
    async putWatch(rec) {
      if (rec.ventureId !== rec.ventureName) {
        watches.delete(ventureKey(rec.userId, rec.ventureName));
        findings.delete(ventureKey(rec.userId, rec.ventureName));
      }
      const key = ventureKey(rec.userId, rec.ventureId);
      const old = watches.get(key);
      const w: WatchRecord = { ...rec, checkedAt: old?.checkedAt ?? null, seen: old?.seen ?? [] };
      watches.set(key, w);
      return copyWatch(w);
    },
    async getWatch(userId, ventureId) {
      const w = watches.get(ventureKey(userId, ventureId));
      return w ? copyWatch(w) : null;
    },
    async removeWatch(userId, ventureId) {
      watches.delete(ventureKey(userId, ventureId));
      findings.delete(ventureKey(userId, ventureId));
    },
    async removeUserWatches(userId) {
      for (const [k, w] of watches) {
        if (w.userId !== userId) continue;
        watches.delete(k);
        findings.delete(k);
      }
    },
    async claimDueWatches(before, now, max) {
      return [...watches.values()]
        .filter(w => w.checkedAt === null || w.checkedAt < before)
        .sort((a, b) => (a.checkedAt ?? 0) - (b.checkedAt ?? 0))
        .slice(0, max)
        .map(w => {
          w.checkedAt = now;
          return copyWatch(w);
        });
    },
    async saveFindings(userId, ventureId, list, seen) {
      const key = ventureKey(userId, ventureId);
      const w = watches.get(key);
      if (!w) return; // turned off while it was being checked
      w.seen = [...seen];
      const kept = (findings.get(key) ?? []).filter(f => f.foundAt >= Date.now() - FINDING_TTL_MS);
      for (const f of list) if (!kept.some(k => k.id === f.id)) kept.push({ ...f });
      findings.set(key, kept);
    },
    async listFindings(userId, ventureId, since) {
      return (findings.get(ventureKey(userId, ventureId)) ?? [])
        .filter(f => f.foundAt >= since)
        .sort((a, b) => a.foundAt - b.foundAt)
        .slice(0, 100)
        .map(f => ({ ...f }));
    },
    async putDocument(doc, file) {
      documents.set(doc.id, { doc: { ...doc }, file: Buffer.from(file) });
    },
    async listDocuments(userId, ventureId) {
      return [...documents.values()]
        .map(d => d.doc)
        .filter(d => d.userId === userId && d.ventureId === ventureId)
        .sort((a, b) => b.uploadedAt - a.uploadedAt)
        .map(d => ({ ...d }));
    },
    async getDocumentFile(userId, id) {
      const d = documents.get(id);
      return d && d.doc.userId === userId ? { doc: { ...d.doc }, file: Buffer.from(d.file) } : null;
    },
    async updateDocument(userId, id, patch) {
      const d = documents.get(id);
      if (!d || d.doc.userId !== userId) return null;
      Object.assign(d.doc, patch);
      return { ...d.doc };
    },
    async removeDocument(userId, id) {
      const d = documents.get(id);
      if (!d || d.doc.userId !== userId) return null;
      documents.delete(id);
      return d.doc;
    },
    async removeUserDocuments(userId) {
      for (const [id, d] of documents) if (d.doc.userId === userId) documents.delete(id);
    },
    async claimDocumentReminders(day, max, next) {
      return [...documents.values()]
        .map(d => d.doc)
        .filter(d => d.remindOn !== null && d.remindOn <= day)
        .slice(0, max)
        .map(d => {
          const claimed = { ...d };
          d.remindOn = next(claimed);
          return claimed;
        });
    },
    async recordActivity(rec) {
      activity.push({ ...rec, metadata: { ...rec.metadata }, id: ++activitySeq, at: Date.now() });
      if (activity.length > 20_000) activity.splice(0, activity.length - 20_000);
    },
    async listActivity(userId, beforeId, limit) {
      const out: ActivityRecord[] = [];
      for (let i = activity.length - 1; i >= 0 && out.length < limit; i--) {
        const a = activity[i];
        if (a.userId === userId && (beforeId === null || a.id < beforeId)) out.push({ ...a, metadata: { ...a.metadata } });
      }
      return out;
    },
    async removeUserActivity(userId) {
      for (let i = activity.length - 1; i >= 0; i--) if (activity[i].userId === userId) activity.splice(i, 1);
    }
  };
}

// ------------------------------------------------------------------ Supabase

type Sb = (path: string, init?: { method?: string; body?: unknown; prefer?: string }) => Promise<any>;

function orderFromRow(r: any): OrderRecord {
  return {
    orderId: r.order_id,
    userId: r.user_id,
    kind: r.kind,
    itemId: r.item_id,
    label: r.label,
    amountInr: Number(r.amount_inr),
    ventureId: r.venture_id || null,
    topic: r.topic || null,
    status: r.status,
    paymentId: r.payment_id || null,
    paidAt: r.paid_at ? Date.parse(r.paid_at) : null
  };
}

function moneyEventFromRow(r: any): MoneyEventRecord {
  return {
    userId: r.user_id,
    hookId: r.hook_id,
    eventId: r.event_id,
    kind: r.kind,
    amount: Number(r.amount),
    fee: Number(r.fee),
    at: Date.parse(r.happened_at),
    note: r.note || '',
    receivedAt: Date.parse(r.received_at)
  };
}

function watchFromRow(r: any): WatchRecord {
  return {
    userId: r.user_id,
    ventureId: r.venture_id,
    ventureName: r.venture_name,
    industry: r.industry || '',
    location: r.location || '',
    focus: r.focus || '',
    checkedAt: r.checked_at ? Date.parse(r.checked_at) : null,
    seen: Array.isArray(r.seen) ? r.seen : []
  };
}

function findingFromRow(r: any): FindingRecord {
  return {
    id: r.finding_id,
    kind: r.kind,
    severity: r.severity,
    headline: r.headline,
    impact: r.impact || '',
    action: r.action || '',
    url: r.url,
    foundAt: Date.parse(r.found_at)
  };
}

function documentFromRow(r: any): DocumentRecord {
  return {
    id: r.id,
    userId: r.user_id,
    ventureId: r.venture_id,
    ventureName: r.venture_name || '',
    fileName: r.file_name,
    mimeType: r.mime_type,
    size: Number(r.size),
    category: r.category,
    title: r.title,
    summary: r.summary || '',
    issuedOn: r.issued_on || null,
    expiresOn: r.expires_on || null,
    remindOn: r.remind_on || null,
    uploadedAt: Date.parse(r.uploaded_at)
  };
}

function reminderFromRow(r: any): ReminderRecord {
  return {
    userId: r.user_id,
    ventureId: r.venture_id,
    ventureName: r.venture_name,
    email: r.email,
    founderName: r.founder_name || '',
    time: r.remind_at,
    days: (r.days || []).map(Number),
    endDate: r.end_date || null,
    timeZone: r.time_zone,
    lastDay: r.last_day || null
  };
}

export function createSupabaseStores(sb: Sb, files: FileStore): Stores {
  const eq = (v: string) => `eq.${encodeURIComponent(v)}`;
  // A value inside a PostgREST or=(…) filter, quoted so commas, dots and brackets in names are safe.
  const quoted = (v: string) => `"${v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

  return {
    async rateHit(key, max, windowMs) {
      const ok = await sb('rpc/genesis_rate_hit', {
        method: 'POST',
        body: { p_key: key, p_window_seconds: Math.max(1, Math.round(windowMs / 1000)), p_max: max }
      });
      return ok === true;
    },
    async putOtp(email, rec) {
      await sb('auth_otps?on_conflict=email', {
        method: 'POST',
        body: {
          email,
          mode: rec.mode,
          code_hash: rec.codeHash,
          payload: rec.payload,
          attempts: 0,
          expires_at: new Date(rec.expiresAt).toISOString(),
          created_at: new Date().toISOString()
        },
        prefer: 'resolution=merge-duplicates,return=minimal'
      });
    },
    async consumeOtp(email, codeHash, maxAttempts) {
      const res = await sb('rpc/genesis_consume_otp', {
        method: 'POST',
        body: { p_email: email, p_code_hash: codeHash, p_max_attempts: maxAttempts }
      });
      return (res && typeof res === 'object' ? res : { status: 'missing' }) as OtpResult;
    },
    async putOrder(o) {
      await sb('payment_orders', {
        method: 'POST',
        body: {
          order_id: o.orderId,
          user_id: o.userId,
          kind: o.kind,
          item_id: o.itemId,
          label: o.label,
          amount_inr: o.amountInr,
          venture_id: o.ventureId,
          topic: o.topic,
          status: o.status
        },
        prefer: 'return=minimal'
      });
    },
    async getOrder(orderId) {
      const rows = await sb(`payment_orders?order_id=${eq(orderId)}&select=*`);
      return Array.isArray(rows) && rows[0] ? orderFromRow(rows[0]) : null;
    },
    async markOrderPaid(orderId, paymentId) {
      // The status filter makes this a compare-and-set: only one caller can move created -> paid.
      const rows = await sb(`payment_orders?order_id=${eq(orderId)}&status=eq.created&select=*`, {
        method: 'PATCH',
        body: { status: 'paid', payment_id: paymentId, paid_at: new Date().toISOString() },
        prefer: 'return=representation'
      });
      return Array.isArray(rows) && rows[0] ? orderFromRow(rows[0]) : null;
    },
    async latestPaidPlan(userId, withinMs) {
      const since = new Date(Date.now() - withinMs).toISOString();
      const rows = await sb(
        `payment_orders?user_id=${eq(userId)}&kind=eq.plan&status=eq.paid&paid_at=gte.${encodeURIComponent(since)}` +
          `&select=item_id,paid_at&order=paid_at.desc&limit=1`
      );
      const r = Array.isArray(rows) ? rows[0] : null;
      return r ? { itemId: r.item_id, paidAt: Date.parse(r.paid_at) } : null;
    },
    async putShare(sh) {
      await sb('venture_shares', {
        method: 'POST',
        body: {
          token_hash: sh.tokenHash,
          venture_id: sh.ventureId,
          user_id: sh.userId,
          expires_at: new Date(sh.expiresAt).toISOString()
        },
        prefer: 'return=minimal'
      });
    },
    async getShare(tokenHash) {
      const rows = await sb(`venture_shares?token_hash=${eq(tokenHash)}&select=*`);
      const r = Array.isArray(rows) ? rows[0] : null;
      return r
        ? {
            tokenHash: r.token_hash,
            ventureId: r.venture_id,
            userId: r.user_id,
            expiresAt: Date.parse(r.expires_at),
            revoked: Boolean(r.revoked_at)
          }
        : null;
    },
    async revokeShares(ventureId, userId) {
      await sb(`venture_shares?venture_id=${eq(ventureId)}&user_id=${eq(userId)}&revoked_at=is.null`, {
        method: 'PATCH',
        body: { revoked_at: new Date().toISOString() },
        prefer: 'return=minimal'
      });
    },
    async recordEvents(batch) {
      if (batch.length === 0) return;
      await sb('client_events', {
        method: 'POST',
        body: batch.map(e => ({
          name: e.name,
          stage: e.stage,
          value: e.value,
          props: e.props,
          anon_id: e.anonId,
          user_id: e.userId
        })),
        prefer: 'return=minimal'
      });
    },
    async putReminder(rec) {
      // The venture's id changes once it is saved to the cloud, so its name finds the older row too.
      const match = `(venture_id.eq.${quoted(rec.ventureId)},venture_name.eq.${quoted(rec.ventureName)})`;
      await sb(`checkin_reminders?user_id=${eq(rec.userId)}&or=${encodeURIComponent(match)}`, {
        method: 'DELETE',
        prefer: 'return=minimal'
      });
      await sb('checkin_reminders?on_conflict=user_id,venture_id', {
        method: 'POST',
        body: {
          user_id: rec.userId,
          venture_id: rec.ventureId,
          venture_name: rec.ventureName,
          email: rec.email,
          founder_name: rec.founderName,
          remind_at: rec.time,
          days: rec.days,
          end_date: rec.endDate,
          time_zone: rec.timeZone,
          last_day: rec.lastDay,
          updated_at: new Date().toISOString()
        },
        prefer: 'resolution=merge-duplicates,return=minimal'
      });
    },
    async removeReminder(userId, ventureId) {
      await sb(`checkin_reminders?user_id=${eq(userId)}&venture_id=${eq(ventureId)}`, { method: 'DELETE', prefer: 'return=minimal' });
    },
    async removeUserReminders(userId) {
      await sb(`checkin_reminders?user_id=${eq(userId)}`, { method: 'DELETE', prefer: 'return=minimal' });
    },
    async listReminders() {
      const all: ReminderRecord[] = [];
      // PostgREST caps each response, so read in pages.
      for (let offset = 0; ; offset += 1000) {
        const rows = await sb(`checkin_reminders?select=*&order=user_id,venture_id&limit=1000&offset=${offset}`);
        const page = Array.isArray(rows) ? rows : [];
        all.push(...page.map(reminderFromRow));
        if (page.length < 1000) return all;
      }
    },
    async claimReminder(userId, ventureId, day) {
      // The last_day filter makes this a compare-and-set: only one instance moves a reminder to today.
      const rows = await sb(
        `checkin_reminders?user_id=${eq(userId)}&venture_id=${eq(ventureId)}` +
          `&or=${encodeURIComponent(`(last_day.is.null,last_day.lt.${day})`)}&select=user_id`,
        { method: 'PATCH', body: { last_day: day }, prefer: 'return=representation' }
      );
      return Array.isArray(rows) && rows.length > 0;
    },
    async putMoneyEvent(e) {
      await sb('money_events?on_conflict=hook_id,event_id', {
        method: 'POST',
        body: {
          hook_id: e.hookId,
          event_id: e.eventId,
          user_id: e.userId,
          kind: e.kind,
          amount: e.amount,
          fee: e.fee,
          happened_at: new Date(e.at).toISOString(),
          note: e.note,
          received_at: new Date(e.receivedAt).toISOString()
        },
        prefer: 'resolution=ignore-duplicates,return=minimal'
      });
      const expired = new Date(Date.now() - MONEY_EVENT_TTL_MS).toISOString();
      await sb(`money_events?hook_id=${eq(e.hookId)}&received_at=lt.${encodeURIComponent(expired)}`, {
        method: 'DELETE',
        prefer: 'return=minimal'
      });
    },
    async listMoneyEvents(userId, hookId, since) {
      const rows = await sb(
        `money_events?user_id=${eq(userId)}&hook_id=${eq(hookId)}` +
          `&received_at=gte.${encodeURIComponent(new Date(since).toISOString())}&select=*&order=received_at.asc&limit=500`
      );
      return (Array.isArray(rows) ? rows : []).map(moneyEventFromRow);
    },
    async removeUserMoneyEvents(userId) {
      await sb(`money_events?user_id=${eq(userId)}`, { method: 'DELETE', prefer: 'return=minimal' });
    },
    async putWatch(rec) {
      // A venture is known by its name until it is saved to the cloud: the check kept under its name ends.
      if (rec.ventureId !== rec.ventureName) {
        await sb(`monitor_watches?user_id=${eq(rec.userId)}&venture_id=${eq(rec.ventureName)}`, {
          method: 'DELETE',
          prefer: 'return=minimal'
        });
      }
      // checked_at and seen are left out, so a watch that exists keeps them.
      const rows = await sb('monitor_watches?on_conflict=user_id,venture_id&select=*', {
        method: 'POST',
        body: {
          user_id: rec.userId,
          venture_id: rec.ventureId,
          venture_name: rec.ventureName,
          industry: rec.industry,
          location: rec.location,
          focus: rec.focus,
          updated_at: new Date().toISOString()
        },
        prefer: 'resolution=merge-duplicates,return=representation'
      });
      return Array.isArray(rows) && rows[0] ? watchFromRow(rows[0]) : { ...rec, checkedAt: null, seen: [] };
    },
    async getWatch(userId, ventureId) {
      const rows = await sb(`monitor_watches?user_id=${eq(userId)}&venture_id=${eq(ventureId)}&select=*`);
      return Array.isArray(rows) && rows[0] ? watchFromRow(rows[0]) : null;
    },
    async removeWatch(userId, ventureId) {
      // Its findings go with it (on delete cascade).
      await sb(`monitor_watches?user_id=${eq(userId)}&venture_id=${eq(ventureId)}`, { method: 'DELETE', prefer: 'return=minimal' });
    },
    async removeUserWatches(userId) {
      await sb(`monitor_watches?user_id=${eq(userId)}`, { method: 'DELETE', prefer: 'return=minimal' });
    },
    async claimDueWatches(before, now, max) {
      const due = encodeURIComponent(`(checked_at.is.null,checked_at.lt.${quoted(new Date(before).toISOString())})`);
      const rows = await sb(`monitor_watches?or=${due}&select=user_id,venture_id&order=checked_at.asc.nullsfirst&limit=${max}`);
      const claimed: WatchRecord[] = [];
      for (const r of Array.isArray(rows) ? rows : []) {
        // The same filter again makes this a compare-and-set: only one instance claims each watch.
        const won = await sb(`monitor_watches?user_id=${eq(r.user_id)}&venture_id=${eq(r.venture_id)}&or=${due}&select=*`, {
          method: 'PATCH',
          body: { checked_at: new Date(now).toISOString() },
          prefer: 'return=representation'
        });
        if (Array.isArray(won) && won[0]) claimed.push(watchFromRow(won[0]));
      }
      return claimed;
    },
    async saveFindings(userId, ventureId, list, seen) {
      const watch = `user_id=${eq(userId)}&venture_id=${eq(ventureId)}`;
      const rows = await sb(`monitor_watches?${watch}&select=user_id`, {
        method: 'PATCH',
        body: { seen },
        prefer: 'return=representation'
      });
      if (!Array.isArray(rows) || rows.length === 0) return; // turned off while it was being checked
      if (list.length > 0) {
        await sb('monitor_findings?on_conflict=user_id,venture_id,finding_id', {
          method: 'POST',
          body: list.map(f => ({
            user_id: userId,
            venture_id: ventureId,
            finding_id: f.id,
            kind: f.kind,
            severity: f.severity,
            headline: f.headline,
            impact: f.impact,
            action: f.action,
            url: f.url,
            found_at: new Date(f.foundAt).toISOString()
          })),
          prefer: 'resolution=ignore-duplicates,return=minimal'
        });
      }
      const expired = new Date(Date.now() - FINDING_TTL_MS).toISOString();
      await sb(`monitor_findings?${watch}&found_at=lt.${encodeURIComponent(expired)}`, { method: 'DELETE', prefer: 'return=minimal' });
    },
    async listFindings(userId, ventureId, since) {
      const rows = await sb(
        `monitor_findings?user_id=${eq(userId)}&venture_id=${eq(ventureId)}` +
          `&found_at=gte.${encodeURIComponent(new Date(since).toISOString())}&select=*&order=found_at.asc&limit=100`
      );
      return (Array.isArray(rows) ? rows : []).map(findingFromRow);
    },
    async putDocument(doc, file) {
      // The file goes first, so a row never points at a file that isn't there.
      await files.put(`${doc.userId}/${doc.id}`, file);
      await sb('vault_documents', {
        method: 'POST',
        body: {
          id: doc.id,
          user_id: doc.userId,
          venture_id: doc.ventureId,
          venture_name: doc.ventureName,
          file_name: doc.fileName,
          mime_type: doc.mimeType,
          size: doc.size,
          category: doc.category,
          title: doc.title,
          summary: doc.summary,
          issued_on: doc.issuedOn,
          expires_on: doc.expiresOn,
          remind_on: doc.remindOn,
          uploaded_at: new Date(doc.uploadedAt).toISOString()
        },
        prefer: 'return=minimal'
      });
    },
    async listDocuments(userId, ventureId) {
      const rows = await sb(`vault_documents?user_id=${eq(userId)}&venture_id=${eq(ventureId)}&select=*&order=uploaded_at.desc&limit=1000`);
      return (Array.isArray(rows) ? rows : []).map(documentFromRow);
    },
    async getDocumentFile(userId, id) {
      const rows = await sb(`vault_documents?id=${eq(id)}&user_id=${eq(userId)}&select=*`);
      if (!Array.isArray(rows) || !rows[0]) return null;
      const file = await files.get(`${userId}/${id}`);
      return file ? { doc: documentFromRow(rows[0]), file } : null;
    },
    async updateDocument(userId, id, patch) {
      const body: Record<string, unknown> = {};
      if (patch.title !== undefined) body.title = patch.title;
      if (patch.category !== undefined) body.category = patch.category;
      if (patch.expiresOn !== undefined) body.expires_on = patch.expiresOn;
      if (patch.remindOn !== undefined) body.remind_on = patch.remindOn;
      const rows = await sb(`vault_documents?id=${eq(id)}&user_id=${eq(userId)}&select=*`, {
        method: 'PATCH',
        body,
        prefer: 'return=representation'
      });
      return Array.isArray(rows) && rows[0] ? documentFromRow(rows[0]) : null;
    },
    async removeDocument(userId, id) {
      const rows = await sb(`vault_documents?id=${eq(id)}&user_id=${eq(userId)}&select=*`, {
        method: 'DELETE',
        prefer: 'return=representation'
      });
      if (!Array.isArray(rows) || !rows[0]) return null;
      await files.remove([`${userId}/${id}`]);
      return documentFromRow(rows[0]);
    },
    async removeUserDocuments(userId) {
      // In pages, files first: PostgREST caps each response.
      for (;;) {
        const rows = await sb(`vault_documents?user_id=${eq(userId)}&select=id&limit=500`);
        const ids: string[] = Array.isArray(rows) ? rows.map((r: any) => String(r.id)) : [];
        if (ids.length === 0) return;
        await files.remove(ids.map(id => `${userId}/${id}`));
        await sb(`vault_documents?user_id=${eq(userId)}&id=in.(${ids.map(id => encodeURIComponent(quoted(id))).join(',')})`, {
          method: 'DELETE',
          prefer: 'return=minimal'
        });
      }
    },
    async claimDocumentReminders(day, max, next) {
      const rows = await sb(`vault_documents?remind_on=lte.${day}&select=*&order=remind_on.asc&limit=${max}`);
      const claimed: DocumentRecord[] = [];
      for (const r of Array.isArray(rows) ? rows : []) {
        const doc = documentFromRow(r);
        // The remind_on filter makes this a compare-and-set: only one instance sends each reminder.
        const won = await sb(`vault_documents?id=${eq(doc.id)}&remind_on=eq.${doc.remindOn}&select=id`, {
          method: 'PATCH',
          body: { remind_on: next(doc) },
          prefer: 'return=representation'
        });
        if (Array.isArray(won) && won.length > 0) claimed.push(doc);
      }
      return claimed;
    },
    async recordActivity(rec) {
      await sb('audit_logs', {
        method: 'POST',
        body: { user_id: rec.userId, action: rec.action, metadata: rec.metadata },
        prefer: 'return=minimal'
      });
    },
    async listActivity(userId, beforeId, limit) {
      const rows = await sb(
        `audit_logs?user_id=${eq(userId)}${beforeId === null ? '' : `&id=lt.${beforeId}`}` +
          `&select=id,action,metadata,created_at&order=id.desc&limit=${limit}`
      );
      return (Array.isArray(rows) ? rows : []).map((r: any) => ({
        id: Number(r.id),
        userId,
        action: r.action,
        metadata: r.metadata && typeof r.metadata === 'object' ? r.metadata : {},
        at: Date.parse(r.created_at)
      }));
    },
    async removeUserActivity(userId) {
      await sb(`audit_logs?user_id=${eq(userId)}`, { method: 'DELETE', prefer: 'return=minimal' });
    }
  };
}

// ------------------------------------------------------------------ resilience

/**
 * Uses `primary`, but if its tables/functions don't exist yet (migration 004 not applied),
 * warns once and serves that call from `fallback` instead of failing sign-in or checkout.
 */
export function withMissingSchemaFallback(primary: Stores, fallback: Stores): Stores {
  let warned = false;
  const isMissingSchema = (err: unknown) =>
    /Supabase 404|PGRST20[25]|Could not find the (table|function)|does not exist/i.test(String((err as Error)?.message || err));

  const wrap = <K extends keyof Stores>(name: K): Stores[K] =>
    (async (...args: any[]) => {
      try {
        return await (primary[name] as any)(...args);
      } catch (err) {
        if (!isMissingSchema(err)) throw err;
        if (!warned) {
          warned = true;
          console.warn(
            '[genesis-api] Supabase tables for persistent auth/payments/rate limits are missing - apply ' +
              'supabase/migrations/004_persistent_auth_payments_ratelimits.sql, 005_venture_shares_and_client_events.sql, ' +
              '006_checkin_reminders.sql, 007_money_events.sql, 008_monitoring.sql and 009_vault.sql. ' +
            'Using in-memory state until then.'
          );
        }
        return (fallback[name] as any)(...args);
      }
    }) as Stores[K];

  return {
    rateHit: wrap('rateHit'),
    putOtp: wrap('putOtp'),
    consumeOtp: wrap('consumeOtp'),
    putOrder: wrap('putOrder'),
    getOrder: wrap('getOrder'),
    markOrderPaid: wrap('markOrderPaid'),
    latestPaidPlan: wrap('latestPaidPlan'),
    putShare: wrap('putShare'),
    getShare: wrap('getShare'),
    revokeShares: wrap('revokeShares'),
    recordEvents: wrap('recordEvents'),
    putReminder: wrap('putReminder'),
    removeReminder: wrap('removeReminder'),
    removeUserReminders: wrap('removeUserReminders'),
    listReminders: wrap('listReminders'),
    claimReminder: wrap('claimReminder'),
    putMoneyEvent: wrap('putMoneyEvent'),
    listMoneyEvents: wrap('listMoneyEvents'),
    removeUserMoneyEvents: wrap('removeUserMoneyEvents'),
    putWatch: wrap('putWatch'),
    getWatch: wrap('getWatch'),
    removeWatch: wrap('removeWatch'),
    removeUserWatches: wrap('removeUserWatches'),
    claimDueWatches: wrap('claimDueWatches'),
    saveFindings: wrap('saveFindings'),
    listFindings: wrap('listFindings'),
    putDocument: wrap('putDocument'),
    listDocuments: wrap('listDocuments'),
    getDocumentFile: wrap('getDocumentFile'),
    updateDocument: wrap('updateDocument'),
    removeDocument: wrap('removeDocument'),
    removeUserDocuments: wrap('removeUserDocuments'),
    claimDocumentReminders: wrap('claimDocumentReminders'),
    recordActivity: wrap('recordActivity'),
    listActivity: wrap('listActivity'),
    removeUserActivity: wrap('removeUserActivity')
  };
}
