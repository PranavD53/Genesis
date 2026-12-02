import React, { useState } from 'react';
import { useVenture } from '../../context/VentureContext';
import { useAuth } from '../../context/AuthContext';
import { GlassPanel } from '../ui/GlassPanel';
import { ChatMessageRenderer } from '../cofounder/ChatMessageRenderer';
import {
  generateWorkspaceArtifact,
  initiateRazorpayPayment,
  isRazorpayConfigured
} from '../../services/api';
import { VETTED_EXPERTS_DIRECTORY, VENTURE_OS_PLANS, VettedExpert } from '../../data/ventureOsCatalog';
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
  ArrowRight,
  Star,
  Calendar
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
  const { user } = useAuth();
  const [expertFilter, setExpertFilter] = useState<string>('All');
  const [bookingExpert, setBookingExpert] = useState<VettedExpert | null>(null);
  const [bookingTopic, setBookingTopic] = useState('');
  const [paymentNotice, setPaymentNotice] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);

  const ops = venture.operatingMetrics || {
    monthlyRevenueValue: 0,
    monthlyExpenseValue: 0,
    cashBalanceValue: 0,
    customersAcquired: 0,
    activePipelineLeads: 0,
    currencySymbol: 'â‚¹',
    weeklyGoals: [],
    bookedExperts: [],
    activePlan: 'Free / Explorer'
  };

  const netMonthlyCash = ops.monthlyRevenueValue - ops.monthlyExpenseValue;
  const runwayMonths =
    netMonthlyCash < 0 && ops.cashBalanceValue > 0
      ? Math.round((ops.cashBalanceValue / Math.abs(netMonthlyCash)) * 10) / 10
      : netMonthlyCash >= 0 && ops.monthlyRevenueValue > 0
      ? 'Profitable (Infinite)'
      : 'Set Cash & Expenses';

  const handleGenerateDoc = async () => {
    setIsGeneratingDoc(true);
    const content = await generateWorkspaceArtifact(venture, selectedArtifact, extraNotes);
    setGeneratedOutput(content);
    setIsGeneratingDoc(false);
  };

  const handleConfirmBooking = async () => {
    if (!bookingExpert) return;
    const numericRate = Number(bookingExpert.rate.replace(/[^\d]/g, '')) || 1499;

    if (isRazorpayConfigured()) {
      setIsPaying(true);
      const payRes = await initiateRazorpayPayment({
        amountInInr: numericRate,
        title: `Expert Session: ${bookingExpert.name}`,
        description: `${bookingExpert.category} â€” ${bookingExpert.deliverables}`,
        prefillEmail: user?.email || '',
        prefillName: user?.user_metadata?.full_name || 'Founder'
      });
      setIsPaying(false);

      if (payRes.status === 'cancelled') {
        setPaymentNotice('Razorpay checkout closed before completion.');
        return;
      }
      if (payRes.status === 'paid') {
        setPaymentNotice(`Razorpay Test Payment Confirmed (${payRes.paymentId}) for ${bookingExpert.name}!`);
      }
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

  const handleSelectPlan = async (plan: { name: string; price: string }) => {
    if (plan.name === 'Free / Explorer' || plan.name === 'Institutional' || !isRazorpayConfigured()) {
      updateOperatingMetrics({ activePlan: plan.name as any });
      setPaymentNotice(`Switched Venture OS workspace to ${plan.name}.`);
      return;
    }

    const numericPrice = Number(plan.price.replace(/[^\d]/g, '').slice(0, 4)) || 999;
    setIsPaying(true);
    const payRes = await initiateRazorpayPayment({
      amountInInr: numericPrice,
      title: `Genesis OS â€” ${plan.name} Plan`,
      description: `Monthly Subscription Upgrade (${plan.price})`,
      prefillEmail: user?.email || '',
      prefillName: user?.user_metadata?.full_name || 'Founder'
    });
    setIsPaying(false);

    if (payRes.status === 'paid') {
      updateOperatingMetrics({ activePlan: plan.name as any });
      setPaymentNotice(`Razorpay Subscription Payment Confirmed (${payRes.paymentId}) â€” Welcome to ${plan.name}!`);
    } else if (payRes.status === 'error') {
      setPaymentNotice(payRes.message || 'Could not start Razorpay checkout.');
    }
  };

  const categories = ['All', 'Accounting / CA', 'Legal & IP', 'Design', 'Engineering', 'Marketing', 'Fundraising'];
  const visibleExperts =
    expertFilter === 'All'
      ? VETTED_EXPERTS_DIRECTORY
      : VETTED_EXPERTS_DIRECTORY.filter(e => e.category === expertFilter);

  return (
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-16 px-6 bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
      <div className="w-full max-w-6xl mx-auto space-y-8 text-left">
        {/* Header & Tier Badge */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-mono uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] block">
              VENTURE OPERATING SYSTEM â€¢ POST-LAUNCH EXECUTION
            </span>
            <h1 className="text-3xl font-medium tracking-tight text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
              RUN, MEASURE & ESCALATE TO EXPERTS
            </h1>
          </div>

          <div className="flex items-center gap-2 font-mono text-sm">
            <span className="px-3 py-1.5 rounded-full bg-white/5 border border-white/15 text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32]">
              Plan: <strong className="text-[#B8A7FF]">{ops.activePlan}</strong>
            </span>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        {paymentNotice && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-sm font-mono text-emerald-300 flex items-center justify-between gap-2">
            <span>{paymentNotice}</span>
            <button type="button" onClick={() => setPaymentNotice(null)} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-2 font-mono text-sm border-b border-white/10 dark:border-white/10 light:border-[#E6D9C4] pb-3">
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
                    ? 'bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] border-transparent shadow-md'
                    : 'bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] text-[#A7A7AD] border-white/10 dark:border-white/10 light:border-[#E6D9C4] hover:text-white'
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
          <div className="space-y-6 font-mono">
            {/* Live KPI Input Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="p-4 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE] border border-white/10 space-y-1.5">
                <label className="text-xs uppercase text-[#A7A7AD] block">
                  MONTHLY REVENUE ({ops.currencySymbol})
                </label>
                <input
                  type="number"
                  value={ops.monthlyRevenueValue}
                  onChange={e => updateOperatingMetrics({ monthlyRevenueValue: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-lg bg-[#050505] dark:bg-[#050505] light:bg-white border border-white/15 text-base font-bold text-emerald-400 focus:outline-none focus:border-[#B8A7FF]"
                />
              </div>

              <div className="p-4 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE] border border-white/10 space-y-1.5">
                <label className="text-xs uppercase text-[#A7A7AD] block">
                  MONTHLY EXPENSES ({ops.currencySymbol})
                </label>
                <input
                  type="number"
                  value={ops.monthlyExpenseValue}
                  onChange={e => updateOperatingMetrics({ monthlyExpenseValue: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-lg bg-[#050505] dark:bg-[#050505] light:bg-white border border-white/15 text-base font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none focus:border-[#B8A7FF]"
                />
              </div>

              <div className="p-4 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE] border border-white/10 space-y-1.5">
                <label className="text-xs uppercase text-[#A7A7AD] block">
                  BANK CASH BALANCE ({ops.currencySymbol})
                </label>
                <input
                  type="number"
                  value={ops.cashBalanceValue}
                  onChange={e => updateOperatingMetrics({ cashBalanceValue: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-lg bg-[#050505] dark:bg-[#050505] light:bg-white border border-white/15 text-base font-bold text-[#B8A7FF] focus:outline-none focus:border-[#B8A7FF]"
                />
              </div>

              <div className="p-4 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE] border border-white/10 space-y-1.5">
                <label className="text-xs uppercase text-[#A7A7AD] block">
                  CUSTOMERS ACQUIRED
                </label>
                <input
                  type="number"
                  value={ops.customersAcquired}
                  onChange={e => updateOperatingMetrics({ customersAcquired: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-lg bg-[#050505] dark:bg-[#050505] light:bg-white border border-white/15 text-base font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none focus:border-[#B8A7FF]"
                />
              </div>

              <div className="p-4 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE] border border-[#B8A7FF]/35 space-y-1">
                <span className="text-xs uppercase text-[#B8A7FF] block font-bold">LIVE RUNWAY & NET BURN</span>
                <div className="text-lg font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                  {typeof runwayMonths === 'number' ? `${runwayMonths} Months` : runwayMonths}
                </div>
                <span className={`text-sm font-bold block ${netMonthlyCash >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {netMonthlyCash >= 0 ? `+${ops.currencySymbol}${netMonthlyCash.toLocaleString()}/mo profit` : `${ops.currencySymbol}${netMonthlyCash.toLocaleString()}/mo burn`}
                </span>
              </div>
            </div>

            {/* Weekly Operating Review & Goals */}
            <GlassPanel padding="large" className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#B8A7FF]">
                  WEEKLY OPERATING REVIEW & GOALS
                </h3>
                <span className="text-xs text-[#A7A7AD]">
                  Active Pipeline Leads:{' '}
                  <input
                    type="number"
                    value={ops.activePipelineLeads}
                    onChange={e => updateOperatingMetrics({ activePipelineLeads: Number(e.target.value) || 0 })}
                    className="w-14 px-1.5 py-0.5 rounded bg-white/10 text-center text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]"
                  />
                </span>
              </div>

              <div className="space-y-2">
                {ops.weeklyGoals.map(g => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => toggleWeeklyGoal(g.id)}
                    className="w-full p-3 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 flex items-center gap-3 text-left text-sm"
                  >
                    {g.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#A7A7AD] shrink-0" />
                    )}
                    <span className={g.completed ? 'line-through text-[#A7A7AD]' : 'text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]'}>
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
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-white border border-white/15 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none focus:border-[#B8A7FF]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl bg-[#B8A7FF] text-[#050505] text-sm font-bold uppercase"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </form>
            </GlassPanel>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: AI WORKSPACE DOCUMENT & SOP COPILOT                   */}
        {/* ============================================================ */}
        {activeTab === 'workspace' && (
          <div className="space-y-5 font-mono">
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-2.5 text-sm text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32]">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>AI Accuracy & Liability Notice:</strong> Drafts generated here accelerate execution, but should not be treated as formal legal, tax, or investment advice. Route regulated filings through our vetted CAs & Lawyers in the Expert Directory.
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 space-y-3">
                <label className="text-xs uppercase font-bold text-[#B8A7FF] block">
                  SELECT ARTIFACT TO DRAFT
                </label>
                <div className="space-y-1.5">
                  {WORKSPACE_TEMPLATES.map(tmpl => (
                    <button
                      key={tmpl}
                      type="button"
                      onClick={() => setSelectedArtifact(tmpl)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm border transition-colors ${
                        selectedArtifact === tmpl
                          ? 'bg-[#B8A7FF] text-[#050505] font-bold border-transparent'
                          : 'bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] border-white/10 text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32]'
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
                  placeholder="Optional custom focus (e.g. target â‚¹2,999/mo pricing or highlight Bengaluru pilot results)..."
                  className="w-full p-3 rounded-xl bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-white border border-white/15 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none"
                />

                <button
                  type="button"
                  onClick={handleGenerateDoc}
                  disabled={isGeneratingDoc}
                  className="w-full py-3 rounded-full text-sm font-bold uppercase bg-[#B8A7FF] text-[#050505] flex items-center justify-center gap-2 hover:scale-[1.02] transition-all disabled:opacity-50"
                >
                  {isGeneratingDoc ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                  {isGeneratingDoc ? 'Drafting Artifact...' : 'Generate Live Artifact'}
                </button>
              </div>

              <div className="lg:col-span-8">
                <GlassPanel padding="large" className="min-h-[380px] flex flex-col justify-between space-y-4">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-sm font-bold text-[#B8A7FF]">{selectedArtifact}</span>
                    {generatedOutput && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(generatedOutput);
                          setCopiedDoc(true);
                          setTimeout(() => setCopiedDoc(false), 1800);
                        }}
                        className="inline-flex items-center gap-1 text-sm text-[#B8A7FF] hover:underline"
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
                    <div className="flex-1 flex items-center justify-center text-sm text-[#A7A7AD] text-center py-12">
                      Pick any document type on the left and click â€œGenerate Live Artifactâ€ to draft it grounded in your venture's DNA and metrics.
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
          <div className="space-y-6 font-mono">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold uppercase text-[#B8A7FF]">
                  EXPERT ESCALATION: VETTED CAs, LAWYERS, DESIGNERS, ENGINEERS & MENTORS
                </h2>
                <p className="text-sm text-[#A7A7AD]">
                  Book standardized deliverable sessions when regulated filings, brand design, or technical architecture need human expertise.
                </p>
              </div>
            </div>

            {ops.bookedExperts.length > 0 && (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-2 text-sm">
                <span className="text-xs font-bold uppercase text-emerald-400 block">
                  BOOKED EXPERT SESSIONS ({ops.bookedExperts.length})
                </span>
                {ops.bookedExperts.map((b, i) => (
                  <div key={i} className="flex flex-wrap justify-between gap-2 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                    <span>
                      <strong>{b.expertName}</strong> ({b.specialty}) â€” {b.topic}
                    </span>
                    <span className="text-emerald-400">Requested ({b.bookedAt})</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 text-xs">
              {categories.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setExpertFilter(cat)}
                  className={`px-3 py-1.5 rounded-full border ${
                    expertFilter === cat
                      ? 'bg-[#B8A7FF] text-[#050505] font-bold border-transparent'
                      : 'bg-white/5 border-white/10 text-[#A7A7AD]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              {visibleExperts.map(exp => (
                <div
                  key={exp.id}
                  className="p-5 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#B8A7FF]/20 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15] text-xs font-bold uppercase">
                        {exp.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-amber-400 font-bold">
                        <Star className="w-3 h-3 fill-amber-400" /> {exp.rating}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                        {exp.name}
                      </h3>
                      <p className="text-sm text-[#A7A7AD]">{exp.role}</p>
                    </div>

                    <p className="text-xs text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#58724A]">
                      {exp.experience} â€¢ {exp.city}
                    </p>

                    <div className="p-2.5 rounded-lg bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] text-sm text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32]">
                      <span className="text-xs uppercase text-[#A7A7AD] block">Standard Deliverable:</span>
                      {exp.deliverables}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <span className="font-bold text-emerald-400">{exp.rate}</span>
                    <button
                      type="button"
                      onClick={() => setBookingExpert(exp)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-bold uppercase bg-[#B8A7FF] text-[#050505] hover:scale-105 transition-transform"
                    >
                      <Calendar className="w-3 h-3" />
                      Book Session
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: HYBRID SAAS & INSTITUTIONAL PRICING STRUCTURE         */}
        {/* ============================================================ */}
        {activeTab === 'plans' && (
          <div className="space-y-5 font-mono text-sm">
            <div>
              <h2 className="text-sm font-bold uppercase text-[#B8A7FF]">
                VENTURE OPERATING SYSTEM TIERS & INSTITUTIONAL PORTAL
              </h2>
              <p className="text-sm text-[#A7A7AD]">
                Hybrid subscription + outcome-based expert services built for individual founders and incubator cohorts.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {VENTURE_OS_PLANS.map(plan => {
                const isSelected = ops.activePlan === plan.name;
                return (
                  <div
                    key={plan.name}
                    className={`p-5 rounded-2xl border flex flex-col justify-between space-y-4 ${
                      plan.recommended
                        ? 'bg-[#B8A7FF]/12 border-[#B8A7FF]'
                        : 'bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE] border-white/10 dark:border-white/10 light:border-[#E6D9C4]'
                    }`}
                  >
                    <div className="space-y-2">
                      <span className="text-xs uppercase text-[#A7A7AD] block">{plan.targetUser}</span>
                      <h3 className="text-base font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                        {plan.name}
                      </h3>
                      <div className="text-sm font-bold text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15]">
                        {plan.price}
                      </div>
                      <p className="text-sm text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#58724A] leading-relaxed">
                        {plan.includes}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isPaying}
                      onClick={() => handleSelectPlan(plan)}
                      className={`w-full py-2 rounded-full text-xs font-bold uppercase transition-all ${
                        isSelected
                          ? 'bg-emerald-500 text-black'
                          : 'bg-white/10 hover:bg-[#B8A7FF] hover:text-black text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]'
                      }`}
                    >
                      {isSelected ? 'âœ“ Active Plan' : plan.price === 'â‚¹0 / mo' ? 'Use Free Tier' : 'Upgrade (Razorpay)'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Expert Booking Modal */}
        {bookingExpert && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 font-mono">
            <div className="w-full max-w-md rounded-2xl bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/15 p-6 space-y-4">
              <h3 className="text-base font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                Book {bookingExpert.name}
              </h3>
              <p className="text-sm text-[#A7A7AD]">
                {bookingExpert.role} â€¢ <strong>{bookingExpert.rate}</strong>
              </p>
              <textarea
                rows={3}
                value={bookingTopic}
                onChange={e => setBookingTopic(e.target.value)}
                placeholder={`What deliverable do you want help with? (Default: ${bookingExpert.deliverables})`}
                className="w-full p-3 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-white border border-white/15 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBookingExpert(null)}
                  className="px-4 py-2 rounded-xl text-sm text-[#A7A7AD]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isPaying}
                  onClick={handleConfirmBooking}
                  className="px-5 py-2 rounded-xl text-sm font-bold uppercase bg-[#B8A7FF] text-[#050505] disabled:opacity-50"
                >
                  {isPaying ? 'Opening Razorpay...' : isRazorpayConfigured() ? `Book & Pay (${bookingExpert.rate})` : 'Confirm Booking Request'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Navigation */}
        <div className="flex justify-between items-center pt-8 border-t border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
          <span className="text-sm font-mono text-[#A7A7AD]">
            Venture Operating System Active
          </span>

          <button
            onClick={() => setStage('roadmap')}
            className="inline-flex items-center gap-2 px-8 py-3 rounded-full text-sm font-mono font-medium tracking-wider uppercase bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] dark:text-[#050505] light:text-[#304B32] shadow-xl transition-all hover:scale-105"
          >
            VIEW 90-DAY BRIEF & PRINT DOSSIER
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
