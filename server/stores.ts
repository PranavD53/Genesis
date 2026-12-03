/**
 * Server-side state that must survive restarts and be shared across instances:
 * pending email codes, Razorpay orders and rate-limit counters.
 * Supabase-backed when the service role is configured (see migrations/004), in-memory otherwise.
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
}

// ------------------------------------------------------------------ in-memory

export function createMemoryStores(): Stores {
  const buckets = new Map<string, number>();
  const otps = new Map<string, OtpRecord & { attempts: number }>();
  const orders = new Map<string, OrderRecord>();
  const shares = new Map<string, ShareRecord>();
  const events: ClientEvent[] = [];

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

export function createSupabaseStores(sb: Sb): Stores {
  const eq = (v: string) => `eq.${encodeURIComponent(v)}`;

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
              'supabase/migrations/004_persistent_auth_payments_ratelimits.sql and 005_venture_shares_and_client_events.sql. ' +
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
    recordEvents: wrap('recordEvents')
  };
}
