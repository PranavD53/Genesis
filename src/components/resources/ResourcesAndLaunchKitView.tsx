import React, { useState } from 'react';
import { useVenture } from '../../context/VentureContext';
import { GlassPanel } from '../ui/GlassPanel';
import {
  ArrowRight,
  Building2,
  Landmark,
  Megaphone,
  Cpu,
  Users,
  CheckCircle2,
  Circle,
  Copy,
  Check,
  Sparkles,
  Flag
} from 'lucide-react';

export const ResourcesAndLaunchKitView: React.FC = () => {
  const { venture, setStage, toggleResourceAccount } = useVenture();
  const res = venture.resourcesChecklist;
  const kit = venture.launchKit;
  const accounts = res?.accounts || [];
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const completedCount = accounts.filter(a => a.completed).length;
  const completionPercent = accounts.length > 0 ? Math.round((completedCount / accounts.length) * 100) : 0;

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const pillars = [
    {
      title: '1. Business Foundation',
      icon: Building2,
      detail:
        res?.foundationSummary ||
        'Choose legal entity (Proprietorship/LLP/Pvt Ltd), lock founder vesting & IP assignment, registered address & trademark.',
      items: ['Business Plan & Financial Model', 'Legal Entity & Statutory Records', 'Founder Agreement & IP Assignment']
    },
    {
      title: '2. Financial & Banking',
      icon: Landmark,
      detail:
        res?.bankingAndTaxSummary ||
        'Dedicated business bank account, bookkeeping software, PAN/GST tax setup, payment gateway, liability/cyber insurance & funding.',
      items: ['Separate Business Bank Account', 'Bookkeeping & Tax (GST/TDS)', 'Payment Gateway & Insurance']
    },
    {
      title: '3. Customers & Growth',
      icon: Megaphone,
      detail:
        res?.growthStackSummary ||
        'Company domain & email, clear website/landing page, CRM pipeline, analytics, Google Business/social/ads, helpdesk & sales deck.',
      items: ['Company Domain & Website', 'CRM, Analytics & Ad Accounts', 'Helpdesk, Pitch Deck & Contracts']
    },
    {
      title: '4. Product & Technology',
      icon: Cpu,
      detail:
        res?.productSecuritySummary ||
        'Prioritized roadmap, Git code repo, staging/prod cloud hosting, backups, password manager, 2FA, encryption & privacy policy.',
      items: ['Lean Product Roadmap & Git', 'Cloud Hosting, Backups & Monitoring', '2FA, Password Vault & Privacy Policy']
    },
    {
      title: '5. People & Operations',
      icon: Users,
      detail:
        res?.peopleOpsSummary ||
        'Hiring scorecards, NDAs/employment contracts, weekly task tracker, SOPs (sales/delivery/refunds) & CA/lawyer/mentor advisors.',
      items: ['Job Descriptions, NDAs & Payroll', 'SOPs (Delivery, Refunds, QC)', 'CA, Lawyer & Industry Advisors']
    }
  ];

  return (
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-16 px-4 sm:px-6 bg-canvas text-ink">
      <div className="w-full max-w-6xl mx-auto space-y-10 text-left">
        {/* Header */}
        <div className="space-y-3">
          <span className="text-xs text-brand block">
            Resources, accounts checklist & launch kit
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
            Every account, legal foundation & asset to launch cleanly
          </h1>
        </div>

        {/* 5 RESOURCE & INFRASTRUCTURE PILLARS */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          {pillars.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-surface/80 border border-ink/10 space-y-3"
              >
                <div className="flex items-center gap-2 text-brand">
                  <Icon className="w-4 h-4 shrink-0" />
                  <h3 className="text-sm font-bold text-ink">
                    {pillar.title}
                  </h3>
                </div>
                <p className="text-sm text-muted leading-relaxed">
                  {pillar.detail}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {pillar.items.map((tag, ti) => (
                    <span key={ti} className="px-2 py-0.5 rounded bg-ink/5 border border-ink/10 text-xs text-body">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}

          {/* India Specific Support Card */}
          {kit?.indiaSupport?.isApplicable && (
            <div className="p-5 rounded-2xl bg-positive/10 border border-positive/30 space-y-3">
              <div className="flex items-center gap-2 text-positive">
                <Flag className="w-4 h-4 shrink-0" />
                <h3 className="text-sm font-bold">6. India Startup India & DPIIT support</h3>
              </div>
              <p className="text-sm text-body leading-relaxed">
                {kit.indiaSupport.dpiitGuidance}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {kit.indiaSupport.schemes.map((s, i) => (
                  <span key={i} className="px-2 py-0.5 rounded bg-positive/20 text-positive text-xs font-bold">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* INTERACTIVE COMPANY ACCOUNTS & ACCESS CHECKLIST */}
        <GlassPanel padding="large" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-ink/10 pb-3">
            <div>
              <h2 className="text-sm font-bold text-brand">
                Company accounts & access checklist
              </h2>
              <p className="text-sm text-muted mt-0.5">
                Create all business accounts using a company email address—never personal Gmail—and store credentials in a password manager with 2FA.
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-lg font-bold text-ink">
                {completedCount}/{accounts.length} Setup ({completionPercent}%)
              </span>
            </div>
          </div>

          <div className="w-full h-2 bg-ink/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand transition-all duration-300"
              style={{ width: `${completionPercent}%` }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            {accounts.map(acc => (
              <button
                key={acc.id}
                type="button"
                onClick={() => toggleResourceAccount(acc.id)}
                className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all ${
                  acc.completed
                    ? 'bg-positive/10 border-positive/30 opacity-80'
                    : 'bg-canvas border-ink/10 hover:border-brand/40'
                }`}
              >
                {acc.completed ? (
                  <CheckCircle2 className="w-4 h-4 text-positive shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-muted shrink-0 mt-0.5" />
                )}
                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-sm font-bold ${acc.completed ? 'line-through text-muted' : 'text-ink'}`}>
                      {acc.accountName}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-ink/10 text-muted shrink-0">
                      {acc.priority}
                    </span>
                  </div>
                  <p className="text-sm text-muted">
                    {acc.purpose}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </GlassPanel>

        {/* LAUNCH KIT ARTIFACTS */}
        {kit && (
          <div className="space-y-4 text-sm">
            <span className="text-xs text-brand font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Ready-to-use venture launch kit
            </span>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Entity & Registration Checklist */}
              <div className="p-5 rounded-2xl bg-surface/80 border border-ink/10 space-y-3">
                <span className="text-xs font-bold text-brand block">
                  Recommended entity & incorporation steps
                </span>
                <p className="text-sm font-bold text-ink">
                  {kit.recommendedEntity}
                </p>
                <ol className="list-decimal pl-4 space-y-1.5 text-sm text-body">
                  {(kit.registrationSteps || []).map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              </div>

              {/* Website Copy & Sales Pitch */}
              <div className="p-5 rounded-2xl bg-surface/80 border border-ink/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-brand">
                    Website hero & sales pitch
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('hero', `${kit.websiteHeroCopy}\n\nPitch: ${kit.salesPitchOneLiner}`)}
                    className="inline-flex items-center gap-1 text-xs text-brand hover:underline"
                  >
                    {copiedKey === 'hero' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedKey === 'hero' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-sm font-bold text-ink">
                  “{kit.websiteHeroCopy}”
                </p>
                <p className="text-sm text-body">
                  <strong>Brand Brief:</strong> {kit.brandBrief}
                </p>
                <p className="text-sm text-body">
                  <strong>1-Liner Pitch:</strong> {kit.salesPitchOneLiner}
                </p>
              </div>

              {/* Cold Outreach Email */}
              <div className="p-5 rounded-2xl bg-surface/80 border border-ink/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-brand">
                    First-customer outreach template
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('email', kit.coldOutreachTemplate)}
                    className="inline-flex items-center gap-1 text-xs text-brand hover:underline"
                  >
                    {copiedKey === 'email' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedKey === 'email' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="p-3 rounded-xl bg-canvas text-sm text-body leading-relaxed">
                  {kit.coldOutreachTemplate}
                </p>
              </div>

              {/* Onboarding & Invoice/Contract Notes */}
              <div className="p-5 rounded-2xl bg-surface/80 border border-ink/10 space-y-2">
                <span className="text-xs font-bold text-brand block">
                  Invoicing, contracts & onboarding flow
                </span>
                <p className="text-sm text-muted leading-relaxed">{kit.invoiceAndContractNotes}</p>
                <ul className="list-disc pl-4 space-y-1 text-sm text-ink pt-1">
                  {(kit.customerOnboardingFlow || []).map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* BOTTOM NAVIGATION */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-between items-stretch sm:items-center pt-8 border-t border-ink/10">
          <span className="text-sm text-muted">Resources & launch kit ready</span>

          <button
            onClick={() => setStage('operate')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-medium bg-brand text-on-brand shadow-xl transition-all hover:scale-105"
          >
            Open live operating OS & expert marketplace
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
