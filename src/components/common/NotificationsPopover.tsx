import React, { useState } from 'react';
import { motion } from 'motion/react';
import { transitions } from '../../design-system/tokens';
import { AlertTriangle, Bell, CheckCheck, ExternalLink, Mail, RefreshCw } from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import { useAuth } from '../../context/AuthContext';
import { sendAlertEmailViaBrevo } from '../../services/api';

/** Stored notifications plus the active venture's live signals, without duplicates. */
export function useAlertFeed() {
  const { notifications, venture } = useVenture();
  return [
    ...notifications.map(n => ({
      id: n.id,
      headline: n.headline,
      category: n.category,
      severity: n.severity,
      relevanceImpact: n.relevanceImpact,
      suggestedAction: n.suggestedAction,
      sourceUrl: n.sourceUrl,
      isRead: n.isRead,
      businessName: n.businessName || venture.startupDetails.name,
      timestamp: n.createdAt?.slice(0, 10) || 'Today'
    })),
    ...(venture.signals || [])
      .filter(s => !notifications.some(n => n.headline === s.headline))
      .map(s => ({
        id: s.id,
        headline: s.headline,
        category: s.category,
        severity: s.severity || 'watch',
        relevanceImpact: s.relevanceImpact,
        suggestedAction: s.suggestedAction,
        sourceUrl: s.sourceUrl,
        isRead: Boolean(s.acknowledged),
        businessName: venture.startupDetails.name || 'Active Venture',
        timestamp: s.timestamp
      }))
  ];
}

export const NotificationsPopover: React.FC<{
  panelRef: React.RefObject<HTMLDivElement>;
  onOpenFeed: () => void;
}> = ({ panelRef, onOpenFeed }) => {
  const { venture, isScanningSignals, refreshLiveSignals, acknowledgeSignal, markNotificationRead } = useVenture();
  const { user } = useAuth();
  const alertFeed = useAlertFeed();
  const [emailStatus, setEmailStatus] = useState<string | null>(null);

  const markRead = (id: string) => {
    acknowledgeSignal(id);
    markNotificationRead(id);
  };

  const handleEmailDigest = async () => {
    if (!user?.email) return;
    const topAlert = alertFeed[0] || {
      severity: 'watch',
      category: 'Daily Risk Monitor',
      headline: `Live monitoring status for ${venture.startupDetails.name || 'Your Business'}`,
      relevanceImpact: 'Continuous monitoring is watching macro rates, competitors, and regulatory risks.',
      suggestedAction: 'Review live signals inside the Genesis Alerts view.'
    };
    setEmailStatus('Sending…');
    const res = await sendAlertEmailViaBrevo(user.email, venture.startupDetails.name || 'Your Business', topAlert);
    setEmailStatus(res.success ? 'Sent to your email' : res.error || "Couldn't send");
    setTimeout(() => setEmailStatus(null), 4000);
  };

  return (
    <motion.div
      ref={panelRef}
      role="dialog"
      aria-label="Business risk notifications"
      tabIndex={-1}
      {...transitions.popover}
      className="absolute right-0 mt-3 w-[calc(100vw-2rem)] max-w-[420px] max-h-[75vh] flex flex-col origin-top-right rounded-2xl bg-surface border border-ink/10 shadow-xl shadow-ink/10 overflow-hidden text-left z-50"
    >
      <div className="p-4 border-b border-ink/10 bg-canvas/70 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-ink flex items-center gap-2">
            <Bell className="w-4 h-4 text-brand" aria-hidden="true" />
            <span>Live business risk alerts</span>
          </h3>
          <p className="text-xs text-muted mt-0.5">Daily news & macro threats monitored live</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isScanningSignals}
            onClick={() => refreshLiveSignals(['Harmful Risk Factors', 'Daily News', 'Competitors', 'Macro & Loans'])}
            className="p-2 rounded-xl bg-brand/20 hover:bg-brand/30 text-brand transition-colors disabled:opacity-50"
            title="Scan live daily news now"
            aria-label={isScanningSignals ? 'Scanning live news' : 'Scan live daily news now'}
          >
            <RefreshCw className={`w-4 h-4 ${isScanningSignals ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => markNotificationRead()}
            className="p-2 rounded-xl bg-ink/5 hover:bg-ink/10 text-muted hover:text-ink transition-colors"
            title="Mark all read"
            aria-label="Mark all notifications read"
          >
            <CheckCheck className="w-4 h-4" />
          </button>
        </div>
      </div>

      <ul className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {alertFeed.length === 0 ? (
          <li className="p-6 text-center space-y-2">
            <AlertTriangle className="w-6 h-6 text-muted mx-auto" aria-hidden="true" />
            <p className="text-sm text-muted">No risk alerts yet. Run a scan to check today's news for this venture.</p>
            <button
              type="button"
              disabled={isScanningSignals}
              onClick={() => refreshLiveSignals()}
              className="min-h-[44px] px-4 py-2 rounded-full text-xs font-bold bg-brand text-on-brand"
            >
              {isScanningSignals ? 'Scanning daily news…' : 'Scan today’s risks'}
            </button>
          </li>
        ) : (
          alertFeed.map(item => (
            <li
              key={item.id}
              onClick={() => markRead(item.id)}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                item.isRead
                  ? 'bg-ink/[0.02] border-ink/10 opacity-75'
                  : item.severity === 'critical'
                  ? 'bg-negative/10 border-negative/35'
                  : 'bg-brand/10 border-brand/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span
                  className={`px-2 py-0.5 rounded-full font-bold  ${
                    item.severity === 'critical'
                      ? 'bg-negative/20 text-negative'
                      : item.severity === 'opportunity'
                      ? 'bg-positive/20 text-positive'
                      : 'bg-caution/20 text-caution'
                  }`}
                >
                  {item.severity === 'critical' ? 'Harmful risk' : item.category}
                </span>
                <span className="text-muted">{item.timestamp}</span>
              </div>

              <h4 className="text-sm font-bold text-ink leading-snug">
                {!item.isRead && <span className="sr-only">Unread: </span>}
                {item.headline}
              </h4>
              <p className="text-xs text-body leading-relaxed">
                <strong className="text-negative">Impact:</strong> {item.relevanceImpact}
              </p>
              <p className="text-xs text-positive leading-relaxed">
                <strong>Action:</strong> {item.suggestedAction}
              </p>

              <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                <span className="text-muted truncate max-w-[160px]">{item.businessName}</span>
                <div className="flex items-center gap-3">
                  {!item.isRead && (
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        markRead(item.id);
                      }}
                      className="text-body underline py-1"
                    >
                      Mark read
                    </button>
                  )}
                  {item.sourceUrl && /^https?:\/\//i.test(item.sourceUrl) && (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={e => e.stopPropagation()}
                      className="inline-flex items-center gap-1 text-brand hover:underline py-1"
                    >
                      <span>Source</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  )}
                </div>
              </div>
            </li>
          ))
        )}
      </ul>

      <div className="p-3 border-t border-ink/10 bg-canvas/70 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onOpenFeed}
          className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold bg-brand text-on-brand hover:opacity-90"
        >
          Open alert feed
        </button>
        {user?.email && (
          <button
            type="button"
            onClick={handleEmailDigest}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-ink/5 hover:bg-ink/10 text-ink border border-ink/10"
          >
            <Mail className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
            <span aria-live="polite">{emailStatus || 'Email me this alert'}</span>
          </button>
        )}
      </div>
    </motion.div>
  );
};
