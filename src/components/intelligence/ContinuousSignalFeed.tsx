import React, { useState, useEffect } from 'react';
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
  Eye,
  Check
} from 'lucide-react';

const WATCH_TOPICS = [
  'Competitor Pricing & Launches',
  'Startup Loans, VCs & Grants',
  'Customer Demand & Macro Shifts',
  'Regulations & Licensing'
];

export const ContinuousSignalFeed: React.FC = () => {
  const { venture, setStage, refreshLiveSignals, acknowledgeSignal, isScanningSignals } = useVenture();
  const { user } = useAuth();
  const signals = venture.signals || [];

  const [watchedTopics, setWatchedTopics] = useState<string[]>([
    'Competitor Pricing & Launches',
    'Startup Loans, VCs & Grants'
  ]);
  const [autoMonitorEnabled, setAutoMonitorEnabled] = useState(false);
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

  // Optional live background polling while staying on Continuous Monitoring
  useEffect(() => {
    if (!autoMonitorEnabled) return;
    const interval = setInterval(() => {
      refreshLiveSignals(watchedTopics).then(() => {
        setLastScanned(new Date().toLocaleTimeString());
      });
    }, 60000);
    return () => clearInterval(interval);
  }, [autoMonitorEnabled, watchedTopics]);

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
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-20 px-4 sm:px-6 bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] transition-colors duration-300">
      <div className="w-full max-w-5xl mx-auto space-y-8 text-left">
        {/* Navigation & Stage Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/10 dark:border-white/10 light:border-[#E6D9C4] pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] block">
                CONTINUOUS MONITORING & ALERT ENGINE
              </span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-[#B8A7FF] text-[#050505]">
                  {unreadCount} Active Alerts
                </span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
              Live Market, Competitor & Risk Alerts
            </h1>
          </div>

          <button
            onClick={() => setStage('roadmap')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-mono font-medium bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] hover:text-[#F5F5F5] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Roadmap
          </button>
        </div>

        {/* Monitoring Control Panel */}
        <GlassPanel padding="large" className="border-[#B8A7FF]/30 dark:border-[#B8A7FF]/30 light:border-[#D6AA35]/30 space-y-4 font-mono">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                <Bell className="w-4 h-4 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]" />
                <span>WATCHLIST TRIGGERS & LIVE WEB SCANNER</span>
              </div>
              <p className="text-sm text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A]">
                {searchActive
                  ? `Connected to live web radar (${searchProvider.toUpperCase()} + AI Impact Evaluator). Last scan: ${lastScanned}`
                  : `AI radar active for ${venture.startupDetails.industry || 'your venture'}. Last scan: ${lastScanned}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setAutoMonitorEnabled(!autoMonitorEnabled)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-bold border transition-all ${
                  autoMonitorEnabled
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                    : 'bg-white/5 border-white/15 text-[#A7A7AD] hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                {autoMonitorEnabled ? 'Auto-Watch: ON (60s)' : 'Enable Auto-Watch'}
              </button>

              <button
                type="button"
                onClick={handleScanNow}
                disabled={isScanningSignals}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-bold uppercase bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] shadow-lg hover:scale-105 transition-all disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isScanningSignals ? 'animate-spin' : ''}`} />
                {isScanningSignals ? 'Scanning Live Web...' : 'Scan Live Signals Now'}
              </button>
            </div>
          </div>

          {/* Topic Filters */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
            {WATCH_TOPICS.map(topic => {
              const active = watchedTopics.includes(topic);
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => toggleTopic(topic)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-[#B8A7FF]/20 border-[#B8A7FF]/50 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15]'
                      : 'bg-white/5 border-white/10 text-[#A7A7AD]'
                  }`}
                >
                  {active ? '✓ ' : '+ '}
                  {topic}
                </button>
              );
            })}
          </div>

          {emailStatus && (
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-[#B8A7FF]">
              {emailStatus}
            </div>
          )}
        </GlassPanel>

        {/* Signal & Alert Items List */}
        <div className="space-y-4">
          {signals.length === 0 ? (
            <GlassPanel padding="large" className="text-center font-mono space-y-3">
              <p className="text-sm text-[#A7A7AD]">
                No alerts recorded yet. Click “Scan Live Signals Now” to sweep competitor moves, loan programs, and market shifts.
              </p>
            </GlassPanel>
          ) : (
            signals.map(sig => {
              const sev = sig.severity || 'watch';
              const badgeStyles =
                sev === 'critical'
                  ? 'bg-red-500/15 text-red-400 border-red-500/30'
                  : sev === 'opportunity'
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : 'bg-[#B8A7FF]/15 text-[#B8A7FF] border-[#B8A7FF]/30';

              return (
                <GlassPanel
                  key={sig.id}
                  padding="large"
                  hoverEffect
                  className={`space-y-4 font-mono transition-opacity ${sig.acknowledged ? 'opacity-65' : ''}`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 dark:border-white/10 light:border-[#E6D9C4] pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase border ${badgeStyles}`}
                      >
                        {sev === 'critical' ? (
                          <AlertTriangle className="w-3 h-3" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        {sev}
                      </span>
                      <span className="text-sm font-bold uppercase tracking-wider text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
                        {sig.category}
                      </span>
                      <span className="text-[#74747B] text-sm">•</span>
                      <span className="text-sm text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
                        {sig.timestamp}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {sig.sourceUrl && sig.sourceUrl.startsWith('http') && (
                        <a
                          href={sig.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs text-[#B8A7FF] hover:underline"
                        >
                          Source <ExternalLink className="w-3 h-3" />
                        </a>
                      )}

                      {brevoActive && (
                        <button
                          type="button"
                          onClick={() => handleEmailAlert(sig)}
                          disabled={sendingId === sig.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]"
                          title="Send this alert to your email via Brevo"
                        >
                          <Mail className="w-3 h-3 text-[#B8A7FF]" />
                          {sendingId === sig.id ? 'Sending...' : 'Email Alert'}
                        </button>
                      )}

                      {!sig.acknowledged && (
                        <button
                          type="button"
                          onClick={() => acknowledgeSignal(sig.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-400 hover:bg-emerald-500/25"
                        >
                          <Check className="w-3 h-3" />
                          Mark Reviewed
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="text-base font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                    {sig.headline}
                  </h3>

                  <div className="p-3.5 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-[#B8A7FF]/30 dark:border-[#B8A7FF]/30 light:border-[#D6AA35]/30">
                    <span className="text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] block font-bold text-sm mb-1 uppercase tracking-wider">
                      Venture Impact Assessment
                    </span>
                    <p className="text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] leading-relaxed">
                      {sig.relevanceImpact}
                    </p>
                  </div>

                  <div className="pt-1 flex items-center gap-2 text-sm text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Recommended Action: {sig.suggestedAction}</span>
                  </div>
                </GlassPanel>
              );
            })
          )}
        </div>

        {/* Bottom Navigation */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-between items-stretch sm:items-center pt-8 border-t border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
          <button
            onClick={() => setStage('roadmap')}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-mono font-medium text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] hover:text-[#F5F5F5]"
          >
            <ArrowLeft className="w-4 h-4" />
            RETURN TO ROADMAP
          </button>

          <button
            onClick={() => setStage('opening')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-mono font-medium tracking-wider uppercase bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] dark:text-[#050505] light:text-[#304B32] shadow-xl transition-all hover:scale-105"
          >
            LANDING PAGE
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
