import {
  VentureState,
  StartupDetails,
  ProblemDetails,
  SolutionDetails,
  TargetCustomerDetails
} from '../types/venture';
import {
  generateFullVentureAnalysis,
  recalibrateVentureWithAI,
  askCofounderAI,
  conductConversationalIntake,
  generateWorkspaceArtifact,
  scanLiveSignalsWithAI,
  currentActiveProvider
} from './aiEngine';
import {
  saveVentureToSupabase,
  fetchUserVentures,
  saveRefinementToSupabase,
  saveCofounderMessageToSupabase,
  fetchCofounderMessagesFromSupabase,
  saveNotificationToSupabase,
  fetchUserNotifications,
  markNotificationReadSupabase,
  migrateLocalDataToSupabase,
  isSupabaseConfigured
} from './dataService';
import {
  isLiveSearchConfigured,
  getActiveSearchProvider,
  syncVentureKnowledgeGraph
} from './searchService';
import { sendAlertEmailViaBrevo, isBrevoConfigured } from './emailService';
import { initiateRazorpayPayment, isRazorpayConfigured } from './razorpayService';

export {
  currentActiveProvider,
  isSupabaseConfigured,
  isLiveSearchConfigured,
  getActiveSearchProvider,
  conductConversationalIntake,
  generateWorkspaceArtifact,
  scanLiveSignalsWithAI,
  sendAlertEmailViaBrevo,
  isBrevoConfigured,
  syncVentureKnowledgeGraph,
  initiateRazorpayPayment,
  isRazorpayConfigured,
  saveVentureToSupabase,
  fetchUserVentures,
  saveNotificationToSupabase,
  fetchUserNotifications,
  markNotificationReadSupabase,
  migrateLocalDataToSupabase
};

export async function submitVentureInput(
  data: {
    startupDetails: StartupDetails;
    problem: ProblemDetails;
    solution: SolutionDetails;
    targetCustomers: TargetCustomerDetails;
  },
  userId?: string
): Promise<VentureState> {
  const ventureState = await generateFullVentureAnalysis(data);
  const localId = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  (ventureState as any).id = localId;

  try {
    const supabaseId = await saveVentureToSupabase(ventureState, userId);
    if (supabaseId) {
      (ventureState as any).id = supabaseId;
    }
  } catch (err) {
    console.warn('Supabase persistence notice:', err);
  }

  // Non-blocking Knowledge Graph sync to Neo4j AuraDB
  syncVentureKnowledgeGraph({
    ventureId: (ventureState as any).id,
    ventureName: ventureState.startupDetails.name || 'Untitled Venture',
    industry: ventureState.startupDetails.industry || 'General',
    location: ventureState.startupDetails.location || 'Global',
    locations: (ventureState.marketAnalysis?.recommendedLocations || []).map(l => l.place),
    peers: (ventureState.competitorAnalysis?.peerNetwork || []).map(p => p.name)
  }).catch(() => {});

  return ventureState;
}

export async function refineVentureField(
  ventureState: VentureState,
  fieldName: string,
  newValue: string,
  userId?: string
): Promise<VentureState> {
  const recalibrated = await recalibrateVentureWithAI(ventureState, fieldName, newValue);

  try {
    const ventureId = (ventureState as any)?.id || null;
    if (ventureId && recalibrated.refinementHistory.length > 0) {
      await saveRefinementToSupabase(ventureId, recalibrated.refinementHistory[0], userId);
    }
    const savedId = await saveVentureToSupabase(recalibrated, userId);
    if (savedId) (recalibrated as any).id = savedId;
  } catch (err) {
    console.warn('Supabase refinement logging notice:', err);
  }

  return recalibrated;
}

export async function queryCofounder(
  message: string,
  venture: VentureState,
  history: Array<{ role: 'user' | 'assistant'; content: string }> = [],
  userId?: string
): Promise<string> {
  const ventureId = (venture as any)?.id || null;
  const ventureKey = ventureId || venture.startupDetails.name || 'default';

  saveCofounderMessageToSupabase(ventureId, 'user', message, userId, ventureKey).catch(() => {});

  const aiReply = await askCofounderAI(message, venture, history);

  saveCofounderMessageToSupabase(ventureId, 'assistant', aiReply, userId, ventureKey).catch(() => {});

  return aiReply;
}

export async function getCofounderHistory(
  ventureId: string | null,
  userId?: string,
  ventureKeyFallback?: string
): Promise<Array<{ role: 'user' | 'assistant'; content: string; created_at: string }>> {
  return fetchCofounderMessagesFromSupabase(ventureId, userId, ventureKeyFallback);
}
