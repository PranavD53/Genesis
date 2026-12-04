import React, { useState } from 'react';
import { useVenture } from '../../context/VentureContext';
import { useAuth } from '../../context/AuthContext';
import { GlassPanel } from '../ui/GlassPanel';
import {
  sendAlertEmailViaBrevo,
  isBrevoConfigured,
  isLiveSearchConfigured,
  getActiveSearchProvider
} from '../../services/api';
import {
  ArrowRight,
  CheckCircle2,
  ArrowLeft,
  Bell,
  RefreshCw,
  Mail,
  ExternalLink,
  AlertTriangle,
  Sparkles,
  CalendarClock,
  Check
} from 'lucide-react';
import type { VentureState } from '../../types/venture';
import type { MonitorStatus } from '../../services/monitor';

/** What the daily check is doing for this venture, in a sentence. */
function dailyCheckText(venture: VentureState, signedIn: boolean, status: MonitorStatus | null): string {
  if (!signedIn) {
    return 'Sign in and Genesis checks your venture every day for funding openings, government schemes and news, even when you are away.';
  }
  if (venture.isDemoMode) return 'The demo venture is not checked every day.';
  if (!venture.businessDNA?.isConstructed) return 'Daily checks start once your venture is built.';
  if (venture.monitor?.off) return 'Daily checks are off.';
  if (status && !status.ready) return "Daily checks aren't set up on this server yet.";
  const { industry, location } = venture.startupDetails;
  const last = status?.checkedAt
    ? `Last checked ${new Date(status.checkedAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}.`
    : 'The first check runs shortly.';
  return `Every day Genesis looks for funding openings, government schemes and news for ${industry || 'your venture'} in ${
    location || 'India'
  }, even when you're away. ${last}`;
}

const WATCH_TOPICS = [
  'Competitor Pricing & Launches',
  'Startup Loans, VCs & Grants',
  'Customer Demand & Macro Shifts',
  'Regulations & Licensing'
];

export const ContinuousSignalFeed: React.FC = () => {
  const { venture, setStage, refreshLiveSignals, acknowledgeSignal, isScanningSignals, monitorStatus, setMonitoring } = useVenture();
  const { user } = useAuth();
  const signals = venture.signals || [];
  const canWatch = Boolean(user) && Boolean(venture.businessDNA?.isConstructed) && !venture.isDemoMode;

  const [watchedTopics, setWatchedTopics] = useState<string[]>([
    'Competitor Pricing & Launches',
    'Startup Loans, VCs & Grants'
  ]);
  const [lastScanned, setLastScanned] = useState<string>('Ready');
  const [emailStatus, setEmailStatus] = useState<string | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);

  const searchActive = isLiveSearchConfigured();
  const searchProvider = getActiveSearchProvider();
  const brevoActive = isBrevoConfigured();

  const toggleTopic = (topic: string) => {
    setWatchedTopics(prev =>
      prev.includes(topic) ? prev.filter(t => t !== topic) : [...prev, topic]
    );
  };

  const handleScanNow = async () => {
    await refreshLiveSignals(watchedTopics);
    setLastScanned(new Date().toLocaleTimeString());
  };

  const handleEmailAlert = async (sig: any) => {
    const recipient = user?.email;
    if (!recipient) {
      setEmailStatus('Sign in with an email address to dispatch live alerts to your inbox.');
      return;
    }

    setSendingId(sig.id);
    setEmailStatus(null);
    const res = await sendAlertEmailViaBrevo(
      recipient,
      venture.startupDetails.name || 'Your Venture',
      sig
    );
    setSendingId(null);

    if (res.success) {
      setEmailStatus(`Alert dispatched via Brevo to ${recipient}.`);
    } else {
      setEmailStatus(res.error || 'Could not dispatch alert email.');
    }
  };

  const unreadCount = signals.filter(s => !s.acknowledged).length;

  return (
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-20 px-4 sm:px-6 bg-canvas text-ink transition-colors duration-300">
      <div className="w-full max-w-5xl mx-auto space-y-8 text-left">
        {/* Navigation & Stage Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-ink/10 pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs text-brand block">
                Continuous monitoring & alert engine
              </span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-brand text-on-brand">
                  {unreadCount} Active Alerts
                </span>
              )}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
              Live market, competitor & risk alerts
            </h1>
          </div>

          <button
            onClick={() => setStage('roadmap')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-surface border border-ink/10 text-muted hover:text-ink transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Roadmap
          </button>
        </div>

        {/* Daily checks, run by the server */}
        <GlassPanel padding="large" className="border-brand/30">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
                <CalendarClock className="w-4 h-4 text-brand" aria-hidden="true" />
                Daily checks
              </h2>
              <p className="text-sm text-muted">{dailyCheckText(venture, Boolean(user), monitorStatus)}</p>
            </div>
            {canWatch && (
              <label className="shrink-0 flex items-center gap-2 text-sm font-medium text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={!venture.monitor?.off}
                  onChange={e => setMonitoring(e.target.checked)}
                  className="w-4 h-4 accent-brand"
                />
                Check every day
              </label>
            )}
          </div>
        </GlassPanel>

        {/* Scan now */}
        <GlassPanel padding="large" className="border-brand/30 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-bold text-ink">
                <Bell className="w-4 h-4 text-brand" />
                <span>Watchlist triggers & live web scanner</span>
              </div>
              <p className="text-sm text-muted">
                {searchActive
                  ? `Connected to live web radar (${searchProvider.toUpperCase()} + AI Impact Evaluator). Last scan: ${lastScanned}`
                  : `AI radar active for ${venture.startupDetails.industry || 'your venture'}. Last scan: ${lastScanned}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleScanNow}
                disabled={isScanningSignals}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-bold bg-brand text-on-brand shadow-lg hover:scale-105 transition-all disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isScanningSignals ? 'animate-spin' : ''}`} />
                {isScanningSignals ? 'Scanning Live Web...' : 'Scan Live Signals Now'}
              </button>
            </div>
          </div>

          {/* Topic Filters */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-ink/10">
            {WATCH_TOPICS.map(topic => {
              const active = watchedTopics.includes(topic);
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => toggleTopic(topic)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-brand/20 border-brand/50 text-brand'
                      : 'bg-ink/5 border-ink/10 text-muted'
                  }`}
                >
                  {active ? '✓ ' : '+ '}
                  {topic}
                </button>
              );
            })}
          </div>

          {emailStatus && (
            <div className="p-2.5 rounded-xl bg-ink/5 border border-ink/10 text-sm text-brand">
              {emailStatus}
            </div>
          )}
        </GlassPanel>

        {/* Signal & Alert Items List */}
        <div className="space-y-4">
          {signals.length === 0 ? (
            <GlassPanel padding="large" className="text-center space-y-3">
              <p className="text-sm text-muted">
                No alerts yet. Daily checks add what they find here; click “Scan Live Signals Now” to look right away.
              </p>
            </GlassPanel>
          ) : (
            signals.map(sig => {
              const sev = sig.severity || 'watch';
              const badgeStyles =
                sev === 'critical'
                  ? 'bg-negative/15 text-negative border-negative/30'
                  : sev === 'opportunity'
                  ? 'bg-positive/15 text-positive border-positive/30'
                  : 'bg-brand/15 text-brand border-brand/30';

              return (
                <GlassPanel
                  key={sig.id}
                  padding="large"
                  hoverEffect
                  className={`space-y-4 transition-opacity ${sig.acknowledged ? 'opacity-65' : ''}`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-ink/10 pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${badgeStyles}`}
                      >
                        {sev === 'critical' ? (
                          <AlertTriangle className="w-3 h-3" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        {sev}
                      </span>
                      <span className="text-sm font-bold text-brand">
                        {sig.category}
                      </span>
                      <span className="text-faint text-sm">•</span>
                      <span className="text-sm text-muted">
                        {sig.timestamp}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {sig.sourceUrl && sig.sourceUrl.startsWith('http') && (
                        <a
                          href={sig.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ink/5 border border-ink/10 text-xs text-brand hover:underline"
                        >
                          Source <ExternalLink className="w-3 h-3" />
                        </a>
                      )}

                      {brevoActive && (
                        <button
                          type="button"
                          onClick={() => handleEmailAlert(sig)}
                          disabled={sendingId === sig.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ink/5 hover:bg-ink/10 border border-ink/10 text-xs text-ink"
                          title="Send this alert to your email via Brevo"
                        >
                          <Mail className="w-3 h-3 text-brand" />
                          {sendingId === sig.id ? 'Sending...' : 'Email Alert'}
                        </button>
                      )}

                      {!sig.acknowledged && (
                        <button
                          type="button"
                          onClick={() => acknowledgeSignal(sig.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-positive/15 border border-positive/30 text-xs text-positive hover:bg-positive/25"
                        >
                          <Check className="w-3 h-3" />
                          Mark Reviewed
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="text-base font-medium text-ink">
                    {sig.headline}
                  </h3>

                  <div className="p-3.5 rounded-xl bg-canvas border border-brand/30">
                    <span className="text-brand block font-bold text-sm mb-1">
                      Venture impact assessment
                    </span>
                    <p className="text-sm text-ink leading-relaxed">
                      {sig.relevanceImpact}
                    </p>
                  </div>

                  <div className="pt-1 flex items-center gap-2 text-sm text-brand">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Recommended Action: {sig.suggestedAction}</span>
                  </div>
                </GlassPanel>
              );
            })
          )}
        </div>

        {/* Bottom Navigation */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-between items-stretch sm:items-center pt-8 border-t border-ink/10">
          <button
            onClick={() => setStage('roadmap')}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-medium text-muted hover:text-ink"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to roadmap
          </button>

          <button
            onClick={() => setStage('opening')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-medium bg-brand text-on-brand shadow-xl transition-all hover:scale-105"
          >
            Landing page
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
