import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { VentureState, RefinementLog, VentureSignal } from '../types/venture';
import { encryptSensitiveFields, decryptSensitiveFields } from './cryptoService';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase: SupabaseClient | null =
  supabaseUrl && supabaseAnonKey && supabaseUrl.startsWith('http')
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false
        }
      })
    : null;

export function isSupabaseConfigured(): boolean {
  return Boolean(supabase);
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isUuid(val?: string | null): val is string {
  return Boolean(val && UUID_REGEX.test(val));
}

function slugifyOrg(name: string, userId: string): string {
  const base = (name || 'venture')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 36);
  const suffix = userId.replace(/[^a-z0-9]/gi, '').slice(0, 6) || Math.random().toString(36).slice(2, 8);
  return `${base || 'venture'}-${suffix}-${Date.now().toString(36)}`;
}

export interface DecryptedFounderProfile {
  id: string;
  fullName: string;
  phone: string;
  country: string;
  timezone: string;
  primaryRole: 'founder' | 'mentor' | 'expert' | 'admin';
  personalNotes: string;
  onboardingCompleted: boolean;
}

/**
 * Upsert a founder's profile with AES-256-GCM encrypted personal fields.
 */
export async function upsertEncryptedProfile(
  userId: string,
  profile: Partial<DecryptedFounderProfile>
): Promise<void> {
  if (!userId) return;

  const encrypted = await encryptSensitiveFields({
    phone: profile.phone || '',
    country: profile.country || '',
    personalNotes: profile.personalNotes || ''
  });

  // Always cache encrypted copy scoped strictly by userId
  try {
    const existingRaw = localStorage.getItem(`genesis_enc_profile_${userId}`);
    const existing = existingRaw ? JSON.parse(existingRaw) : {};
    localStorage.setItem(
      `genesis_enc_profile_${userId}`,
      JSON.stringify({
        ...existing,
        id: userId,
        full_name: profile.fullName ?? existing.full_name ?? '',
        timezone: profile.timezone ?? existing.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
        primary_role: profile.primaryRole ?? existing.primary_role ?? 'founder',
        onboarding_completed: profile.onboardingCompleted ?? existing.onboarding_completed ?? true,
        encrypted_phone: profile.phone !== undefined ? encrypted.phone : existing.encrypted_phone,
        encrypted_country: profile.country !== undefined ? encrypted.country : existing.encrypted_country,
        encrypted_personal_meta:
          profile.personalNotes !== undefined ? encrypted.personalNotes : existing.encrypted_personal_meta,
        updated_at: new Date().toISOString()
      })
    );
  } catch {
    // ignore storage errors
  }

  if (!supabase || !isUuid(userId)) return;

  try {
    await supabase.from('profiles').upsert(
      {
        id: userId,
        full_name: profile.fullName || null,
        timezone: profile.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
        primary_role: profile.primaryRole || 'founder',
        onboarding_completed: profile.onboardingCompleted ?? true,
        encrypted_phone: profile.phone ? encrypted.phone : null,
        encrypted_country: profile.country ? encrypted.country : null,
        encrypted_personal_meta: profile.personalNotes ? encrypted.personalNotes : null,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'id' }
    );
  } catch (err) {
    console.warn('Supabase profile upsert notice:', err);
  }
}

/**
 * Fetch and decrypt the founder's private personal profile.
 */
export async function fetchDecryptedProfile(
  userId: string,
  fallbackName = ''
): Promise<DecryptedFounderProfile> {
  const defaults: DecryptedFounderProfile = {
    id: userId,
    fullName: fallbackName,
    phone: '',
    country: '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    primaryRole: 'founder',
    personalNotes: '',
    onboardingCompleted: true
  };

  if (!userId) return defaults;

  let row: Record<string, any> | null = null;

  if (supabase && isUuid(userId)) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      if (!error && data) {
        row = data;
      }
    } catch {
      // fall through to local encrypted cache
    }
  }

  if (!row) {
    try {
      const cached = localStorage.getItem(`genesis_enc_profile_${userId}`);
      if (cached) row = JSON.parse(cached);
    } catch {
      row = null;
    }
  }

  if (!row) return defaults;

  const decrypted = await decryptSensitiveFields({
    phone: row.encrypted_phone || '',
    country: row.encrypted_country || '',
    personalNotes: row.encrypted_personal_meta || ''
  });

  return {
    id: userId,
    fullName: row.full_name || fallbackName,
    phone: decrypted.phone || '',
    country: decrypted.country || '',
    timezone: row.timezone || defaults.timezone,
    primaryRole: row.primary_role || 'founder',
    personalNotes: decrypted.personalNotes || '',
    onboardingCompleted: Boolean(row.onboarding_completed)
  };
}

/**
 * Write an entry to public.audit_logs (plus local per-user audit log).
 */
export async function logAuditEvent(
  userId: string | undefined,
  action: string,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  if (!userId) return;

  try {
    const key = `genesis_audit_${userId}`;
    const existing = JSON.parse(localStorage.getItem(key) || '[]');
    existing.unshift({ action, metadata, created_at: new Date().toISOString() });
    localStorage.setItem(key, JSON.stringify(existing.slice(0, 30)));
  } catch {
    // ignore
  }

  if (!supabase || !isUuid(userId)) return;

  try {
    await supabase.from('audit_logs').insert({
      user_id: userId,
      action,
      metadata,
      created_at: new Date().toISOString()
    });
  } catch {
    // non-blocking audit log
  }
}

/**
 * Ensure an organization + membership row exists for this founder's business.
 */
async function ensureOrganizationForVenture(
  userId: string,
  ventureName: string,
  existingOrgId?: string
): Promise<string | null> {
  if (!supabase || !isUuid(userId)) return existingOrgId || null;
  if (isUuid(existingOrgId)) return existingOrgId;

  try {
    const { data: orgData, error: orgErr } = await supabase
      .from('organizations')
      .insert({
        name: ventureName || 'Untitled Venture',
        slug: slugifyOrg(ventureName || 'venture', userId),
        organization_type: 'startup',
        owner_id: userId
      })
      .select('id')
      .single();

    if (orgErr || !orgData?.id) return null;

    await supabase.from('organization_members').upsert(
      {
        organization_id: orgData.id,
        user_id: userId,
        role: 'owner'
      },
      { onConflict: 'organization_id,user_id' }
    );

    return orgData.id;
  } catch {
    return null;
  }
}

/**
 * Save or update a venture strictly scoped to a specific user (with AES-256-GCM sensitive field encryption).
 */
export async function saveVentureToSupabase(
  venture: VentureState,
  userId?: string
): Promise<string | null> {
  const existingId = (venture as any)?.id as string | undefined;

  if (!supabase || !userId || !isUuid(userId)) {
    return existingId || null;
  }

  try {
    const sensitivePayload = JSON.stringify({
      initialBudget: venture.startupDetails.initialBudget || '',
      legalStructure: venture.startupDetails.legalStructure || '',
      founderSkills: venture.startupDetails.founderSkills || '',
      goal90Day: venture.startupDetails.goal90Day || '',
      financialProfile: venture.financialProfile
    });

    const encrypted = await encryptSensitiveFields({
      sensitiveNotes: sensitivePayload
    });

    const organizationId = await ensureOrganizationForVenture(
      userId,
      venture.startupDetails.name || 'Untitled Venture',
      (venture as any)?.organizationId
    );

    const payload = {
      user_id: userId,
      organization_id: organizationId,
      name: venture.startupDetails.name || 'Untitled Venture',
      idea: venture.startupDetails.idea,
      description: venture.startupDetails.description,
      industry: venture.startupDetails.industry,
      stage: venture.startupDetails.stage,
      location: venture.startupDetails.location,
      current_stage: venture.currentStage,
      problem: venture.problem,
      solution: venture.solution,
      target_customers: venture.targetCustomers,
      business_dna: venture.businessDNA,
      derived_insights: venture.derivedInsights,
      market_analysis: venture.marketAnalysis,
      competitor_analysis: venture.competitorAnalysis,
      business_model: venture.businessModel,
      financial_profile: venture.financialProfile,
      risk_opportunity: venture.riskOpportunity,
      venture_snapshot: venture,
      signals: venture.signals || [],
      encrypted_sensitive_notes: encrypted.sensitiveNotes || null,
      is_demo_mode: venture.isDemoMode
    };

    if (isUuid(existingId)) {
      const { data, error } = await supabase
        .from('ventures')
        .update(payload)
        .eq('id', existingId)
        .eq('user_id', userId)
        .select('id')
        .maybeSingle();

      if (!error && data?.id) {
        return data.id;
      }
    }

    const { data, error } = await supabase
      .from('ventures')
      .insert(payload)
      .select('id')
      .single();

    if (error) {
      console.warn('Supabase saveVenture error:', error.message);
      return existingId || null;
    }

    return data?.id || existingId || null;
  } catch (err) {
    console.warn('Supabase saveVenture exception:', err);
    return existingId || null;
  }
}

/**
 * Fetch all ventures belonging exclusively to the authenticated user.
 */
export async function fetchUserVentures(userId: string): Promise<VentureState[]> {
  if (!supabase || !isUuid(userId)) return [];

  try {
    const { data, error } = await supabase
      .from('ventures')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error || !data) return [];

    const restored: VentureState[] = [];
    for (const row of data) {
      let sensitiveDecoded: Record<string, any> = {};
      if (row.encrypted_sensitive_notes) {
        const dec = await decryptSensitiveFields({ sensitiveNotes: row.encrypted_sensitive_notes });
        try {
          sensitiveDecoded = dec.sensitiveNotes ? JSON.parse(dec.sensitiveNotes) : {};
        } catch {
          sensitiveDecoded = {};
        }
      }

      restored.push({
        ...(row.venture_snapshot || {}),
        id: row.id,
        organizationId: row.organization_id,
        currentStage: row.current_stage || 'dna',
        startupDetails: {
          name: row.name || 'Untitled Venture',
          idea: row.idea || '',
          description: row.description || '',
          industry: row.industry || 'General',
          stage: row.stage || 'Concept',
          location: row.location || 'Global',
          initialBudget: sensitiveDecoded.initialBudget || undefined,
          legalStructure: sensitiveDecoded.legalStructure || undefined,
          founderSkills: sensitiveDecoded.founderSkills || undefined,
          goal90Day: sensitiveDecoded.goal90Day || undefined
        },
        problem: row.problem || { statement: '', affectedAudience: '', context: '', currentWorkarounds: '' },
        solution: row.solution || { proposedSolution: '', coreFeatures: [], valueProposition: '' },
        targetCustomers: row.target_customers || { primarySegment: '', buyerPersona: '', coreNeeds: [], operationalConstraints: '' },
        businessDNA: row.business_dna || {
          coreAttributes: {
            problemSummary: '',
            solutionSummary: '',
            targetCustomerSummary: '',
            valuePropSummary: '',
            industrySector: row.industry || '',
            primaryRevenueModel: ''
          },
          assumptions: [],
          constraints: [],
          isConstructed: true,
          lastUpdated: row.updated_at || new Date().toISOString()
        },
        derivedInsights: row.derived_insights || {},
        marketAnalysis: row.market_analysis || {},
        competitorAnalysis: row.competitor_analysis || {},
        businessModel: row.business_model || {},
        financialProfile: sensitiveDecoded.financialProfile || row.financial_profile || {},
        riskOpportunity: row.risk_opportunity || { topRisks: [] },
        signals: Array.isArray(row.signals) ? row.signals : [],
        refinementHistory: [],
        isDemoMode: Boolean(row.is_demo_mode)
      } as VentureState);
    }

    return restored;
  } catch (err) {
    console.warn('Supabase fetchUserVentures notice:', err);
    return [];
  }
}

export async function saveRefinementToSupabase(
  ventureId: string | null,
  refinement: RefinementLog,
  userId?: string
): Promise<void> {
  if (!supabase || !isUuid(ventureId)) return;

  try {
    await supabase.from('venture_refinements').insert({
      venture_id: ventureId,
      user_id: isUuid(userId) ? userId : null,
      changed_field: refinement.changedField,
      previous_value: refinement.previousValue || '',
      new_value: refinement.newValue,
      re_analysis_summary: refinement.reAnalysisSummary || ''
    });
  } catch (err) {
    console.warn('Supabase saveRefinement exception:', err);
  }
}

function getLocalChatKey(userId: string | undefined, ventureKey: string): string {
  const safeUser = (userId || 'anon').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeVenture = (ventureKey || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `genesis_private_chat_${safeUser}_${safeVenture}`;
}

/**
 * Save private Cofounder chat message (AES-256-GCM encrypted in DB & private local fallback).
 */
export async function saveCofounderMessageToSupabase(
  ventureId: string | null,
  role: 'user' | 'assistant',
  content: string,
  userId?: string,
  ventureKeyFallback?: string
): Promise<void> {
  const encrypted = await encryptSensitiveFields({ content });
  const createdAt = new Date().toISOString();

  // Strictly isolated local private store keyed by userId + ventureKey
  if (userId) {
    try {
      const storageKey = getLocalChatKey(userId, ventureId || ventureKeyFallback || 'default');
      const existing = JSON.parse(localStorage.getItem(storageKey) || '[]');
      existing.push({ role, encrypted_content: encrypted.content, created_at: createdAt });
      localStorage.setItem(storageKey, JSON.stringify(existing.slice(-80)));
    } catch {
      // ignore
    }
  }

  if (!supabase || !isUuid(ventureId) || !isUuid(userId)) return;

  try {
    await supabase.from('cofounder_messages').insert({
      venture_id: ventureId,
      user_id: userId,
      role,
      content: '[ENCRYPTED]',
      encrypted_content: encrypted.content
    });
  } catch (err) {
    console.warn('Supabase saveCofounderMessage exception:', err);
  }
}

/**
 * Fetch & decrypt private Cofounder chat history strictly belonging to userId + ventureId.
 */
export async function fetchCofounderMessagesFromSupabase(
  ventureId: string | null,
  userId?: string,
  ventureKeyFallback?: string
): Promise<Array<{ role: 'user' | 'assistant'; content: string; created_at: string }>> {
  if (!userId) return [];

  if (supabase && isUuid(ventureId) && isUuid(userId)) {
    try {
      const { data, error } = await supabase
        .from('cofounder_messages')
        .select('role, content, encrypted_content, created_at')
        .eq('venture_id', ventureId)
        .eq('user_id', userId)
        .order('created_at', { ascending: true });

      if (!error && data && data.length > 0) {
        const decryptedRows = await Promise.all(
          data.map(async row => {
            if (row.encrypted_content) {
              const dec = await decryptSensitiveFields({ content: row.encrypted_content });
              return {
                role: row.role as 'user' | 'assistant',
                content: dec.content || row.content,
                created_at: row.created_at
              };
            }
            return {
              role: row.role as 'user' | 'assistant',
              content: row.content,
              created_at: row.created_at
            };
          })
        );
        return decryptedRows;
      }
    } catch (err) {
      console.warn('Supabase fetchCofounderMessages exception:', err);
    }
  }

  // Fallback to strictly user-isolated encrypted local chat history
  try {
    const storageKey = getLocalChatKey(userId, ventureId || ventureKeyFallback || 'default');
    const cached = JSON.parse(localStorage.getItem(storageKey) || '[]') as Array<{
      role: 'user' | 'assistant';
      encrypted_content?: string;
      content?: string;
      created_at: string;
    }>;

    return await Promise.all(
      cached.map(async item => {
        if (item.encrypted_content) {
          const dec = await decryptSensitiveFields({ content: item.encrypted_content });
          return {
            role: item.role,
            content: dec.content || item.content || '',
            created_at: item.created_at
          };
        }
        return {
          role: item.role,
          content: item.content || '',
          created_at: item.created_at
        };
      })
    );
  } catch {
    return [];
  }
}

export interface StoredNotification {
  id: string;
  ventureId?: string | null;
  businessName?: string;
  severity: 'critical' | 'opportunity' | 'watch';
  category: string;
  headline: string;
  relevanceImpact: string;
  suggestedAction: string;
  sourceUrl?: string;
  isRead: boolean;
  createdAt: string;
}

/**
 * Persist a risk/market alert notification for a specific user.
 */
export async function saveNotificationToSupabase(
  userId: string | undefined,
  signal: VentureSignal,
  ventureId?: string | null,
  businessName?: string
): Promise<void> {
  if (!userId) return;

  try {
    const key = `genesis_notifications_${userId}`;
    const existing: StoredNotification[] = JSON.parse(localStorage.getItem(key) || '[]');
    if (!existing.some(n => n.headline === signal.headline)) {
      existing.unshift({
        id: signal.id,
        ventureId,
        businessName,
        severity: signal.severity || 'watch',
        category: signal.category,
        headline: signal.headline,
        relevanceImpact: signal.relevanceImpact,
        suggestedAction: signal.suggestedAction,
        sourceUrl: signal.sourceUrl,
        isRead: Boolean(signal.acknowledged),
        createdAt: signal.timestamp || new Date().toISOString()
      });
      localStorage.setItem(key, JSON.stringify(existing.slice(0, 40)));
    }
  } catch {
    // ignore
  }

  if (!supabase || !isUuid(userId)) return;

  try {
    await supabase.from('notifications').insert({
      user_id: userId,
      venture_id: isUuid(ventureId) ? ventureId : null,
      severity: signal.severity || 'watch',
      category: signal.category || 'Daily Risk Monitor',
      headline: signal.headline,
      relevance_impact: signal.relevanceImpact,
      suggested_action: signal.suggestedAction,
      source_url: signal.sourceUrl || null,
      is_read: Boolean(signal.acknowledged)
    });
  } catch {
    // non-blocking
  }
}

export async function fetchUserNotifications(userId: string | undefined): Promise<StoredNotification[]> {
  if (!userId) return [];

  if (supabase && isUuid(userId)) {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(30);

      if (!error && data && data.length > 0) {
        return data.map(row => ({
          id: row.id,
          ventureId: row.venture_id,
          severity: row.severity || 'watch',
          category: row.category || 'Daily Risk',
          headline: row.headline,
          relevanceImpact: row.relevance_impact || '',
          suggestedAction: row.suggested_action || '',
          sourceUrl: row.source_url || undefined,
          isRead: Boolean(row.is_read),
          createdAt: row.created_at
        }));
      }
    } catch {
      // fall through
    }
  }

  try {
    return JSON.parse(localStorage.getItem(`genesis_notifications_${userId}`) || '[]');
  } catch {
    return [];
  }
}

export async function markNotificationReadSupabase(
  userId: string | undefined,
  notificationId?: string
): Promise<void> {
  if (!userId) return;

  try {
    const key = `genesis_notifications_${userId}`;
    const existing: StoredNotification[] = JSON.parse(localStorage.getItem(key) || '[]');
    const updated = existing.map(n =>
      !notificationId || n.id === notificationId ? { ...n, isRead: true } : n
    );
    localStorage.setItem(key, JSON.stringify(updated));
  } catch {
    // ignore
  }

  if (!supabase || !isUuid(userId)) return;

  try {
    const query = supabase.from('notifications').update({ is_read: true }).eq('user_id', userId);
    if (notificationId && isUuid(notificationId)) {
      await query.eq('id', notificationId);
    } else {
      await query;
    }
  } catch {
    // ignore
  }
}

/**
 * Store a serialized venture brief/document inside Supabase Object Storage ('venture-artifacts').
 */
export async function uploadVentureArtifactToStorage(
  userId: string,
  fileName: string,
  content: string,
  contentType: string = 'application/json'
): Promise<string | null> {
  if (!supabase || !isUuid(userId)) return null;
  try {
    const objectPath = `${userId}/${fileName}`;
    const { error } = await supabase.storage
      .from('venture-artifacts')
      .upload(objectPath, new Blob([content], { type: contentType }), { upsert: true });
    if (error) return null;
    return objectPath;
  } catch {
    return null;
  }
}

/**
 * Automatically migrate locally cached encrypted profiles, businesses, chats, and notifications
 * into Supabase Storage once the cloud project is reachable.
 */
export async function migrateLocalDataToSupabase(userId: string): Promise<boolean> {
  if (!supabase || !isUuid(userId)) return false;

  try {
    const ping = await supabase.from('profiles').select('id').eq('id', userId).limit(1);
    if (ping.error) return false;

    // 1. Migrate cached encrypted profile
    const cachedProfile = localStorage.getItem(`genesis_enc_profile_${userId}`);
    if (cachedProfile) {
      const p = JSON.parse(cachedProfile);
      await supabase.from('profiles').upsert(
        {
          id: userId,
          full_name: p.full_name || null,
          timezone: p.timezone || 'Asia/Kolkata',
          primary_role: p.primary_role || 'founder',
          onboarding_completed: true,
          encrypted_phone: p.encrypted_phone || null,
          encrypted_country: p.encrypted_country || null,
          encrypted_personal_meta: p.encrypted_personal_meta || null
        },
        { onConflict: 'id' }
      );
    }

    // 2. Migrate any non-UUID local businesses to Supabase Storage
    const rawBiz = localStorage.getItem(`genesis_user_businesses_${userId}`);
    if (rawBiz) {
      const list = JSON.parse(rawBiz) as VentureState[];
      let changed = false;
      const updated = await Promise.all(
        list.map(async biz => {
          const curId = (biz as any).id;
          if (!isUuid(curId)) {
            const syncedId = await saveVentureToSupabase(biz, userId);
            if (syncedId && isUuid(syncedId)) {
              changed = true;
              return { ...biz, id: syncedId } as VentureState;
            }
          }
          return biz;
        })
      );
      if (changed) {
        localStorage.setItem(`genesis_user_businesses_${userId}`, JSON.stringify(updated));
      }
    }

    return true;
  } catch {
    return false;
  }
}
