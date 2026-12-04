/**
 * Per-user persistence. All cloud reads/writes go through the Genesis server, which holds the
 * Supabase service-role key, scopes every query to the signed-in user, and encrypts sensitive
 * fields (AES-256-GCM, per-user key). When cloud storage isn't configured or reachable, data
 * falls back to this browser's localStorage.
 */
import { VentureState, RefinementLog, VentureSignal } from '../types/venture';
import { apiFetch, isStorageUnavailable } from './http';
import { getServerStatus } from './serverStatus';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(val?: string | null): val is string {
  return Boolean(val && UUID_REGEX.test(val));
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getServerStatus()?.storage);
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

// ------------------------------------------------------------------ profile

export interface DecryptedFounderProfile {
  id: string;
  fullName: string;
  phone: string;
  country: string;
  timezone: string;
  primaryRole: 'founder' | 'mentor' | 'expert' | 'admin';
  personalNotes: string;
  onboardingCompleted: boolean;
}

const localProfileKey = (userId: string) => `genesis_profile_${userId}`;

/** Saves only the fields provided; omitted fields keep their stored value. */
export async function upsertEncryptedProfile(
  userId: string,
  profile: Partial<DecryptedFounderProfile>
): Promise<void> {
  if (!userId) return;
  const patch: Record<string, string> = {};
  for (const k of ['fullName', 'phone', 'country', 'personalNotes', 'timezone'] as const) {
    if (typeof profile[k] === 'string') patch[k] = profile[k] as string;
  }

  try {
    await apiFetch('/api/data/profile', { method: 'PUT', body: patch });
    localStorage.removeItem(localProfileKey(userId));
    return;
  } catch (err) {
    if (!isStorageUnavailable(err)) throw err;
  }
  writeLocal(localProfileKey(userId), { ...readLocal(localProfileKey(userId), {}), ...patch });
}

export async function fetchDecryptedProfile(userId: string, fallbackName = ''): Promise<DecryptedFounderProfile> {
  const defaults: DecryptedFounderProfile = {
    id: userId,
    fullName: fallbackName,
    phone: '',
    country: '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    primaryRole: 'founder',
    personalNotes: '',
    onboardingCompleted: true
  };
  if (!userId) return defaults;

  try {
    const { profile } = await apiFetch<{ profile: DecryptedFounderProfile }>('/api/data/profile');
    return { ...defaults, ...profile, fullName: profile.fullName || fallbackName };
  } catch {
    return { ...defaults, ...readLocal<Partial<DecryptedFounderProfile>>(localProfileKey(userId), {}) };
  }
}

// ------------------------------------------------------------------ audit log

/**
 * Adds a line to the founder's activity log. `metadata` is stored as is, so keep free text and amounts out of it;
 * `text` (what the line says) is stored encrypted, and isn't kept on this device when the server can't be reached.
 */
export async function logAuditEvent(
  userId: string | undefined,
  action: string,
  metadata: Record<string, unknown> = {},
  text = ''
): Promise<void> {
  if (!userId) return;
  try {
    await apiFetch('/api/data/audit', { body: { action, metadata, ...(text ? { text } : {}) } });
  } catch {
    const key = `genesis_audit_${userId}`;
    const existing = readLocal<unknown[]>(key, []);
    existing.unshift({ action, metadata, created_at: new Date().toISOString() });
    writeLocal(key, existing.slice(0, 30));
  }
}

// ------------------------------------------------------------------ ventures

/** Where the most recent venture save ended up, for the "saved" indicator. */
export type VentureSaveStatus = 'idle' | 'saving' | 'cloud' | 'local' | 'error';
let ventureSaveStatus: VentureSaveStatus = 'idle';
const saveStatusListeners = new Set<(s: VentureSaveStatus) => void>();

function setVentureSaveStatus(next: VentureSaveStatus): void {
  ventureSaveStatus = next;
  saveStatusListeners.forEach(l => l(next));
}

export function subscribeVentureSaveStatus(listener: (s: VentureSaveStatus) => void): () => void {
  saveStatusListeners.add(listener);
  listener(ventureSaveStatus);
  return () => {
    saveStatusListeners.delete(listener);
  };
}

/**
 * Insert or update a venture owned by the signed-in user. Returns the cloud id (a UUID)
 * when stored remotely, otherwise the venture's existing local id.
 */
export async function saveVentureToSupabase(venture: VentureState, userId?: string): Promise<string | null> {
  const existingId = ((venture as any)?.id as string | undefined) || null;
  if (!userId) return existingId;
  setVentureSaveStatus('saving');
  try {
    const { id, organizationId } = await apiFetch<{ id: string | null; organizationId: string | null }>(
      '/api/data/ventures',
      { body: { venture }, timeoutMs: 20000 }
    );
    if (id && organizationId) (venture as any).organizationId = organizationId;
    setVentureSaveStatus(id ? 'cloud' : 'local');
    return id || existingId;
  } catch (err) {
    if (isStorageUnavailable(err)) {
      setVentureSaveStatus('local');
    } else {
      setVentureSaveStatus('error');
      console.warn('Venture save notice:', (err as Error).message);
    }
    return existingId;
  }
}

export async function fetchUserVentures(userId: string): Promise<VentureState[]> {
  if (!userId) return [];
  try {
    const { ventures } = await apiFetch<{ ventures: VentureState[] }>('/api/data/ventures', { timeoutMs: 20000 });
    return Array.isArray(ventures) ? ventures : [];
  } catch {
    return [];
  }
}

export async function saveRefinementToSupabase(
  ventureId: string | null,
  refinement: RefinementLog,
  _userId?: string
): Promise<void> {
  if (!isUuid(ventureId)) return;
  try {
    await apiFetch('/api/data/refinements', { body: { ventureId, refinement } });
  } catch {
    // non-blocking
  }
}

// ------------------------------------------------------------------ cofounder chat

function getLocalChatKey(userId: string | undefined, ventureKey: string): string {
  const safeUser = (userId || 'anon').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeVenture = (ventureKey || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `genesis_private_chat_${safeUser}_${safeVenture}`;
}

export async function saveCofounderMessageToSupabase(
  ventureId: string | null,
  role: 'user' | 'assistant',
  content: string,
  userId?: string,
  ventureKeyFallback?: string
): Promise<void> {
  if (!userId) return;
  if (isUuid(ventureId)) {
    try {
      await apiFetch('/api/data/messages', { body: { ventureId, role, content } });
      return;
    } catch (err) {
      if (!isStorageUnavailable(err)) return;
    }
  }
  const storageKey = getLocalChatKey(userId, ventureId || ventureKeyFallback || 'default');
  const existing = readLocal<any[]>(storageKey, []);
  existing.push({ role, content, created_at: new Date().toISOString() });
  writeLocal(storageKey, existing.slice(-80));
}

export async function fetchCofounderMessagesFromSupabase(
  ventureId: string | null,
  userId?: string,
  ventureKeyFallback?: string
): Promise<Array<{ role: 'user' | 'assistant'; content: string; created_at: string }>> {
  if (!userId) return [];
  if (isUuid(ventureId)) {
    try {
      const { messages } = await apiFetch<{
        messages: Array<{ role: 'user' | 'assistant'; content: string; created_at: string }>;
      }>(`/api/data/messages?ventureId=${encodeURIComponent(ventureId)}`);
      if (messages.length > 0) return messages;
    } catch {
      // fall through to local history
    }
  }
  const storageKey = getLocalChatKey(userId, ventureId || ventureKeyFallback || 'default');
  return readLocal<Array<{ role: 'user' | 'assistant'; content?: string; created_at: string }>>(storageKey, [])
    .filter(m => typeof m.content === 'string' && m.content.length > 0)
    .map(m => ({ role: m.role, content: m.content as string, created_at: m.created_at }));
}

// ------------------------------------------------------------------ notifications

export interface StoredNotification {
  id: string;
  ventureId?: string | null;
  businessName?: string;
  severity: 'critical' | 'opportunity' | 'watch';
  category: string;
  headline: string;
  relevanceImpact: string;
  suggestedAction: string;
  sourceUrl?: string;
  isRead: boolean;
  createdAt: string;
}

const localNotifKey = (userId: string) => `genesis_notifications_${userId}`;

export async function saveNotificationToSupabase(
  userId: string | undefined,
  signal: VentureSignal,
  ventureId?: string | null,
  businessName?: string
): Promise<void> {
  if (!userId) return;
  try {
    await apiFetch('/api/data/notifications', { body: { signal, ventureId, businessName } });
    return;
  } catch (err) {
    if (!isStorageUnavailable(err)) return;
  }
  const existing = readLocal<StoredNotification[]>(localNotifKey(userId), []);
  if (!existing.some(n => n.headline === signal.headline)) {
    existing.unshift({
      id: signal.id,
      ventureId,
      businessName,
      severity: signal.severity || 'watch',
      category: signal.category,
      headline: signal.headline,
      relevanceImpact: signal.relevanceImpact,
      suggestedAction: signal.suggestedAction,
      sourceUrl: signal.sourceUrl,
      isRead: Boolean(signal.acknowledged),
      createdAt: signal.timestamp || new Date().toISOString()
    });
    writeLocal(localNotifKey(userId), existing.slice(0, 40));
  }
}

export async function fetchUserNotifications(userId: string | undefined): Promise<StoredNotification[]> {
  if (!userId) return [];
  try {
    const { notifications } = await apiFetch<{ notifications: StoredNotification[] }>('/api/data/notifications');
    return notifications;
  } catch {
    return readLocal<StoredNotification[]>(localNotifKey(userId), []);
  }
}

/**
 * Mark one notification (by id or headline) or, when neither is given, all notifications as read.
 */
export async function markNotificationReadSupabase(
  userId: string | undefined,
  notificationId?: string,
  headline?: string
): Promise<void> {
  if (!userId) return;
  const matches = (n: StoredNotification) =>
    (!notificationId && !headline) || n.id === notificationId || (headline !== undefined && n.headline === headline);
  writeLocal(
    localNotifKey(userId),
    readLocal<StoredNotification[]>(localNotifKey(userId), []).map(n => (matches(n) ? { ...n, isRead: true } : n))
  );
  try {
    await apiFetch('/api/data/notifications/read', {
      body: isUuid(notificationId)
        ? { id: notificationId }
        : headline
        ? { headline }
        : notificationId
        ? {}
        : { all: true }
    });
  } catch {
    // ignore
  }
}

// ------------------------------------------------------------------ billing

export type PlanName = 'Free / Explorer' | 'Starter' | 'Growth' | 'Pro / Fundraise' | 'Institutional';

/** The plan the server has a verified payment for (null if the server can't be reached). */
export async function fetchActivePlan(): Promise<{ plan: PlanName; paidUntil: string | null } | null> {
  try {
    return await apiFetch<{ plan: PlanName; paidUntil: string | null }>('/api/billing/plan');
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------ account & migration

export async function deleteAccountData(): Promise<void> {
  await apiFetch('/api/data/account', { method: 'DELETE' });
}

/**
 * Push ventures that only exist in this browser (non-UUID ids) to cloud storage and rewrite
 * the local list with their new ids, so the same venture is never uploaded twice.
 */
export async function migrateLocalDataToSupabase(userId: string): Promise<boolean> {
  if (!userId) return false;
  const key = `genesis_user_businesses_${userId}`;
  const list = readLocal<VentureState[]>(key, []);
  const pending = list.filter(b => !isUuid((b as any).id));
  if (pending.length === 0) return true;

  let changed = false;
  const updated: VentureState[] = [];
  for (const biz of list) {
    const curId = (biz as any).id;
    if (isUuid(curId)) {
      updated.push(biz);
      continue;
    }
    const syncedId = await saveVentureToSupabase(biz, userId);
    if (isUuid(syncedId)) {
      changed = true;
      updated.push({ ...biz, id: syncedId } as VentureState);
    } else {
      updated.push(biz);
    }
  }
  if (changed) writeLocal(key, updated);
  return changed;
}
