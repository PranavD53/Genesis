import React, { useState } from 'react';
import { Check, Copy, Link2, X } from 'lucide-react';
import { useDialog } from '../../hooks/useDialog';
import { apiFetch, ApiError } from '../../services/http';
import { PrimaryButton } from '../ui/PrimaryButton';
import { track } from '../../services/metrics';

/**
 * Creates (or turns off) a read-only link to this venture's brief.
 * Making a new link revokes the previous one.
 */
export const ShareVentureDialog: React.FC<{ ventureId: string | null; ventureName: string; onClose: () => void }> = ({
  ventureId,
  ventureName,
  onClose
}) => {
  const ref = useDialog<HTMLDivElement>(true, onClose);
  const [link, setLink] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const create = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch<{ token: string; expiresAt: string }>('/api/data/ventures/share', { body: { ventureId } });
      setLink(`${window.location.origin}/share/${res.token}`);
      setExpiresAt(res.expiresAt);
      track('share_created');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create a link. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiFetch('/api/data/ventures/unshare', { body: { ventureId } });
      setLink(null);
      setNotice('Sharing is off. Any earlier links no longer work.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not turn sharing off. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Copy failed: select the link and copy it manually.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 font-mono print:hidden"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
        tabIndex={-1}
        className="relative w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/15 light:border-[#E6D9C4] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 text-left"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 p-2 rounded-full text-[#A7A7AD] hover:text-[#F5F5F5] hover:bg-white/5"
        >
          <X className="w-4 h-4" />
        </button>
        <h3 id="share-title" className="text-xl font-medium text-[#F5F5F5] light:text-[#304B32] pr-8 flex items-center gap-2">
          <Link2 className="w-5 h-5 text-[#B8A7FF]" aria-hidden="true" />
          Share “{ventureName}”
        </h3>
        <p className="text-sm text-[#A7A7AD] light:text-[#58724A] leading-relaxed">
          Anyone with the link can read this venture's brief, including its market, financial projections and roadmap, for 30
          days. Your operating numbers, chats, alerts and account details are not included.
        </p>

        {!ventureId ? (
          <p role="alert" className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-sm text-amber-300 light:text-amber-700">
            Sign in and let this venture finish saving to the cloud before sharing it.
          </p>
        ) : link ? (
          <div className="space-y-3">
            <label htmlFor="share-link" className="sr-only">
              Share link
            </label>
            <div className="flex gap-2">
              <input
                id="share-link"
                readOnly
                value={link}
                onFocus={e => e.currentTarget.select()}
                className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-[#050505] light:bg-white border border-white/15 light:border-[#E6D9C4] text-sm text-[#F5F5F5] light:text-[#304B32]"
              />
              <button
                type="button"
                onClick={copy}
                className="shrink-0 min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-xl text-xs font-bold uppercase bg-[#B8A7FF] text-[#050505]"
              >
                {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            {expiresAt && (
              <p className="text-xs text-[#A7A7AD]">Expires {new Date(expiresAt).toLocaleDateString()}.</p>
            )}
            <button
              type="button"
              onClick={turnOff}
              disabled={busy}
              className="text-xs underline text-red-300 light:text-red-700 py-2"
            >
              Turn off sharing
            </button>
          </div>
        ) : (
          <PrimaryButton type="button" onClick={create} loading={busy} arrow={false}>
            Create share link
          </PrimaryButton>
        )}

        {!link && ventureId && (
          <p className="text-xs text-[#74747B]">Creating a link turns off any link you shared before.</p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="text-sm text-emerald-400">
            {notice}
          </p>
        )}
        {ventureId && !link && !notice && (
          <button type="button" onClick={turnOff} disabled={busy} className="text-xs underline text-[#A7A7AD] py-1">
            Turn off any existing link
          </button>
        )}
      </div>
    </div>
  );
};
