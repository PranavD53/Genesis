import React, { useEffect, useState } from 'react';
import { toast } from '../../services/toast';
import { track } from '../../services/metrics';
import { PlanCheckoutDialog, CheckoutPlan } from './PlanCheckoutDialog';
import { ExpertBookingDialog } from './ExpertBookingDialog';
import { PlansPanel } from './PlansPanel';
import { ExpertsPanel } from './ExpertsPanel';
import { CheckInCard } from './CheckInCard';
import { MoneyTiles } from '../money/MoneyTiles';
import { useVenture } from '../../context/VentureContext';
import { useAuth } from '../../context/AuthContext';
import { GlassPanel } from '../ui/GlassPanel';
import { ChatMessageRenderer } from '../common/ChatMessageRenderer';
import {
  generateWorkspaceArtifact,
  initiateRazorpayPayment,
  isRazorpayConfigured
} from '../../services/api';
import { VETTED_EXPERTS_DIRECTORY, VettedExpert } from '../../data/ventureOsCatalog';
import { fetchActivePlan, PlanName } from '../../services/dataService';
import {
  LayoutDashboard,
  Wand2,
  Users,
  CreditCard,
  CheckCircle2,
  Circle,
  Plus,
  Copy,
  Check,
  RefreshCw,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';

const WORKSPACE_TEMPLATES = [
  'Monthly Investor Update Email',
  'Customer Discovery Interview Script',
  'Cold Sales Outreach & Follow-Up Sequence',
  'SOP: Onboarding, Quality Control & Refund Policy',
  'Job Description & Interview Scorecard',
  '10-Slide Investor Pitch Deck Outline',
  'Pricing Experiment Plan'
];

export const VentureOperatingSystemView: React.FC = () => {
  const {
    venture,
    setStage,
    updateOperatingMetrics,
    toggleWeeklyGoal,
    addWeeklyGoal,
    bookExpertSession
  } = useVenture();

  const [activeTab, setActiveTab] = useState<'dashboard' | 'workspace' | 'experts' | 'plans'>('dashboard');
  const [newGoalTitle, setNewGoalTitle] = useState('');

  // AI Workspace Studio State
  const [selectedArtifact, setSelectedArtifact] = useState<string>(WORKSPACE_TEMPLATES[0]);
  const [extraNotes, setExtraNotes] = useState('');
  const [generatedOutput, setGeneratedOutput] = useState<string>('');
  const [isGeneratingDoc, setIsGeneratingDoc] = useState(false);
  const [copiedDoc, setCopiedDoc] = useState(false);

  // Expert Marketplace State & Razorpay Payment Feedback
  const { user, openAuthModal } = useAuth();
  const [expertFilter, setExpertFilter] = useState<string>('All');
  const [bookingExpert, setBookingExpert] = useState<VettedExpert | null>(null);
  const [bookingTopic, setBookingTopic] = useState('');
  const [paymentNotice, setPaymentNotice] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  // Source of truth for the plan: the server's record of verified payments.
  const [serverPlan, setServerPlan] = useState<{ plan: PlanName; paidUntil: string | null } | null>(null);

  useEffect(() => {
    if (!user?.id) {
      setServerPlan(null);
      return;
    }
    let active = true;
    fetchActivePlan().then(p => {
      if (active) setServerPlan(p);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const ops = venture.operatingMetrics || {
    monthlyRevenueValue: 0,
    monthlyExpenseValue: 0,
    cashBalanceValue: 0,
    customersAcquired: 0,
    activePipelineLeads: 0,
    currencySymbol: '₹',
    weeklyGoals: [],
    bookedExperts: [],
    activePlan: 'Free / Explorer'
  };

  const desk = venture.money?.accounts.length ? venture.money : null;
  const activePlan: string = serverPlan?.plan || ops.activePlan;
  const netMonthlyCash = ops.monthlyRevenueValue - ops.monthlyExpenseValue;
  const runwayMonths =
    netMonthlyCash < 0 && ops.cashBalanceValue > 0
      ? Math.round((ops.cashBalanceValue / Math.abs(netMonthlyCash)) * 10) / 10
      : netMonthlyCash >= 0 && ops.monthlyRevenueValue > 0
      ? 'Profitable (Infinite)'
      : 'Set Cash & Expenses';

  const handleGenerateDoc = async () => {
    setIsGeneratingDoc(true);
    try {
      const content = await generateWorkspaceArtifact(venture, selectedArtifact, extraNotes);
      setGeneratedOutput(content);
    } catch (err) {
      toast.error(`The document couldn't be generated${err instanceof Error && err.message ? `: ${err.message}` : ''}.`);
    } finally {
      setIsGeneratingDoc(false);
    }
  };

  const handleConfirmBooking = async () => {
    if (!bookingExpert) return;

    if (isRazorpayConfigured()) {
      setIsPaying(true);
      const payRes = await initiateRazorpayPayment({
        kind: 'expert',
        itemId: bookingExpert.id,
        description: `${bookingExpert.category} — ${bookingExpert.deliverables}`,
        prefillEmail: user?.email || '',
        prefillName: user?.user_metadata?.full_name || 'Founder',
        ventureId: (venture as any)?.id || null,
        topic: bookingTopic.trim()
      });
      setIsPaying(false);

      if (payRes.status === 'cancelled') {
        setPaymentNotice('Razorpay checkout closed before completion.');
        return;
      }
      if (payRes.status === 'error') {
        const msg = payRes.message || 'Payment failed — the session was not booked.';
        setPaymentNotice(msg);
        toast.error(msg);
        return;
      }
      setPaymentNotice(`Payment verified (${payRes.paymentId}) for ${bookingExpert.name}!`);
      toast.success(`Payment confirmed — your session with ${bookingExpert.name} is booked.`);
    }

    bookExpertSession({
      expertId: bookingExpert.id,
      expertName: bookingExpert.name,
      specialty: bookingExpert.category,
      topic: bookingTopic.trim() || `${bookingExpert.deliverables}`
    });
    setBookingExpert(null);
    setBookingTopic('');
  };

  const [checkoutPlan, setCheckoutPlan] = useState<CheckoutPlan | null>(null);

  const handleSelectPlan = async (plan: CheckoutPlan) => {
    if (plan.name === 'Free / Explorer') {
      if (serverPlan && serverPlan.plan !== 'Free / Explorer' && serverPlan.paidUntil) {
        setPaymentNotice(
          `Your ${serverPlan.plan} plan is paid until ${new Date(serverPlan.paidUntil).toLocaleDateString()}; it will not renew automatically.`
        );
        return;
      }
      updateOperatingMetrics({ activePlan: plan.name as any });
      setPaymentNotice(`Switched Venture OS workspace to ${plan.name}.`);
      return;
    }
    if (!user) {
      setPaymentNotice('Sign in to purchase a plan.');
      openAuthModal('signin');
      return;
    }
    if (plan.name === 'Institutional') {
      setPaymentNotice('Institutional licenses are arranged directly — contact the Genesis team for a quote.');
      return;
    }
    if (!isRazorpayConfigured()) {
      setPaymentNotice('Online payments are not configured yet, so paid plans cannot be activated.');
      return;
    }

    // Review the exact charge first; the dialog opens Razorpay via payForPlan.
    track('checkout_opened', { props: { plan: plan.name } });
    setCheckoutPlan(plan);
  };

  const payForPlan = async (plan: CheckoutPlan) => {
    setIsPaying(true);
    const payRes = await initiateRazorpayPayment({
      kind: 'plan',
      itemId: plan.name,
      description: `${plan.name} plan`,
      prefillEmail: user?.email || '',
      prefillName: user?.user_metadata?.full_name || 'Founder'
    });
    setIsPaying(false);
    if (payRes.status === 'paid') {
      track('payment_completed', { props: { kind: 'plan', plan: plan.name } });
      updateOperatingMetrics({ activePlan: plan.name as any });
      fetchActivePlan().then(p => p && setServerPlan(p));
      setPaymentNotice(`Payment verified (${payRes.paymentId}) — welcome to ${plan.name}!`);
    }
    return payRes;
  };


  return (
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-16 px-4 sm:px-6 bg-canvas text-ink">
      <div className="w-full max-w-6xl mx-auto space-y-8 text-left">
        {/* Header & Tier Badge */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs text-brand block">
              Venture operating system • post-launch execution
            </span>
            <h1 className="font-display text-3xl font-medium tracking-tight text-ink">
              Run, measure & escalate to experts
            </h1>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <span className="px-3 py-1.5 rounded-full bg-ink/5 border border-ink/15 text-body">
              Plan: <strong className="text-brand">{activePlan}</strong>
            </span>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        {paymentNotice && (
          <div className="p-3 rounded-xl bg-positive/15 border border-positive/30 text-sm text-positive flex items-center justify-between gap-2">
            <span>{paymentNotice}</span>
            <button type="button" onClick={() => setPaymentNotice(null)} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-2 text-sm border-b border-ink/10 pb-3">
          {[
            { id: 'dashboard', label: 'Operating KPI Dashboard', icon: LayoutDashboard },
            { id: 'workspace', label: 'AI Workspace Copilot', icon: Wand2 },
            { id: 'experts', label: `Vetted Expert Directory (${VETTED_EXPERTS_DIRECTORY.length})`, icon: Users },
            { id: 'plans', label: 'OS Plans & Institutional', icon: CreditCard }
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all border ${
                  active
                    ? 'bg-brand text-on-brand border-transparent shadow-md'
                    : 'bg-surface text-muted border-ink/10 hover:text-ink'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* ============================================================ */}
        {/* TAB 1: LIVE OPERATING KPI DASHBOARD                          */}
        {/* ============================================================ */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Live KPI Input Cards: the money desk's actual figures replace the typed-in ones once it's in use. */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {desk ? (
                <MoneyTiles desk={desk} />
              ) : (
                <>
              <div className="p-4 rounded-2xl bg-surface/80 border border-ink/10 space-y-1.5">
                <label className="text-xs text-muted block">
                  Monthly revenue ({ops.currencySymbol})
                </label>
                <input
                  type="number"
                  value={ops.monthlyRevenueValue}
                  onChange={e => updateOperatingMetrics({ monthlyRevenueValue: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-lg bg-canvas border border-ink/15 text-base font-bold text-positive focus:outline-none focus:border-brand"
                />
              </div>

              <div className="p-4 rounded-2xl bg-surface/80 border border-ink/10 space-y-1.5">
                <label className="text-xs text-muted block">
                  Monthly expenses ({ops.currencySymbol})
                </label>
                <input
                  type="number"
                  value={ops.monthlyExpenseValue}
                  onChange={e => updateOperatingMetrics({ monthlyExpenseValue: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-lg bg-canvas border border-ink/15 text-base font-bold text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div className="p-4 rounded-2xl bg-surface/80 border border-ink/10 space-y-1.5">
                <label className="text-xs text-muted block">
                  Bank cash balance ({ops.currencySymbol})
                </label>
                <input
                  type="number"
                  value={ops.cashBalanceValue}
                  onChange={e => updateOperatingMetrics({ cashBalanceValue: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-lg bg-canvas border border-ink/15 text-base font-bold text-brand focus:outline-none focus:border-brand"
                />
              </div>
                </>
              )}

              <div className="p-4 rounded-2xl bg-surface/80 border border-ink/10 space-y-1.5">
                <label className="text-xs text-muted block">
                  Customers acquired
                </label>
                <input
                  type="number"
                  value={ops.customersAcquired}
                  onChange={e => updateOperatingMetrics({ customersAcquired: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-lg bg-canvas border border-ink/15 text-base font-bold text-ink focus:outline-none focus:border-brand"
                />
              </div>

              {!desk && (
              <div className="p-4 rounded-2xl bg-surface/80 border border-brand/35 space-y-1">
                <span className="text-xs text-brand block font-bold">Live runway & net burn</span>
                <div className="text-lg font-bold text-ink">
                  {typeof runwayMonths === 'number' ? `${runwayMonths} Months` : runwayMonths}
                </div>
                <span className={`text-sm font-bold block ${netMonthlyCash >= 0 ? 'text-positive' : 'text-negative'}`}>
                  {netMonthlyCash >= 0 ? `+${ops.currencySymbol}${netMonthlyCash.toLocaleString()}/mo profit` : `${ops.currencySymbol}${netMonthlyCash.toLocaleString()}/mo burn`}
                </span>
              </div>
              )}
            </div>
            {desk && (
              <p className="text-sm text-muted -mt-2">
                Sales, cash and runway come from your{' '}
                <button type="button" onClick={() => setStage('money')} className="font-semibold text-brand underline underline-offset-2">
                  Money desk
                </button>
                .
              </p>
            )}

            {/* Weekly Operating Review & Goals */}
            <GlassPanel padding="large" className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-brand">
                  Weekly operating review & goals
                </h3>
                <span className="text-xs text-muted">
                  Active pipeline leads:{' '}
                  <input
                    type="number"
                    value={ops.activePipelineLeads}
                    onChange={e => updateOperatingMetrics({ activePipelineLeads: Number(e.target.value) || 0 })}
                    className="w-14 px-1.5 py-0.5 rounded bg-ink/10 text-center text-ink"
                  />
                </span>
              </div>

              <div className="space-y-2">
                {ops.weeklyGoals.map(g => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => toggleWeeklyGoal(g.id)}
                    className="w-full p-3 rounded-xl bg-canvas border border-ink/10 flex items-center gap-3 text-left text-sm"
                  >
                    {g.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-positive shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-muted shrink-0" />
                    )}
                    <span className={g.completed ? 'line-through text-muted' : 'text-ink'}>
                      {g.title}
                    </span>
                  </button>
                ))}
              </div>

              <form
                onSubmit={e => {
                  e.preventDefault();
                  addWeeklyGoal(newGoalTitle);
                  setNewGoalTitle('');
                }}
                className="flex gap-2 pt-2"
              >
                <input
                  type="text"
                  value={newGoalTitle}
                  onChange={e => setNewGoalTitle(e.target.value)}
                  placeholder="Add weekly operating task (e.g. Follow up with 12 trial leads)..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-canvas border border-ink/15 text-sm text-ink focus:outline-none focus:border-brand"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl bg-brand text-on-brand text-sm font-bold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </form>
            </GlassPanel>

            {/* Keyed by venture, so switching ventures shows that venture's plan. */}
            <CheckInCard key={(venture as any).id || venture.startupDetails.name} />
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: AI WORKSPACE DOCUMENT & SOP COPILOT                   */}
        {/* ============================================================ */}
        {activeTab === 'workspace' && (
          <div className="space-y-5">
            <div className="p-3.5 rounded-xl bg-caution/10 border border-caution/25 flex items-start gap-2.5 text-sm text-body">
              <AlertTriangle className="w-4 h-4 text-caution shrink-0 mt-0.5" />
              <span>
                <strong>AI accuracy & liability notice:</strong> Drafts generated here accelerate execution, but should not be treated as formal legal, tax, or investment advice. Route regulated filings through our vetted CAs & Lawyers in the Expert Directory.
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 space-y-3">
                <label className="text-xs font-bold text-brand block">
                  Select artifact to draft
                </label>
                <div className="space-y-1.5">
                  {WORKSPACE_TEMPLATES.map(tmpl => (
                    <button
                      key={tmpl}
                      type="button"
                      onClick={() => setSelectedArtifact(tmpl)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm border transition-colors ${
                        selectedArtifact === tmpl
                          ? 'bg-brand text-on-brand font-bold border-transparent'
                          : 'bg-surface border-ink/10 text-body'
                      }`}
                    >
                      {tmpl}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={3}
                  value={extraNotes}
                  onChange={e => setExtraNotes(e.target.value)}
                  placeholder="Optional custom focus (e.g. target ₹2,999/mo pricing or highlight Bengaluru pilot results)..."
                  className="w-full p-3 rounded-xl bg-surface border border-ink/15 text-sm text-ink focus:outline-none"
                />

                <button
                  type="button"
                  onClick={handleGenerateDoc}
                  disabled={isGeneratingDoc}
                  className="w-full py-3 rounded-full text-sm font-bold bg-brand text-on-brand flex items-center justify-center gap-2 hover:scale-[1.02] transition-all disabled:opacity-50"
                >
                  {isGeneratingDoc ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                  {isGeneratingDoc ? 'Drafting Artifact...' : 'Generate Live Artifact'}
                </button>
              </div>

              <div className="lg:col-span-8">
                <GlassPanel padding="large" className="min-h-[380px] flex flex-col justify-between space-y-4">
                  <div className="flex items-center justify-between border-b border-ink/10 pb-2">
                    <span className="text-sm font-bold text-brand">{selectedArtifact}</span>
                    {generatedOutput && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(generatedOutput);
                          setCopiedDoc(true);
                          setTimeout(() => setCopiedDoc(false), 1800);
                        }}
                        className="inline-flex items-center gap-1 text-sm text-brand hover:underline"
                      >
                        {copiedDoc ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedDoc ? 'Copied' : 'Copy Draft'}
                      </button>
                    )}
                  </div>

                  {generatedOutput ? (
                    <div className="flex-1 overflow-y-auto max-h-[420px] pr-2">
                      <ChatMessageRenderer content={generatedOutput} isUser={false} />
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-sm text-muted text-center py-12">
                      Pick any document type on the left and click “Generate Live Artifact” to draft it grounded in your venture's DNA and metrics.
                    </div>
                  )}
                </GlassPanel>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: VETTED EXPERT MARKETPLACE DIRECTORY                   */}
        {/* ============================================================ */}
        {activeTab === 'experts' && (
          <ExpertsPanel
            bookedExperts={ops.bookedExperts}
            expertFilter={expertFilter}
            onFilterChange={setExpertFilter}
            onBook={setBookingExpert}
          />
        )}

        {/* ============================================================ */}
        {/* TAB 4: HYBRID SAAS & INSTITUTIONAL PRICING STRUCTURE         */}
        {/* ============================================================ */}
        {activeTab === 'plans' && (
          <PlansPanel activePlan={activePlan} paidUntil={serverPlan?.paidUntil || null} isPaying={isPaying} onSelect={handleSelectPlan} />
        )}

        {checkoutPlan && (
          <PlanCheckoutDialog
            plan={checkoutPlan}
            onPay={() => payForPlan(checkoutPlan)}
            onClose={() => setCheckoutPlan(null)}
            onDone={() => setCheckoutPlan(null)}
          />
        )}

        {bookingExpert && (
          <ExpertBookingDialog
            expert={bookingExpert}
            topic={bookingTopic}
            onTopicChange={setBookingTopic}
            paying={isPaying}
            paymentsEnabled={isRazorpayConfigured()}
            onConfirm={handleConfirmBooking}
            onCancel={() => setBookingExpert(null)}
          />
        )}

        {/* Bottom Navigation */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-between items-stretch sm:items-center pt-8 border-t border-ink/10">
          <span className="text-sm text-muted">
            Venture operating system active
          </span>

          <button
            onClick={() => setStage('roadmap')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-medium bg-brand text-on-brand shadow-xl transition-all hover:scale-105"
          >
            View 90-day brief & print dossier
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
