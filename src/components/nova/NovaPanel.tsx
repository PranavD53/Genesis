import React, { useState, useEffect, useRef } from 'react';
import { X, Send, RefreshCw, Mic, Square } from 'lucide-react';
import { useDialog } from '../../hooks/useDialog';
import { useVenture } from '../../context/VentureContext';
import { useAuth } from '../../context/AuthContext';
import { queryNova, getNovaHistory, recordNovaMessage, adviseNova } from '../../services/api';
import { logAuditEvent } from '../../services/dataService';
import { ventureDisplayName } from '../../services/ventureName';
import {
  answerLocally,
  confirmationAnswer,
  describeAction,
  doneText,
  resolveAction,
  NOVA_OFFLINE_REPLY,
  type NovaWriteAction
} from '../../services/nova';
import {
  CHECK_IN_EVENT,
  STATUS_LABEL,
  STUCK_OFFLINE_ADVICE,
  checkInAnswer,
  checkInDue,
  checkInReply,
  checkInReview,
  dayKey,
  followUp,
  newCheckIn,
  syncCheckInReminder
} from '../../services/checkIn';
import { getServerStatus, serverStatusReady } from '../../services/serverStatus';
import { addEntry } from '../../services/money';
import { speakReply, toSpeech, transcribeSpeech, type SpokenReply } from '../../services/voice';
import { ApiError } from '../../services/http';
import { ChatMessageRenderer } from '../common/ChatMessageRenderer';
import { useAlertFeed } from '../common/NotificationsPopover';
import { useVoiceInput } from './useVoiceInput';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** A change Nova proposed, waiting on the founder's yes or no. */
interface PendingChange {
  action: NovaWriteAction;
  /** Language of the spoken request, so the result is spoken back in it. */
  lang: string | null;
}

const QUICK_PROMPTS = ['Take me to my plan', "List today's goals", 'How are the sales for today?', 'What needs my attention?'];

const NovaMark: React.FC<{ small?: boolean }> = ({ small }) => (
  <span
    aria-hidden="true"
    className={`${small ? 'w-7 h-7 text-sm' : 'w-9 h-9 text-base'} rounded-full bg-brand text-on-brand font-display font-semibold flex items-center justify-center shrink-0`}
  >
    N
  </span>
);

/**
 * Nova, the founder's assistant: answers from the venture's data, opens pages, asks the AI for the rest,
 * and listens and speaks through Sarvam AI. It changes the venture only after the founder says yes.
 */
export const NovaPanel: React.FC = () => {
  const {
    venture,
    setStage,
    addWeeklyGoal,
    toggleWeeklyGoal,
    toggleWeeklyMilestone,
    markNotificationRead,
    refreshLiveSignals,
    recordCheckIn,
    updateMoney
  } = useVenture();
  const { user } = useAuth();
  const alerts = useAlertFeed();
  const [isOpen, setIsOpen] = useState(false);
  // Non-modal panel: Escape closes it and focus returns to the launcher, but Tab may leave it.
  const panelRef = useDialog<HTMLDivElement>(isOpen, () => setIsOpen(false), { trapFocus: false });
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState<PendingChange | null>(null);
  const [voiceOn, setVoiceOn] = useState(() => Boolean(getServerStatus()?.voice));
  const [transcribing, setTranscribing] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');
  // The day's check-in: waiting for how it's going, or for what's blocking the founder.
  const [checkInStep, setCheckInStep] = useState<'status' | 'blocker' | null>(null);
  const [historyReady, setHistoryReady] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const ventureId = (venture as any)?.id || null;
  const ventureKey = ventureId || venture.startupDetails.name || 'default';
  const ventureName = ventureDisplayName(venture.startupDetails, 'your venture');
  const canTalk = voiceOn && Boolean(user);
  const busy = loading || transcribing;
  const due = checkInDue(venture.checkInPlan, venture.checkIns, clock);

  const greet = () =>
    setMessages([
      {
        role: 'assistant',
        content: `Hi, I'm Nova. I can take you anywhere in Genesis, list and update this week's goals, log sales and spending, read your alerts and answer questions about **${ventureName}**. I'll always ask before I change anything.\n\nTry "Take me to my plan".`
      }
    ]);

  // Each founder's conversation is private to their account and to the active venture.
  useEffect(() => {
    let active = true;
    // A change or check-in begun for another venture must never land on this one.
    setPending(null);
    setCheckInStep(null);
    setHistoryReady(false);
    if (!user?.id) {
      greet();
      setHistoryReady(true);
      return;
    }
    getNovaHistory(ventureId, user.id, ventureKey)
      .catch(() => [])
      .then(history => {
        if (!active) return;
        if (history.length > 0) {
          setMessages(history.map(h => ({ role: h.role, content: h.content })));
        } else {
          greet();
        }
        setHistoryReady(true);
      });
    return () => {
      active = false;
    };
  }, [user?.id, ventureId, venture.startupDetails.name]);

  useEffect(() => {
    let active = true;
    serverStatusReady.then(status => {
      if (active) setVoiceOn(Boolean(status?.voice));
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isOpen) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const stopSpeaking = () => {
    audioRef.current?.pause();
    audioRef.current = null;
  };

  const play = ({ audio, mimeType }: SpokenReply) => {
    if (!audio) return;
    stopSpeaking();
    const player = new Audio(`data:${mimeType};base64,${audio}`);
    audioRef.current = player;
    player.play().catch(() => {});
  };

  /** Shows Nova's reply. A spoken request also gets it aloud, in the founder's language. */
  const deliver = async (base: ChatMessage[], reply: string, lang: string | null) => {
    let shown = reply;
    if (lang) {
      try {
        const spoken = await speakReply(toSpeech(reply), lang);
        if (lang !== 'en-IN' && spoken.text) shown = spoken.text;
        play(spoken);
      } catch {
        setVoiceNote("Nova couldn't read this reply aloud.");
      }
    }
    setMessages([...base, { role: 'assistant', content: shown }]);
  };

  const perform = async (action: NovaWriteAction): Promise<string> => {
    switch (action.type) {
      case 'add_goal':
        addWeeklyGoal(action.title);
        break;
      case 'complete_goal':
        toggleWeeklyGoal(action.id);
        break;
      case 'complete_step':
        toggleWeeklyMilestone(action.id);
        break;
      case 'mark_alerts_read':
        markNotificationRead();
        break;
      case 'scan_alerts':
        if ((await refreshLiveSignals()).length === 0) return "The scan didn't turn up anything new.";
        break;
      case 'log_sale':
      case 'log_expense': {
        const { date, amount, accountId, note } = action;
        const kind = action.type === 'log_sale' ? 'sale' : 'expense';
        updateMoney(desk => addEntry(desk, { date, kind, amount, accountId, ...(note ? { note } : {}) }));
      }
    }
    return doneText(action);
  };

  /** Makes a change the founder said yes to, once it's checked against the venture as it is now. */
  const settle = async (proposed: NovaWriteAction, confirmed: boolean): Promise<string> => {
    // The goal may have been ticked off by hand since Nova asked.
    const action = confirmed ? resolveAction(proposed, venture, alerts) : null;
    const logging = proposed.type === 'log_sale' || proposed.type === 'log_expense';
    let outcome = !confirmed ? 'declined' : action ? 'done' : logging ? 'not_possible' : 'already_done';
    let reply = !confirmed
      ? "Okay, I won't do that."
      : logging
        ? "Nothing was logged: that account isn't on the Money desk any more, or the desk is full."
        : 'Nothing to change: that was already done.';
    if (action) {
      try {
        reply = await perform(action);
      } catch {
        outcome = 'failed';
        reply = "I couldn't make that change. Please try again.";
      }
    }
    // Free text (goal titles, notes) and amounts go only in the line's text, which the server stores encrypted.
    void logAuditEvent(
      user?.id,
      'nova_action',
      { type: proposed.type, outcome, ...('id' in proposed ? { id: proposed.id } : {}) },
      describeAction(proposed)
    );
    return reply;
  };

  const handleSend = async (textToSend?: string, lang: string | null = null) => {
    const query = (textToSend ?? input).trim().slice(0, 1000);
    if (!query || loading) return;
    voice.cancel(); // a typed message wins over a recording in progress
    stopSpeaking();
    setVoiceNote('');
    const base: ChatMessage[] = [...messages, { role: 'user', content: query }];
    setMessages(base);
    if (textToSend === undefined) setInput('');
    setLoading(true);

    // A proposed change runs only on a plain yes. Any other reply drops it unmade.
    const waiting = pending;
    const answer = waiting ? confirmationAnswer(query) : null;
    setPending(null);
    try {
      if (waiting && answer) {
        recordNovaMessage(venture, 'user', query, user?.id);
        const reply = await settle(waiting.action, answer === 'yes');
        recordNovaMessage(venture, 'assistant', reply, user?.id);
        await deliver(base, reply, lang ?? waiting.lang);
        return;
      }
      if (waiting) {
        void logAuditEvent(user?.id, 'nova_action', { type: waiting.action.type, outcome: 'dropped' }, describeAction(waiting.action));
      }

      // The day's check-in: first how it's going, then, when stuck, what's in the way.
      const status = checkInStep === 'status' ? checkInAnswer(query) : null;
      if (status) {
        const now = new Date();
        recordCheckIn(newCheckIn(status, venture, now));
        const plan = venture.checkInPlan;
        // Checked in, so today's email reminder is no longer needed.
        if (user && plan?.enabled && plan.email) syncCheckInReminder(venture, plan, true).catch(() => {});
        setCheckInStep(status === 'stuck' ? 'blocker' : null);
        const reply = checkInReply(status, venture, now);
        recordNovaMessage(venture, 'user', query, user?.id);
        recordNovaMessage(venture, 'assistant', reply, user?.id);
        await deliver(base, reply, lang);
        return;
      }
      if (checkInStep === 'blocker') {
        setCheckInStep(null);
        // A plain command ("Take me to my plan") is answered as usual instead.
        if (!answerLocally(query, venture, alerts)) {
          const now = new Date();
          recordCheckIn(newCheckIn('stuck', venture, now, query));
          const advice = await adviseNova(query, venture, messages, user?.id, alerts);
          if (advice.action && advice.action.type !== 'navigate') setPending({ action: advice.action, lang });
          const reply = `${advice.reply === NOVA_OFFLINE_REPLY ? STUCK_OFFLINE_ADVICE : advice.reply}\n\n${followUp(venture, now)}`;
          recordNovaMessage(venture, 'assistant', reply, user?.id);
          await deliver(base, reply, lang);
          return;
        }
      }

      const result = await queryNova(query, venture, messages, user?.id, alerts);
      if (result.action?.type === 'navigate') {
        setStage(result.action.page);
        void logAuditEvent(user?.id, 'nova_navigate', { page: result.action.page });
        // On phones the panel covers the page, so step aside once it has opened.
        if (window.matchMedia?.('(max-width: 639px)').matches) setIsOpen(false);
      } else if (result.action) {
        setPending({ action: result.action, lang });
      }
      await deliver(base, result.reply, lang);
    } catch {
      setMessages([...base, { role: 'assistant', content: 'Something went wrong on my side. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };
  // The recording finishes after a render or two, so it must reach the latest handleSend.
  const sendRef = useRef(handleSend);
  sendRef.current = handleSend;

  /** Sarvam transcribes the recording (in English, whatever language was spoken) and it goes in as a message. */
  const hear = async (recording: Blob) => {
    setTranscribing(true);
    const heard = await transcribeSpeech(recording).catch((err: unknown) => {
      setVoiceNote(
        err instanceof ApiError && err.status === 429
          ? "You've used voice a lot this hour. Type to Nova for now."
          : "I couldn't make out that recording. Try again, or type instead."
      );
      return null;
    });
    setTranscribing(false);
    if (!heard) return;
    if (heard.text) await sendRef.current(heard.text, heard.language);
    else setVoiceNote("I didn't catch that. Tap the mic and try again.");
  };

  const voice = useVoiceInput(recording => void hear(recording), setVoiceNote);

  const startListening = () => {
    stopSpeaking();
    setVoiceNote('');
    void voice.start();
  };
  const toggleMic = () => (voice.listening ? voice.stop() : startListening());

  // Closing Nova silences it and drops a recording in progress.
  useEffect(() => {
    if (isOpen) return;
    stopSpeaking();
    voice.cancel();
  }, [isOpen]);
  useEffect(() => () => stopSpeaking(), []);

  // Alt+N opens Nova and starts or stops talking, from anywhere in the app.
  const shortcutRef = useRef(() => {});
  shortcutRef.current = () => {
    setIsOpen(true);
    if (!canTalk) return;
    if (voice.listening) voice.stop();
    else if (!busy) startListening();
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.code !== 'KeyN') return;
      const target = e.target instanceof Element ? e.target : null;
      // Option+N types ñ on a Mac, so leave it to text fields outside Nova.
      if (target?.closest('input, textarea, [contenteditable="true"]') && !target.closest('#nova-panel')) return;
      e.preventDefault();
      shortcutRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /** Opens Nova with today's review and asks how it's going. */
  const startCheckIn = () => {
    if (busy) return;
    if (pending) {
      void logAuditEvent(user?.id, 'nova_action', { type: pending.action.type, outcome: 'dropped' }, describeAction(pending.action));
    }
    setPending(null);
    const review = checkInReview(venture, alerts, new Date());
    recordNovaMessage(venture, 'assistant', review, user?.id);
    setMessages(prev => [...prev, { role: 'assistant', content: review }]);
    setCheckInStep('status');
    setIsOpen(true);
  };
  const checkInRef = useRef(startCheckIn);
  checkInRef.current = startCheckIn;

  // "Check in now" on the Operating OS page.
  useEffect(() => {
    const onCheckIn = () => checkInRef.current();
    window.addEventListener(CHECK_IN_EVENT, onCheckIn);
    return () => window.removeEventListener(CHECK_IN_EVENT, onCheckIn);
  }, []);

  // A check-in can fall due while the app is open.
  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // At check-in time Nova opens once with the day's review. Closed unanswered, the launcher keeps a dot.
  useEffect(() => {
    if (!due || !historyReady || busy || pending || checkInStep) return;
    const key = `genesis_checkin_opened_${ventureKey}`;
    if (localStorage.getItem(key) === dayKey(clock)) return;
    localStorage.setItem(key, dayKey(clock));
    startCheckIn();
  }, [due, historyReady, clock, ventureKey]);

  const statusText = voice.listening
    ? "Listening. Pause when you're done, or tap stop."
    : transcribing
      ? 'Transcribing what you said…'
      : voiceNote;

  return (
    <>
      <button
        type="button"
        onClick={() => (!isOpen && due && !checkInStep ? startCheckIn() : setIsOpen(open => !open))}
        aria-expanded={isOpen}
        aria-controls="nova-panel"
        aria-keyshortcuts="Alt+N"
        title="Nova (Alt+N)"
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 pl-2 pr-4 py-2 rounded-full bg-surface border border-ink/15 shadow-lg shadow-ink/10 text-sm font-semibold text-ink hover:border-brand/50 transition-colors print:hidden"
      >
        <NovaMark small />
        Nova
        {due && (
          <>
            <span className="w-2 h-2 rounded-full bg-caution" aria-hidden="true" />
            <span className="sr-only">, check-in ready</span>
          </>
        )}
      </button>

      {isOpen && (
        <div
          ref={panelRef}
          id="nova-panel"
          role="dialog"
          aria-label="Nova"
          tabIndex={-1}
          className="fixed inset-0 sm:inset-auto sm:bottom-20 sm:right-6 z-50 w-full sm:w-[440px] h-[100dvh] sm:h-[600px] sm:max-h-[82vh] flex flex-col sm:rounded-2xl bg-surface border border-ink/10 shadow-lg shadow-ink/10 overflow-hidden text-left print:hidden"
        >
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-ink/10">
            <div className="flex items-center gap-3 min-w-0">
              <NovaMark />
              <div className="min-w-0">
                <h2 className="font-display text-lg font-medium text-ink leading-tight">Nova</h2>
                <p className="text-xs text-muted truncate">Assistant for {ventureName}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close Nova"
              className="p-2 rounded-lg text-muted hover:text-ink hover:bg-ink/5 transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div role="log" aria-live="polite" aria-label="Conversation with Nova" className="flex-1 overflow-y-auto p-4 space-y-4 text-sm">
            {messages.map((msg, idx) =>
              msg.role === 'user' ? (
                <div key={idx} className="flex justify-end">
                  <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-br-md bg-brand text-on-brand">
                    <ChatMessageRenderer content={msg.content} isUser />
                  </div>
                </div>
              ) : (
                <div key={idx} className="flex gap-2.5">
                  <NovaMark small />
                  <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-tl-md bg-canvas border border-ink/10 text-ink leading-relaxed">
                    <ChatMessageRenderer content={msg.content} isUser={false} />
                  </div>
                </div>
              )
            )}
            {pending && !busy && (
              <div className="flex gap-2 ml-[38px]">
                <button
                  type="button"
                  onClick={() => handleSend('Yes')}
                  className="px-3.5 py-1.5 rounded-lg bg-brand text-on-brand text-xs font-semibold hover:bg-brand-hover transition-colors"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => handleSend('No')}
                  className="px-3.5 py-1.5 rounded-lg border border-ink/15 text-xs font-semibold text-body hover:text-ink hover:border-ink/30 transition-colors"
                >
                  Cancel
                </button>
              </div>
            )}
            {checkInStep === 'status' && !pending && !busy && (
              <div className="flex flex-wrap gap-2 ml-[38px]">
                {(['on_track', 'behind', 'stuck'] as const).map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleSend(STATUS_LABEL[s])}
                    className="px-3.5 py-1.5 rounded-lg border border-ink/15 text-xs font-semibold text-body hover:text-ink hover:border-brand/50 transition-colors"
                  >
                    {STATUS_LABEL[s]}
                  </button>
                ))}
              </div>
            )}
            {loading && (
              <p className="flex items-center gap-2 text-muted">
                <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                Nova is thinking…
              </p>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="px-4 py-2.5 border-t border-ink/10 flex gap-2 overflow-x-auto scrollbar-none">
            {QUICK_PROMPTS.map(prompt => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleSend(prompt)}
                disabled={busy}
                className="whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium text-body border border-ink/15 hover:border-brand/50 hover:text-ink disabled:opacity-50 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={e => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 border-t border-ink/10"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                maxLength={1000}
                placeholder={voice.listening ? 'Listening…' : 'Ask Nova, or say where to go'}
                aria-label="Message Nova"
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg bg-canvas border border-ink/15 text-sm text-ink placeholder:text-faint focus:outline-none focus:border-brand"
              />
              {canTalk && (
                <button
                  type="button"
                  onClick={toggleMic}
                  disabled={busy}
                  aria-pressed={voice.listening}
                  aria-keyshortcuts="Alt+N"
                  aria-label="Talk to Nova"
                  title="Talk to Nova (Alt+N)"
                  className={`p-2.5 rounded-lg border transition-colors disabled:opacity-40 ${
                    voice.listening
                      ? 'bg-brand text-on-brand border-brand ring-4 ring-brand/20'
                      : 'border-ink/15 text-body hover:text-ink hover:border-brand/50'
                  }`}
                >
                  {voice.listening ? <Square className="w-4 h-4" aria-hidden="true" /> : <Mic className="w-4 h-4" aria-hidden="true" />}
                </button>
              )}
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label="Send message"
                className="p-2.5 rounded-lg bg-brand text-on-brand hover:bg-brand-hover disabled:opacity-40 transition-colors"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p role="status" className={statusText ? 'mt-2 text-xs text-muted' : 'sr-only'}>
              {statusText}
            </p>
            {canTalk && !statusText && (
              <p className="mt-2 text-xs text-faint">
                Tap the mic or press Alt+N to talk. Sarvam AI transcribes your voice; Genesis keeps no recordings.
              </p>
            )}
          </form>
        </div>
      )}
    </>
  );
};
