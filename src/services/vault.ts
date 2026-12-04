/**
 * The document vault: licences, registrations, bills and agreements, kept encrypted on the server. Gemini names
 * and files each upload and reads its expiry date. Nova emails a reminder 30 and 7 days before a document expires,
 * and the venture's alerts warn in the month before.
 */
import type { VentureSignal, VentureState } from '../types/venture';
import { dayKey } from './checkIn';
import { ApiError, apiFetch } from './http';
import { MAX_SIGNALS } from './monitor';
import { shrinkPhoto, toBase64 } from './moneyImport';

export const DOCUMENT_CATEGORIES = ['registration', 'tax', 'bank', 'bills', 'contracts', 'people', 'insurance', 'other'] as const;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

/** Folder names, in the order the vault shows them. */
export const FOLDER_NAMES: Record<DocumentCategory, string> = {
  registration: 'Licences & registrations',
  tax: 'Tax',
  bank: 'Bank',
  bills: 'Bills & invoices',
  contracts: 'Contracts & agreements',
  people: 'People',
  insurance: 'Insurance',
  other: 'Other'
};

export interface VaultDocument {
  id: string;
  ventureId: string;
  ventureName: string;
  /** The name the file was uploaded with. */
  fileName: string;
  mimeType: string;
  size: number;
  category: DocumentCategory;
  title: string;
  summary: string;
  /** 'YYYY-MM-DD' or null. */
  issuedOn: string | null;
  expiresOn: string | null;
  /** The next day Nova emails a renewal reminder; null when none is left. */
  remindOn: string | null;
  uploadedAt: number;
}

export const FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 5 * 1024 * 1024;

/** Days from `today` to `day` (both 'YYYY-MM-DD'); negative once it has passed. */
export const daysUntil = (day: string, today: string) =>
  Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);

export const longDay = (day: string) =>
  new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// shortcut: documents uploaded before a venture's first cloud save stay under its old id (its name); move them in
// adoptVentureId if founders ever upload in the seconds before that save.
export const listDocuments = (ventureId: string) =>
  apiFetch<{ documents: VaultDocument[]; filing: boolean }>(`/api/vault?ventureId=${encodeURIComponent(ventureId)}`);

/** Sends a file to be filed. Photos are shrunk first. `read` is false when the AI couldn't read it. */
export async function uploadDocument(file: File, ventureId: string, ventureName: string) {
  if (!FILE_TYPES.includes(file.type)) throw new Error('Upload a PDF or a photo (JPG, PNG or WebP).');
  const pdf = file.type === 'application/pdf';
  const upload = pdf ? file : await shrinkPhoto(file);
  if (upload.size > MAX_FILE_BYTES) throw new Error('Files can be up to 5 MB.');
  return apiFetch<{ document: VaultDocument; read: boolean }>('/api/vault', {
    body: { ventureId, ventureName, fileName: file.name, mimeType: pdf ? file.type : 'image/jpeg', data: await toBase64(upload) },
    timeoutMs: 120_000
  });
}

export const updateDocument = (id: string, patch: Partial<Pick<VaultDocument, 'title' | 'category' | 'expiresOn'>>) =>
  apiFetch<{ document: VaultDocument }>('/api/vault', { method: 'PATCH', body: { id, ...patch } });

export const deleteDocument = (id: string) => apiFetch('/api/vault', { method: 'DELETE', body: { id } });

/** Shows the file in a new tab, or downloads it when the browser blocks the tab. */
export async function openDocument(doc: VaultDocument): Promise<void> {
  // Opened during the click, so pop-up blockers allow it, and filled once the file arrives.
  const tab = window.open('', '_blank');
  try {
    const { data, mimeType, fileName } = await apiFetch<{ data: string; mimeType: string; fileName: string }>(
      `/api/vault/file?id=${encodeURIComponent(doc.id)}`,
      { timeoutMs: 60_000 }
    );
    const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))], { type: mimeType }));
    setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
    if (tab) {
      tab.opener = null;
      tab.location.href = url;
    } else {
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName || doc.fileName;
      link.click();
    }
  } catch (err) {
    tab?.close();
    throw err;
  }
}

/** What to tell the founder when an upload or change didn't go through. */
export function vaultProblem(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.message === 'SECRETS_FOUND') {
      return "That document shows a password, PIN or OTP, so Genesis didn't keep it. Cover those details and upload it again.";
    }
    if (err.status === 413) return 'Files can be up to 5 MB.';
    if ([400, 404, 409, 429].includes(err.status)) return err.message;
    return "That didn't go through. Please try again.";
  }
  // Messages written for the founder come as plain Errors; anything else is a reading failure.
  return err instanceof Error && err.name === 'Error' && err.message ? err.message : "That file couldn't be read. Try another copy.";
}

/**
 * Alerts for documents that expire within 30 days: one a month before, one in the last week and one once it has
 * expired (up to 30 days after). Returns the same venture when there is nothing new.
 */
export function addExpiryAlerts(venture: VentureState, docs: VaultDocument[], now: Date): VentureState {
  const today = dayKey(now);
  const existing = venture.signals ?? [];
  const ids = new Set(existing.map(s => s.id));
  const headlines = new Set(existing.map(s => (s.headline || '').toLowerCase()));
  const fresh: VentureSignal[] = [];
  for (const d of docs) {
    if (!d.expiresOn) continue;
    const days = daysUntil(d.expiresOn, today);
    if (days > 30 || days < -30) continue;
    const stage = days < 0 ? 'expired' : days <= 7 ? 'week' : 'month';
    const title = d.title || 'A document';
    const when = longDay(d.expiresOn);
    const headline =
      stage === 'expired'
        ? `${title} expired on ${when}`
        : stage === 'week'
          ? `Renew ${title} this week: it expires on ${when}`
          : `${title} expires on ${when}`;
    const id = `expiry-${d.id}-${d.expiresOn}-${stage}`;
    // Two copies of one document read the same: one alert.
    if (ids.has(id) || headlines.has(headline.toLowerCase())) continue;
    headlines.add(headline.toLowerCase());
    fresh.push({
      id,
      timestamp: now.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
      category: 'Documents',
      severity: stage === 'month' ? 'watch' : 'critical',
      headline,
      relevanceImpact:
        stage === 'expired'
          ? 'It has lapsed. Renew it now so the business stays covered and within the rules.'
          : 'Renew it before it lapses, so the business keeps running without a break.',
      suggestedAction: 'Start the renewal, then upload the new copy to Documents. Nova files it and tracks the next expiry.'
    });
  }
  return fresh.length === 0 ? venture : { ...venture, signals: [...fresh, ...existing].slice(0, MAX_SIGNALS) };
}
