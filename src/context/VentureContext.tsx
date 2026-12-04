import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  VentureState,
  VentureEvolutionStage,
  StartupDetails,
  ProblemDetails,
  SolutionDetails,
  TargetCustomerDetails,
  IntakeChatMessage,
  IntakeTurnResponse,
  VentureOperatingMetrics,
  VentureSignal,
  CheckInPlan,
  CheckInRecord,
  MoneyDesk
} from '../types/venture';
import { initialMockVentureState, emptyVentureState } from '../data/mockVentureData';
import {
  submitVentureInput,
  refineVentureField,
  conductConversationalIntake,
  scanLiveSignalsWithAI,
  saveVentureToSupabase,
  fetchUserVentures,
  saveNotificationToSupabase,
  fetchUserNotifications,
  markNotificationReadSupabase,
  migrateLocalDataToSupabase
} from '../services/api';
import { StoredNotification } from '../services/dataService';
import { useAuth } from './AuthContext';
import { toast } from '../services/toast';
import { track } from '../services/metrics';
import { EMPTY_DESK, applyRepeats, mergeRazorpay, type MoneyEvent } from '../services/money';
import { addCashAlert, fetchFindings, mergeFindings, mergeSignals, setWatch, type MonitorStatus } from '../services/monitor';
import { addExpiryAlerts, listDocuments, type VaultDocument } from '../services/vault';
import { apiFetch } from '../services/http';

interface VentureContextType {
  venture: VentureState;
  businesses: VentureState[];
  activeBusinessId: string | null;
  notifications: StoredNotification[];
  unreadNotificationCount: number;
  currentStage: VentureEvolutionStage;
  isProcessing: boolean;
  isExtracting: boolean;
  isScanningSignals: boolean;
  /** True once this user's saved ventures have been fetched from the server (or that failed). */
  venturesSynced: boolean;
  intakeMessages: IntakeChatMessage[];
  intakeReadiness: {
    score: number;
    isReady: boolean;
    capturedHighlights: string[];
    missingSummary: string[];
  };
  setStage: (stage: VentureEvolutionStage) => void;
  switchBusiness: (businessId: string, targetStage?: VentureEvolutionStage) => void;
  createNewBusiness: () => void;
  updateStartupDetails: (details: Partial<StartupDetails>) => void;
  updateProblem: (problem: Partial<ProblemDetails>) => void;
  updateSolution: (solution: Partial<SolutionDetails>) => void;
  updateTargetCustomers: (customers: Partial<TargetCustomerDetails>) => void;
  sendIntakePrompt: (userPrompt: string) => Promise<IntakeTurnResponse>;
  submitInitialFlow: () => Promise<void>;
  /** Abandons the venture build in progress and returns to the intake chat. */
  cancelGeneration: () => void;
  refineContext: (fieldName: string, newValue: string) => Promise<void>;
  /** Earlier versions of the active venture, most recent first (kept for this session). */
  versionHistory: Array<{ label: string; savedAt: string }>;
  /** Restores the version at `index` in versionHistory (0 = undo the last change). */
  restoreVersion: (index?: number) => void;
  refreshLiveSignals: (watchedTopics?: string[]) => Promise<VentureSignal[]>;
  /** The server's daily check of the open venture; null while unknown, or when signed out. */
  monitorStatus: MonitorStatus | null;
  /** Turns the open venture's daily check on or off. */
  setMonitoring: (on: boolean) => void;
  /** Adds alerts for the open venture's documents that expire soon. */
  addDocumentAlerts: (documents: VaultDocument[]) => void;
  acknowledgeSignal: (signalId: string) => void;
  markNotificationRead: (notificationId?: string) => void;
  toggleResourceAccount: (accountId: string) => void;
  toggleWeeklyMilestone: (milestoneId: string) => void;
  updateOperatingMetrics: (patch: Partial<VentureOperatingMetrics>) => void;
  toggleWeeklyGoal: (goalId: string) => void;
  addWeeklyGoal: (title: string) => void;
  /** Saves when Nova checks in with the founder. */
  setCheckInPlan: (plan: CheckInPlan) => void;
  /** Saves today's check-in. One per day: answering again replaces it. */
  recordCheckIn: (record: CheckInRecord) => void;
  /** Changes the money desk; `update` gets the desk as it is now, so quick changes don't undo each other. */
  updateMoney: (update: (desk: MoneyDesk) => MoneyDesk) => void;
  bookExpertSession: (booking: { expertId: string; expertName: string; specialty: string; topic: string }) => void;
  resetVenture: (targetStage?: VentureEvolutionStage) => void;
  loadDemoVenture: () => void;
}

const INITIAL_INTAKE_MESSAGE: IntakeChatMessage = {
  id: 'intake-welcome',
  role: 'assistant',
  content:
    'How can I help build your business? Describe your idea in a single prompt—no forms or checkboxes needed. I will extract what you share and ask any follow-up details required to map your full Venture Operating System.'
};

/** The key a venture's server-side data (daily checks, documents) is kept under: its cloud id, or its name before that. */
export function getBusinessId(v: VentureState): string {
  return (v as any).id || v.startupDetails.name || 'default';
}

function saveLocalBusinesses(userId: string, list: VentureState[]): void {
  try {
    localStorage.setItem(`genesis_user_businesses_${userId}`, JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}

function loadLocalBusinesses(userId: string): VentureState[] {
  try {
    const raw = localStorage.getItem(`genesis_user_businesses_${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// ---- Intake drafts: the idea chat is saved as you go, so a refresh or closed tab doesn't lose it.
interface IntakeDraft {
  messages: IntakeChatMessage[];
  startupDetails: StartupDetails;
  problem: ProblemDetails;
  solution: SolutionDetails;
  targetCustomers: TargetCustomerDetails;
  readiness: { score: number; isReady: boolean; capturedHighlights: string[]; missingSummary: string[] };
  savedAt: string;
}
const draftKey = (userId?: string) => `genesis_intake_draft_${userId || 'anon'}`;

function readDraft(userId?: string): IntakeDraft | null {
  try {
    const d = JSON.parse(localStorage.getItem(draftKey(userId)) || 'null');
    return d && Array.isArray(d.messages) && d.messages.length > 1 ? d : null;
  } catch {
    return null;
  }
}

function clearDraft(userId?: string): void {
  try {
    localStorage.removeItem(draftKey(userId));
  } catch {
    // ignore
  }
}

const VentureContext = createContext<VentureContextType | undefined>(undefined);

export const VentureProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [businesses, setBusinesses] = useState<VentureState[]>([]);
  const [activeBusinessId, setActiveBusinessId] = useState<string | null>(null);
  const [venture, setVenture] = useState<VentureState>(emptyVentureState);
  const [notifications, setNotifications] = useState<StoredNotification[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [isScanningSignals, setIsScanningSignals] = useState<boolean>(false);
  const [venturesSynced, setVenturesSynced] = useState<boolean>(false);
  const generationRef = useRef(0);
  const scanFailedRef = useRef(false);
  // Snapshots taken before each AI refinement, per venture, newest first.
  const [history, setHistory] = useState<Record<string, Array<{ label: string; savedAt: string; venture: VentureState }>>>({});


  const [intakeMessages, setIntakeMessages] = useState<IntakeChatMessage[]>([INITIAL_INTAKE_MESSAGE]);
  const [intakeReadiness, setIntakeReadiness] = useState<{
    score: number;
    isReady: boolean;
    capturedHighlights: string[];
    missingSummary: string[];
  }>({
    score: 0,
    isReady: false,
    capturedHighlights: [],
    missingSummary: ['Core Idea', 'Location', 'Budget', 'Target Customer']
  });

  // Save the intake chat while it's in progress.
  useEffect(() => {
    if (venture.currentStage !== 'input-1' || intakeMessages.length <= 1) return;
    const timer = setTimeout(() => {
      const draft: IntakeDraft = {
        messages: intakeMessages,
        startupDetails: venture.startupDetails,
        problem: venture.problem,
        solution: venture.solution,
        targetCustomers: venture.targetCustomers,
        readiness: intakeReadiness,
        savedAt: new Date().toISOString()
      };
      try {
        localStorage.setItem(draftKey(user?.id), JSON.stringify(draft));
      } catch {
        // ignore quota errors
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [intakeMessages, intakeReadiness, venture.currentStage, venture.startupDetails, venture.problem, venture.solution, venture.targetCustomers, user?.id]);

  // Opening a fresh intake: offer the unfinished one back.
  useEffect(() => {
    if (venture.currentStage !== 'input-1' || intakeMessages.length > 1) return;
    const draft = readDraft(user?.id);
    if (!draft) return;
    setIntakeMessages(draft.messages);
    setIntakeReadiness(draft.readiness);
    setVenture(prev => ({
      ...prev,
      startupDetails: draft.startupDetails,
      problem: draft.problem,
      solution: draft.solution,
      targetCustomers: draft.targetCustomers
    }));
    toast.info('Picked up where you left off with your idea.', {
      action: { label: 'Start fresh', onClick: () => startFreshRef.current() }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [venture.currentStage, user?.id]);

  // Load distinct per-user businesses & notifications when authenticated user changes
  useEffect(() => {
    setVenturesSynced(false);
    if (!user?.id) {
      setBusinesses([]);
      setActiveBusinessId(null);
      setNotifications([]);
      setIntakeMessages([INITIAL_INTAKE_MESSAGE]);
      setVenture({ ...emptyVentureState, currentStage: 'opening' });
      return;
    }

    const userId = user.id;
    const localList = loadLocalBusinesses(userId);
    setBusinesses(localList);

    if (localList.length > 0 && venture.currentStage === 'opening' && !venture.businessDNA?.isConstructed) {
      const latest = localList[0];
      setActiveBusinessId(getBusinessId(latest));
    }

    let cancelled = false;
    // Upload browser-only ventures first (this rewrites their ids), then merge with the cloud copy.
    migrateLocalDataToSupabase(userId)
      .catch(() => false)
      .then(() => fetchUserVentures(userId))
      .then(remoteList => {
        if (cancelled || remoteList.length === 0) return;
        const latestLocal = loadLocalBusinesses(userId);
        const mergedMap = new Map<string, VentureState>();
        remoteList.forEach(item => mergedMap.set(getBusinessId(item), item));
        latestLocal.forEach(item => {
          const bid = getBusinessId(item);
          if (!mergedMap.has(bid)) mergedMap.set(bid, item);
        });
        const merged = Array.from(mergedMap.values());
        setBusinesses(merged);
        saveLocalBusinesses(userId, merged);
      })
      .finally(() => {
        if (!cancelled) setVenturesSynced(true);
      });

    // Load per-user notifications
    fetchUserNotifications(userId).then(items => {
      if (!cancelled) setNotifications(items);
    });

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // ---- Cloud persistence: every change to a constructed venture is saved (debounced, serialised per venture).
  const businessesRef = useRef<VentureState[]>(businesses);
  useEffect(() => {
    businessesRef.current = businesses;
  }, [businesses]);
  const saveTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const saveChains = useRef(new Map<string, Promise<void>>());

  const adoptVentureId = (oldId: string, newId: string, userId: string) => {
    const rename = (b: VentureState) => (getBusinessId(b) === oldId ? ({ ...b, id: newId } as VentureState) : b);
    setVenture(prev => rename(prev));
    setActiveBusinessId(prev => (prev === oldId ? newId : prev));
    setBusinesses(prev => {
      const next = prev.map(rename);
      saveLocalBusinesses(userId, next);
      return next;
    });
  };

  const schedulePersist = (businessId: string) => {
    const userId = user?.id;
    if (!userId) return;
    const timers = saveTimers.current;
    const existingTimer = timers.get(businessId);
    if (existingTimer) clearTimeout(existingTimer);
    timers.set(
      businessId,
      setTimeout(() => {
        timers.delete(businessId);
        const previous = saveChains.current.get(businessId) || Promise.resolve();
        const run = previous.then(async () => {
          const latest = businessesRef.current.find(b => getBusinessId(b) === businessId);
          if (!latest) return;
          const savedId = await saveVentureToSupabase(latest, userId);
          if (savedId && savedId !== (latest as any).id) adoptVentureId(businessId, savedId, userId);
        });
        saveChains.current.set(businessId, run.catch(() => {}));
      }, 1200)
    );
  };

  useEffect(() => {
    const timers = saveTimers.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  // Keep businesses array & user storage in sync whenever active constructed venture updates
  const syncActiveVentureUpdate = (nextVenture: VentureState) => {
    setVenture(nextVenture);

    if (!user?.id || !nextVenture.businessDNA?.isConstructed) return;
    const bid = getBusinessId(nextVenture);
    setActiveBusinessId(bid);

    setBusinesses(prev => {
      const idx = prev.findIndex(b => getBusinessId(b) === bid);
      const updatedList =
        idx >= 0
          ? prev.map((b, i) => (i === idx ? nextVenture : b))
          : [nextVenture, ...prev];
      saveLocalBusinesses(user.id, updatedList);
      return updatedList;
    });
    schedulePersist(bid);
  };

  const setStage = (stage: VentureEvolutionStage) => {
    setVenture(prev => ({ ...prev, currentStage: stage }));
  };

  const switchBusiness = (businessId: string, targetStage: VentureEvolutionStage = 'overview') => {
    const found = businesses.find(b => getBusinessId(b) === businessId);
    if (!found) return;
    setActiveBusinessId(businessId);
    setVenture({
      ...found,
      currentStage: targetStage
    });
  };

  const startFresh = () => {
    clearDraft(user?.id);
    setIntakeMessages([INITIAL_INTAKE_MESSAGE]);
    setIntakeReadiness({
      score: 0,
      isReady: false,
      capturedHighlights: [],
      missingSummary: ['Core Idea', 'Location', 'Budget', 'Target Customer']
    });
    setVenture(prev => ({ ...emptyVentureState, currentStage: prev.currentStage }));
  };
  const startFreshRef = useRef(startFresh);
  startFreshRef.current = startFresh;

  const createNewBusiness = () => {
    setActiveBusinessId(null);
    setIntakeMessages([INITIAL_INTAKE_MESSAGE]);
    setIntakeReadiness({
      score: 0,
      isReady: false,
      capturedHighlights: [],
      missingSummary: ['Core Idea', 'Location', 'Budget', 'Target Customer']
    });
    setVenture({
      ...emptyVentureState,
      currentStage: 'input-1'
    });
  };

  const updateStartupDetails = (details: Partial<StartupDetails>) => {
    setVenture(prev => ({
      ...prev,
      startupDetails: { ...prev.startupDetails, ...details }
    }));
  };

  const updateProblem = (problem: Partial<ProblemDetails>) => {
    setVenture(prev => ({
      ...prev,
      problem: { ...prev.problem, ...problem }
    }));
  };

  const updateSolution = (solution: Partial<SolutionDetails>) => {
    setVenture(prev => ({
      ...prev,
      solution: { ...prev.solution, ...solution }
    }));
  };

  const updateTargetCustomers = (customers: Partial<TargetCustomerDetails>) => {
    setVenture(prev => ({
      ...prev,
      targetCustomers: { ...prev.targetCustomers, ...customers }
    }));
  };

  const sendIntakePrompt = async (userPrompt: string): Promise<IntakeTurnResponse> => {
    const userMsg: IntakeChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: userPrompt.trim()
    };
    const nextHistory = [...intakeMessages, userMsg];
    setIntakeMessages(nextHistory);
    setIsExtracting(true);

    try {
      const turn = await conductConversationalIntake(nextHistory, {
        startupDetails: venture.startupDetails,
        problem: venture.problem,
        solution: venture.solution,
        targetCustomers: venture.targetCustomers
      });

      const mergedStartup: StartupDetails = {
        ...venture.startupDetails,
        ...Object.fromEntries(
          Object.entries(turn.extracted?.startupDetails || {}).filter(([, v]) => v !== undefined && v !== '')
        )
      };
      const mergedProblem: ProblemDetails = {
        ...venture.problem,
        ...Object.fromEntries(
          Object.entries(turn.extracted?.problem || {}).filter(([, v]) => v !== undefined && v !== '')
        )
      };
      const mergedSolution: SolutionDetails = {
        ...venture.solution,
        ...Object.fromEntries(
          Object.entries(turn.extracted?.solution || {}).filter(([, v]) => v !== undefined && v !== '')
        )
      };
      const mergedCustomers: TargetCustomerDetails = {
        ...venture.targetCustomers,
        ...Object.fromEntries(
          Object.entries(turn.extracted?.targetCustomers || {}).filter(([, v]) => v !== undefined && v !== '')
        )
      };

      setVenture(prev => ({
        ...prev,
        startupDetails: mergedStartup,
        problem: mergedProblem,
        solution: mergedSolution,
        targetCustomers: mergedCustomers
      }));

      setIntakeMessages(prev => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: turn.assistantReply
        }
      ]);

      setIntakeReadiness({
        score: turn.readinessScore,
        isReady: turn.isReadyToBuild,
        capturedHighlights: turn.capturedHighlights,
        missingSummary: turn.missingSummary
      });

      return turn;
    } finally {
      setIsExtracting(false);
    }
  };

  const pushSignalsToNotifications = async (
    targetVenture: VentureState,
    newSignals: VentureSignal[]
  ) => {
    if (!user?.id || newSignals.length === 0) return;
    const bid = getBusinessId(targetVenture);
    const bName = targetVenture.startupDetails.name || 'Your Business';

    for (const sig of newSignals) {
      await saveNotificationToSupabase(user.id, sig, bid, bName);
    }

    const updated = await fetchUserNotifications(user.id);
    setNotifications(updated);
  };

  const refreshLiveSignals = async (
    watchedTopics: string[] = ['Harmful Risk Factors', 'Daily News', 'Competitors', 'Macro & Loans'],
    explicitVenture?: VentureState
  ): Promise<VentureSignal[]> => {
    const target = explicitVenture || venture;
    setIsScanningSignals(true);
    try {
      const { signals: freshSignals } = await scanLiveSignalsWithAI(target, watchedTopics);

      const bid = getBusinessId(target);
      // Only touch the venture that was scanned, even if the user switched business meanwhile.
      setVenture(prev =>
        getBusinessId(prev) === bid ? { ...prev, signals: mergeSignals(prev.signals, freshSignals) } : prev
      );
      if (user?.id && target.businessDNA?.isConstructed) {
        const userId = user.id;
        setBusinesses(curr => {
          const next = curr.map(b =>
            getBusinessId(b) === bid ? { ...b, signals: mergeSignals(b.signals, freshSignals) } : b
          );
          saveLocalBusinesses(userId, next);
          return next;
        });
        schedulePersist(bid);
      }

      await pushSignalsToNotifications(target, freshSignals);
      return freshSignals;
    } finally {
      setIsScanningSignals(false);
    }
  };

  const submitInitialFlow = async () => {
    const generation = ++generationRef.current;
    setIsProcessing(true);
    setVenture(prev => ({ ...prev, currentStage: 'trans-dna' }));
    try {
      const updatedVenture = await submitVentureInput(
        {
          startupDetails: venture.startupDetails,
          problem: venture.problem,
          solution: venture.solution,
          targetCustomers: venture.targetCustomers
        },
        user?.id
      );
      if (generation !== generationRef.current) return; // cancelled meanwhile

      const finalized: VentureState = { ...updatedVenture, currentStage: 'overview' };
      clearDraft(user?.id);
      track('venture_built', { props: { signedIn: Boolean(user?.id) } });
      syncActiveVentureUpdate(finalized);

      // Immediately scan today's live news for harmful business risks & populate notification bell
      refreshLiveSignals(
        ['Harmful Risk Factors', 'Daily News', 'Competitors', 'Macro & Compliance'],
        finalized
      ).catch(() => {});
    } catch (err) {
      if (generation !== generationRef.current) return;
      console.error('Failed to build Venture Operating System:', err);
      track('venture_build_failed');
      setVenture(prev => ({ ...prev, currentStage: 'input-1' }));
      toast.error(
        `We couldn't build your venture${err instanceof Error && err.message ? `: ${err.message}` : ''}. Your answers are kept, so you can try again.`,
        { action: { label: 'Retry', onClick: () => submitInitialFlowRef.current() } }
      );
    } finally {
      if (generation === generationRef.current) setIsProcessing(false);
    }
  };
  const submitInitialFlowRef = useRef(submitInitialFlow);
  submitInitialFlowRef.current = submitInitialFlow;

  const cancelGeneration = () => {
    generationRef.current += 1;
    setIsProcessing(false);
    setVenture(prev => (prev.currentStage === 'trans-dna' ? { ...prev, currentStage: 'input-1' } : prev));
    toast.info('Build cancelled. Your answers are still here.');
  };

  const refineContext = async (fieldName: string, newValue: string) => {
    setIsProcessing(true);
    const before = venture;
    try {
      const updated = await refineVentureField(venture, fieldName, newValue, user?.id);
      const bid = getBusinessId(before);
      setHistory(prev => ({
        ...prev,
        [bid]: [{ label: `Before changing ${fieldName}`, savedAt: new Date().toISOString(), venture: before }, ...(prev[bid] || [])].slice(0, 10)
      }));
      syncActiveVentureUpdate(updated);
      toast.success(`${fieldName} updated and the analysis re-run.`, {
        action: { label: 'Undo', onClick: () => restoreVersionRef.current(0) },
        durationMs: 10000
      });
    } catch (err) {
      console.error('Failed to refine field:', err);
      toast.error(`That change couldn't be applied${err instanceof Error && err.message ? `: ${err.message}` : ''}. Please try again.`);
    } finally {
      setIsProcessing(false);
    }
  };

  const activeHistory = history[getBusinessId(venture)] || [];

  const restoreVersion = (index = 0) => {
    const bid = getBusinessId(venture);
    const list = history[bid] || [];
    const target = list[index];
    if (!target) return;
    // Keep the ids the venture has now (it may have been given its cloud id since the snapshot).
    const restored = {
      ...target.venture,
      id: (venture as any).id,
      organizationId: (venture as any).organizationId,
      currentStage: venture.currentStage
    } as VentureState;
    setHistory(prev => ({ ...prev, [bid]: list.slice(index + 1) }));
    syncActiveVentureUpdate(restored);
    toast.info(index === 0 ? 'Change undone.' : 'Earlier version restored.');
  };
  const restoreVersionRef = useRef(restoreVersion);
  restoreVersionRef.current = restoreVersion;

  const acknowledgeSignal = (signalId: string) => {
    const signal = (venture.signals || []).find(s => s.id === signalId);
    if (!signal) return;
    syncActiveVentureUpdate({
      ...venture,
      signals: venture.signals.map(s => (s.id === signalId ? { ...s, acknowledged: true } : s))
    });
    // Stored notifications have their own ids, so match the signal by headline.
    setNotifications(prev => prev.map(n => (n.headline === signal.headline ? { ...n, isRead: true } : n)));
    if (user?.id) {
      markNotificationReadSupabase(user.id, undefined, signal.headline).catch(() => {});
    }
  };

  const markNotificationRead = (notificationId?: string) => {
    // "Mark all" also covers the venture's live signals, which the alert feed lists alongside stored notifications.
    if (!notificationId && (venture.signals || []).some(s => !s.acknowledged)) {
      syncActiveVentureUpdate({ ...venture, signals: venture.signals.map(s => ({ ...s, acknowledged: true })) });
    }
    setNotifications(prev =>
      prev.map(n => (!notificationId || n.id === notificationId ? { ...n, isRead: true } : n))
    );
    if (user?.id) {
      markNotificationReadSupabase(user.id, notificationId).catch(() => {});
    }
  };

  const toggleResourceAccount = (accountId: string) => {
    if (!venture.resourcesChecklist) return;
    syncActiveVentureUpdate({
      ...venture,
      resourcesChecklist: {
        ...venture.resourcesChecklist,
        accounts: venture.resourcesChecklist.accounts.map(acc =>
          acc.id === accountId ? { ...acc, completed: !acc.completed } : acc
        )
      }
    });
  };

  const toggleWeeklyMilestone = (milestoneId: string) => {
    syncActiveVentureUpdate({
      ...venture,
      weeklyRoadmap: (venture.weeklyRoadmap || []).map(w =>
        w.id === milestoneId ? { ...w, completed: !w.completed } : w
      )
    });
  };

  const updateOperatingMetrics = (patch: Partial<VentureOperatingMetrics>) => {
    syncActiveVentureUpdate({
      ...venture,
      operatingMetrics: {
        ...(venture.operatingMetrics || emptyVentureState.operatingMetrics!),
        ...patch
      }
    });
  };

  const toggleWeeklyGoal = (goalId: string) => {
    const ops = venture.operatingMetrics || emptyVentureState.operatingMetrics!;
    syncActiveVentureUpdate({
      ...venture,
      operatingMetrics: {
        ...ops,
        weeklyGoals: ops.weeklyGoals.map(g => (g.id === goalId ? { ...g, completed: !g.completed } : g))
      }
    });
  };

  const addWeeklyGoal = (title: string) => {
    if (!title.trim()) return;
    const ops = venture.operatingMetrics || emptyVentureState.operatingMetrics!;
    syncActiveVentureUpdate({
      ...venture,
      operatingMetrics: {
        ...ops,
        weeklyGoals: [
          ...ops.weeklyGoals,
          { id: `wg-${Date.now()}`, title: title.trim(), completed: false }
        ]
      }
    });
  };

  const setCheckInPlan = (plan: CheckInPlan) => syncActiveVentureUpdate({ ...venture, checkInPlan: plan });

  const recordCheckIn = (record: CheckInRecord) =>
    syncActiveVentureUpdate({
      ...venture,
      // Kept in date order; the last 120 days are enough for the review and the history list.
      checkIns: [...(venture.checkIns ?? []).filter(c => c.date !== record.date), record]
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-120)
    });

  const ventureRef = useRef(venture);
  ventureRef.current = venture;
  /** Changes the venture as it is now, so changes in a row, and timers that outlive a render, don't undo each other. */
  const updateVenture = (update: (v: VentureState) => VentureState) => {
    const latest = ventureRef.current;
    const next = update(latest);
    if (next === latest) return;
    ventureRef.current = next;
    syncActiveVentureUpdate(next);
  };
  const updateVentureRef = useRef(updateVenture);
  updateVentureRef.current = updateVenture;
  const updateMoney = (update: (desk: MoneyDesk) => MoneyDesk) =>
    updateVenture(latest => {
      const desk = latest.money ?? EMPTY_DESK;
      const next = update(desk);
      return next === desk ? latest : { ...latest, money: next };
    });
  const updateMoneyRef = useRef(updateMoney);
  updateMoneyRef.current = updateMoney;

  // Rent, salaries and other repeats log themselves once their day comes.
  useEffect(() => {
    if (venture.money?.repeats?.length) updateMoneyRef.current(desk => applyRepeats(desk, new Date()));
  }, [venture.money]);

  // While the money desk says cash is running low, an alert once a month.
  useEffect(() => {
    if (venture.money) updateVentureRef.current(v => addCashAlert(v, new Date()));
  }, [venture.money]);

  // The server checks a built venture every day, even when the founder is away. What it finds joins the alerts
  // on opening, then every 5 minutes.
  const [monitorStatus, setMonitorStatus] = useState<MonitorStatus | null>(null);
  const monitorId = user?.id && venture.businessDNA?.isConstructed && !venture.isDemoMode ? getBusinessId(venture) : '';
  const monitorOff = Boolean(venture.monitor?.off);
  const { name, industry, location, idea, description } = venture.startupDetails;
  useEffect(() => {
    setMonitorStatus(null);
    if (!monitorId) return;
    let stopped = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const pull = () =>
      fetchFindings(monitorId, ventureRef.current.monitor?.cursor ?? 0)
        .then(({ findings, ...status }) => {
          if (stopped) return;
          setMonitorStatus(status);
          updateVentureRef.current(v => (getBusinessId(v) === monitorId ? mergeFindings(v, findings) : v));
        })
        .catch(() => {}); // offline, or not set up on this server: the next pull tries again
    setWatch(monitorId, ventureRef.current, monitorOff)
      .then(status => !stopped && setMonitorStatus(status), () => {})
      .then(() => {
        if (stopped || monitorOff) return;
        pull();
        timer = setInterval(pull, 5 * 60_000);
      });
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [monitorId, monitorOff, name, industry, location, idea, description]);

  const setMonitoring = (on: boolean) =>
    updateVenture(v => ({ ...v, monitor: { cursor: v.monitor?.cursor ?? 0, ...(on ? {} : { off: true }) } }));

  // Documents in the venture's vault that expire soon join the alerts on opening. (Nova also emails before each renewal.)
  useEffect(() => {
    if (!monitorId) return;
    let stopped = false;
    listDocuments(monitorId)
      .then(({ documents }) => {
        if (!stopped) updateVentureRef.current(v => (getBusinessId(v) === monitorId ? addExpiryAlerts(v, documents, new Date()) : v));
      })
      .catch(() => {}); // offline, or no vault on this server
    return () => {
      stopped = true;
    };
  }, [monitorId]);

  const addDocumentAlerts = (documents: VaultDocument[]) => updateVenture(v => addExpiryAlerts(v, documents, new Date()));

  // Razorpay payments wait on the server until the desk picks them up: on opening, then every 5 minutes.
  const hookId = venture.money?.razorpay?.hookId;
  useEffect(() => {
    if (!hookId || !user?.id) return;
    let stopped = false;
    const pull = () => {
      const since = ventureRef.current.money?.razorpay?.cursor ?? 0;
      apiFetch<{ events: MoneyEvent[] }>(`/api/money/inbox?hook=${hookId}&since=${since}`)
        .then(({ events }) => {
          if (!stopped && events.length > 0) updateMoneyRef.current(desk => mergeRazorpay(desk, hookId, events));
        })
        .catch(() => {}); // offline, or not set up on this server: the next pull tries again
    };
    pull();
    const timer = setInterval(pull, 5 * 60_000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [hookId, user?.id]);

  const bookExpertSession = (booking: {
    expertId: string;
    expertName: string;
    specialty: string;
    topic: string;
  }) => {
    const ops = venture.operatingMetrics || emptyVentureState.operatingMetrics!;
    syncActiveVentureUpdate({
      ...venture,
      operatingMetrics: {
        ...ops,
        bookedExperts: [
          {
            ...booking,
            bookedAt: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
          },
          ...ops.bookedExperts
        ]
      }
    });
  };

  const resetVenture = (targetStage: VentureEvolutionStage = 'opening') => {
    setActiveBusinessId(null);
    setIntakeMessages([INITIAL_INTAKE_MESSAGE]);
    setIntakeReadiness({
      score: 0,
      isReady: false,
      capturedHighlights: [],
      missingSummary: ['Core Idea', 'Location', 'Budget', 'Target Customer']
    });
    setVenture({
      ...emptyVentureState,
      currentStage: targetStage
    });
  };

  const loadDemoVenture = () => {
    const demo: VentureState = {
      ...initialMockVentureState,
      currentStage: 'overview'
    };
    (demo as any).id = `demo_${Date.now()}`;
    syncActiveVentureUpdate(demo);
  };

  const unreadSignalCount = (venture.signals || []).filter(s => !s.acknowledged).length;
  const unreadNotifCount = notifications.filter(n => !n.isRead).length;
  const unreadNotificationCount = Math.max(unreadSignalCount, unreadNotifCount);

  return (
    <VentureContext.Provider
      value={{
        venture,
        businesses,
        activeBusinessId,
        notifications,
        unreadNotificationCount,
        currentStage: venture.currentStage,
        isProcessing,
        isExtracting,
        isScanningSignals,
        venturesSynced,
        intakeMessages,
        intakeReadiness,
        setStage,
        switchBusiness,
        createNewBusiness,
        updateStartupDetails,
        updateProblem,
        updateSolution,
        updateTargetCustomers,
        sendIntakePrompt,
        submitInitialFlow,
        cancelGeneration,
        refineContext,
        versionHistory: activeHistory.map(({ label, savedAt }) => ({ label, savedAt })),
        restoreVersion,
        refreshLiveSignals: topics =>
          refreshLiveSignals(topics).then(
            signals => {
              scanFailedRef.current = false;
              return signals;
            },
            err => {
              // Report once per outage, not on every background poll.
              if (!scanFailedRef.current) {
                toast.error(`Live signal scan failed${err instanceof Error && err.message ? `: ${err.message}` : ''}. Showing your last results.`);
              }
              scanFailedRef.current = true;
              return [] as VentureSignal[];
            }
          ),
        monitorStatus,
        setMonitoring,
        addDocumentAlerts,
        acknowledgeSignal,
        markNotificationRead,
        toggleResourceAccount,
        toggleWeeklyMilestone,
        updateOperatingMetrics,
        toggleWeeklyGoal,
        addWeeklyGoal,
        setCheckInPlan,
        recordCheckIn,
        updateMoney,
        bookExpertSession,
        resetVenture,
        loadDemoVenture
      }}
    >
      {children}
    </VentureContext.Provider>
  );
};

export const useVenture = () => {
  const context = useContext(VentureContext);
  if (!context) throw new Error('useVenture must be used within a VentureProvider');
  return context;
};
