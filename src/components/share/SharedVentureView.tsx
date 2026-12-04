import React, { useEffect, useMemo, useState } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { apiFetch, ApiError } from '../../services/http';
import { ventureToMarkdown } from '../../services/exportVenture';
import { VentureState } from '../../types/venture';

/** Public, read-only view of a shared venture brief (/share/<token>). */
export const SharedVentureView: React.FC<{ token: string }> = ({ token }) => {
  const [venture, setVenture] = useState<VentureState | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ venture: VentureState; expiresAt: string }>(`/api/share?token=${encodeURIComponent(token)}`)
      .then(res => {
        setVenture(res.venture);
        setExpiresAt(res.expiresAt);
        document.title = `${res.venture.startupDetails?.name || 'Venture'} brief · Genesis`;
      })
      .catch(err => setError(err instanceof ApiError ? err.message : "This brief couldn't be loaded. Please try again."));
  }, [token]);

  const html = useMemo(() => {
    if (!venture) return '';
    const raw = marked.parse(ventureToMarkdown(venture), { gfm: true, async: false }) as string;
    return DOMPurify.sanitize(raw, { USE_PROFILES: { html: true } });
  }, [venture]);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="max-w-4xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-3 print:hidden">
        <a href="/" className="inline-flex items-center gap-2 font-display text-lg font-semibold text-ink">
          <span className="w-7 h-7 rounded-md bg-brand text-on-brand text-base flex items-center justify-center" aria-hidden="true">G</span>
          Genesis
        </a>
        <span className="text-xs text-muted">
          Read-only brief{expiresAt ? ` · link expires ${new Date(expiresAt).toLocaleDateString()}` : ''}
        </span>
      </header>

      <main id="main-content" className="max-w-4xl mx-auto px-4 sm:px-6 pb-20">
        {error ? (
          <div role="alert" className="mt-16 text-center space-y-4">
            <h1 className="font-display text-2xl font-medium">Link unavailable</h1>
            <p className="text-sm text-muted">{error}</p>
            <a href="/" className="inline-block px-5 py-2.5 rounded-full text-sm font-bold bg-brand text-on-brand">
              Build your own venture brief
            </a>
          </div>
        ) : !venture ? (
          <div role="status" className="mt-10 space-y-4">
            <div className="h-10 w-2/3 rounded-xl bg-ink/5 animate-pulse" />
            <div className="h-40 rounded-2xl bg-ink/5 animate-pulse" />
            <div className="h-64 rounded-2xl bg-ink/5 animate-pulse" />
            <span className="sr-only">Loading brief…</span>
          </div>
        ) : (
          <>
            <article className="venture-brief" dangerouslySetInnerHTML={{ __html: html }} />
            <div className="mt-12 p-5 rounded-2xl border border-brand/30 bg-brand/10 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
              <span>Built with Genesis Venture OS — turn your idea into a market, financial and launch plan.</span>
              <a href="/" className="shrink-0 text-center px-5 py-2.5 rounded-full font-bold bg-brand text-on-brand">
                Start yours
              </a>
            </div>
          </>
        )}
      </main>
    </div>
  );
};
