import React, { createContext, useContext, useEffect, useState } from 'react';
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
  VentureSignal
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
import { StoredNotification } from '../services/supabaseClient';
import { useAuth } from './AuthContext';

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
  refineContext: (fieldName: string, newValue: string) => Promise<void>;
  refreshLiveSignals: (watchedTopics?: string[]) => Promise<VentureSignal[]>;
  acknowledgeSignal: (signalId: string) => void;
  markNotificationRead: (notificationId?: string) => void;
  toggleResourceAccount: (accountId: string) => void;
  toggleWeeklyMilestone: (milestoneId: string) => void;
  updateOperatingMetrics: (patch: Partial<VentureOperatingMetrics>) => void;
  toggleWeeklyGoal: (goalId: string) => void;
  addWeeklyGoal: (title: string) => void;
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

function getBusinessId(v: VentureState): string {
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

  // Load distinct per-user businesses & notifications when authenticated user changes
  useEffect(() => {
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

    // Migrate any offline local records to Supabase Storage, then sync strictly owned ventures
    migrateLocalDataToSupabase(userId)
      .then(() => fetchUserVentures(userId))
      .then(remoteList => {
      if (remoteList.length > 0) {
        const mergedMap = new Map<string, VentureState>();
        remoteList.forEach(item => mergedMap.set(getBusinessId(item), item));
        localList.forEach(item => {
          const bid = getBusinessId(item);
          if (!mergedMap.has(bid)) mergedMap.set(bid, item);
        });
        const merged = Array.from(mergedMap.values());
        setBusinesses(merged);
        saveLocalBusinesses(userId, merged);
      }
    });

    // Load per-user notifications
    fetchUserNotifications(userId).then(items => {
      setNotifications(items);
    });
  }, [user?.id]);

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
  };

  const setStage = (stage: VentureEvolutionStage) => {
    setVenture(prev => ({ ...prev, currentStage: stage }));
  };

  const switchBusiness = (businessId: string, targetStage: VentureEvolutionStage = 'dna') => {
    const found = businesses.find(b => getBusinessId(b) === businessId);
    if (!found) return;
    setActiveBusinessId(businessId);
    setVenture({
      ...found,
      currentStage: found.currentStage === 'opening' || found.currentStage === 'input-1' ? targetStage : targetStage
    });
  };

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

      setVenture(prev => {
        const existingHeadlines = new Set((prev.signals || []).map(s => s.headline.toLowerCase()));
        const uniqueNew = freshSignals.filter(
          s => !existingHeadlines.has(s.headline.toLowerCase())
        );
        const merged = {
          ...prev,
          signals: [...uniqueNew, ...(prev.signals || [])]
        };
        if (user?.id && merged.businessDNA?.isConstructed) {
          saveVentureToSupabase(merged, user.id).catch(() => {});
          const bid = getBusinessId(merged);
          setBusinesses(curr => {
            const next = curr.map(b => (getBusinessId(b) === bid ? merged : b));
            saveLocalBusinesses(user.id, next);
            return next;
          });
        }
        return merged;
      });

      await pushSignalsToNotifications(target, freshSignals);
      return freshSignals;
    } finally {
      setIsScanningSignals(false);
    }
  };

  const submitInitialFlow = async () => {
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

      const finalized: VentureState = { ...updatedVenture, currentStage: 'dna' };
      syncActiveVentureUpdate(finalized);

      // Immediately scan today's live news for harmful business risks & populate notification bell
      refreshLiveSignals(
        ['Harmful Risk Factors', 'Daily News', 'Competitors', 'Macro & Compliance'],
        finalized
      ).catch(() => {});
    } catch (err) {
      console.error('Failed to build Venture Operating System:', err);
      setVenture(prev => ({ ...prev, currentStage: 'input-1' }));
    } finally {
      setIsProcessing(false);
    }
  };

  const refineContext = async (fieldName: string, newValue: string) => {
    setIsProcessing(true);
    try {
      const updated = await refineVentureField(venture, fieldName, newValue, user?.id);
      syncActiveVentureUpdate(updated);
    } catch (err) {
      console.error('Failed to refine field:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const acknowledgeSignal = (signalId: string) => {
    const nextVenture = {
      ...venture,
      signals: venture.signals.map(s => (s.id === signalId ? { ...s, acknowledged: true } : s))
    };
    syncActiveVentureUpdate(nextVenture);
    markNotificationRead(signalId);
  };

  const markNotificationRead = (notificationId?: string) => {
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
      currentStage: 'dna'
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
        refineContext,
        refreshLiveSignals: topics => refreshLiveSignals(topics),
        acknowledgeSignal,
        markNotificationRead,
        toggleResourceAccount,
        toggleWeeklyMilestone,
        updateOperatingMetrics,
        toggleWeeklyGoal,
        addWeeklyGoal,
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
