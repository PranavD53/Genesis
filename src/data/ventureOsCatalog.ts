import { ResourceChecklistAccount, RiskDimensionItem } from '../types/venture';

export interface VettedExpert {
  id: string;
  name: string;
  role: string;
  category: 'Accounting / CA' | 'Legal & IP' | 'Design' | 'Engineering' | 'Marketing' | 'Fundraising';
  experience: string;
  city: string;
  rate: string;
  rating: string;
  deliverables: string;
}

export const VETTED_EXPERTS_DIRECTORY: VettedExpert[] = [
  {
    id: 'exp-ca-1',
    name: 'Raghavendra Iyer, FCA',
    role: 'Chartered Accountant & DPIIT Advisor',
    category: 'Accounting / CA',
    experience: '11 yrs • 140+ startups advised',
    city: 'Bengaluru / Remote',
    rate: '₹1,499 / session',
    rating: '4.9',
    deliverables: 'Entity registration, GST/TDS setup, DPIIT tax exemption & MIS sheet'
  },
  {
    id: 'exp-ca-2',
    name: 'Meera Deshmukh, CA',
    role: 'Financial Modeling & Unit Economics Lead',
    category: 'Accounting / CA',
    experience: '8 yrs • SaaS & D2C finance',
    city: 'Mumbai / Remote',
    rate: '₹1,999 / session',
    rating: '4.9',
    deliverables: '12–24 month cash-flow forecast, investor-ready financial model & burn tracking'
  },
  {
    id: 'exp-law-1',
    name: 'Adv. Vikramaditya Rao',
    role: 'Startup Counsel & IPR Attorney',
    category: 'Legal & IP',
    experience: '9 yrs • Startup & IP Law',
    city: 'Delhi NCR / Remote',
    rate: '₹2,499 / session',
    rating: '4.8',
    deliverables: 'Co-founder vesting agreements, NDAs, IP assignment, Trademark filing'
  },
  {
    id: 'exp-law-2',
    name: 'Nandini Kulkarni',
    role: 'Compliance & Privacy Specialist',
    category: 'Legal & IP',
    experience: '7 yrs • Contracts & DPDP',
    city: 'Pune / Remote',
    rate: '₹1,799 / session',
    rating: '4.9',
    deliverables: 'Terms of Service, Privacy Policy, Customer MSAs & licensing checklist'
  },
  {
    id: 'exp-des-1',
    name: 'Aarav Sen',
    role: 'Product Designer & Brand Architect',
    category: 'Design',
    experience: '6 yrs • B2C & SaaS UI/UX',
    city: 'Bengaluru / Remote',
    rate: '₹1,599 / session',
    rating: '4.9',
    deliverables: 'High-converting landing page wireframe, brand identity & pitch deck visual polish'
  },
  {
    id: 'exp-des-2',
    name: 'Sana Mirza',
    role: 'Packaging & D2C Experience Lead',
    category: 'Design',
    experience: '5 yrs • Consumer Brands',
    city: 'Hyderabad / Remote',
    rate: '₹1,299 / session',
    rating: '4.8',
    deliverables: 'Consumer onboarding flow, product packaging & visual ad creatives'
  },
  {
    id: 'exp-eng-1',
    name: 'Karthik Subramanian',
    role: 'MVP & Cloud Systems Architect',
    category: 'Engineering',
    experience: '10 yrs • Full-Stack & AI',
    city: 'Chennai / Remote',
    rate: '₹2,199 / session',
    rating: '5.0',
    deliverables: '30-day MVP architecture, Supabase/cloud setup, CI/CD & security audit'
  },
  {
    id: 'exp-eng-2',
    name: 'Priya Nair',
    role: 'Payments, Automation & No-Code Lead',
    category: 'Engineering',
    experience: '6 yrs • Fast MVP Builds',
    city: 'Kochi / Remote',
    rate: '₹1,499 / session',
    rating: '4.8',
    deliverables: 'Razorpay/Stripe billing integration, CRM automation & WhatsApp bot workflows'
  },
  {
    id: 'exp-mkt-1',
    name: 'Rohan Malhotra',
    role: 'Performance Marketing & CAC Strategist',
    category: 'Marketing',
    experience: '8 yrs • ₹12Cr+ ad spend managed',
    city: 'Gurugram / Remote',
    rate: '₹1,799 / session',
    rating: '4.9',
    deliverables: 'Meta/Google Search campaign setup, 3 ad test hooks & CAC payback model'
  },
  {
    id: 'exp-mkt-2',
    name: 'Ananya Chatterjee',
    role: 'B2B Outbound & Early Customer Coach',
    category: 'Marketing',
    experience: '7 yrs • 0-to-100 B2B sales',
    city: 'Kolkata / Remote',
    rate: '₹1,499 / session',
    rating: '4.8',
    deliverables: 'Cold email sequences, first 20 customer interview playbook & sales deck script'
  },
  {
    id: 'exp-fund-1',
    name: 'Siddharth Bansal',
    role: 'Seed Fundraising & SISFS Grant Mentor',
    category: 'Fundraising',
    experience: '12 yrs • Ex-Founder & Angel',
    city: 'Bengaluru / Remote',
    rate: '₹2,999 / session',
    rating: '4.9',
    deliverables: 'SISFS grant application review, angel deck critique & investor readiness audit'
  },
  {
    id: 'exp-fund-2',
    name: 'Devika Joshi',
    role: 'Debt, MSME Loans & Non-Dilutive Capital',
    category: 'Fundraising',
    experience: '9 yrs • Bank & Venture Debt',
    city: 'Ahmedabad / Remote',
    rate: '₹1,499 / session',
    rating: '4.8',
    deliverables: 'CGTMSE/Mudra loan DPR preparation & non-dilutive working capital strategy'
  }
];

/**
 * The amount actually charged for a catalog price string: its first number in rupees
 * ("₹999 – ₹1,999 / mo" -> 999). Shared by the server (which prices orders) and the checkout dialog.
 */
export function chargeAmountInr(price: string): number {
  const m = String(price || '').match(/\d[\d,]*/);
  return m ? Number(m[0].replace(/,/g, '')) : 0;
}

export const VENTURE_OS_PLANS = [
  {
    name: 'Free / Explorer',
    targetUser: 'Idea-stage founder',
    price: '₹0 / mo',
    includes: 'Conversational intake, basic risk & market assessment, starter templates, limited AI credits'
  },
  {
    name: 'Starter',
    targetUser: 'Pre-launch founder',
    price: '₹999 – ₹1,999 / mo',
    includes: 'Validation sprint toolkit, lean business plan, 90-day launch checklist, limited expert credits'
  },
  {
    name: 'Growth',
    targetUser: 'Operating founder',
    price: '₹2,999 – ₹4,999 / mo',
    includes: 'Full operating dashboard, 12–24 month financial tools, unlimited AI workspace, priority support',
    recommended: true
  },
  {
    name: 'Pro / Fundraise',
    targetUser: 'Scaling founder',
    price: '₹7,999 – ₹14,999 / mo',
    includes: 'Investor pitch materials, advanced financial modeling, curated expert sessions, fundraising support'
  },
  {
    name: 'Institutional',
    targetUser: 'Incubators, colleges & corporates',
    price: 'Custom annual license',
    includes: 'Cohort dashboard, mentor management, white-labeled portal, cohort analytics & reporting'
  }
];

export const BASELINE_COMPANY_ACCOUNTS: ResourceChecklistAccount[] = [
  {
    id: 'acc-email',
    category: 'Business Foundation',
    accountName: 'Company Domain, Website & Branded Email',
    purpose: 'Use official founder@company.com instead of personal Gmail across all legal, banking & vendor portals.',
    priority: 'Day 1',
    completed: false
  },
  {
    id: 'acc-entity',
    category: 'Business Foundation',
    accountName: 'Company Registration, Founder Agreement & DPIIT',
    purpose: 'LLP / Pvt Ltd / Proprietorship incorporation, equity vesting & IP assignment + Startup India DPIIT.',
    priority: 'Day 1',
    completed: false
  },
  {
    id: 'acc-bank',
    category: 'Financial & Banking',
    accountName: 'Dedicated Business Bank Account & Payment Gateway',
    purpose: 'Strict separation of personal and company cash + Razorpay / Stripe / UPI billing & refunds.',
    priority: 'Day 1',
    completed: false
  },
  {
    id: 'acc-tax',
    category: 'Financial & Banking',
    accountName: 'Accounting Software & Tax Registrations (PAN/GST)',
    purpose: 'Zoho Books / Tally / QuickBooks bookkeeping, invoicing, GST/VAT & TDS reconciliation.',
    priority: 'Pre-Launch',
    completed: false
  },
  {
    id: 'acc-insure',
    category: 'Financial & Banking',
    accountName: 'Business Insurance & Legal E-Signature Account',
    purpose: 'Liability/cyber/product insurance as applicable + DocuSign/e-sign & structured contract archive.',
    priority: 'Scale',
    completed: false
  },
  {
    id: 'acc-crm',
    category: 'Customers & Growth',
    accountName: 'CRM, Email Marketing, Analytics & Google Business',
    purpose: 'Track leads/pipeline, conversion analytics (GA4/PostHog), Google Business Profile & ad accounts.',
    priority: 'Pre-Launch',
    completed: false
  },
  {
    id: 'acc-support',
    category: 'Customers & Growth',
    accountName: 'Social Handles & Customer Support Helpdesk',
    purpose: 'Consistent social brand handles, shared support inbox, FAQ/knowledge base & refund SOP.',
    priority: 'Pre-Launch',
    completed: false
  },
  {
    id: 'acc-cloud',
    category: 'Product & Tech',
    accountName: 'Cloud Hosting, Code Repository & Error Monitoring',
    purpose: 'GitHub/GitLab repo with access control, staging/prod cloud environments, backups & error logging.',
    priority: 'Day 1',
    completed: false
  },
  {
    id: 'acc-sec',
    category: 'Product & Tech',
    accountName: 'Company Password Manager & 2FA Enforcement',
    purpose: '1Password/Bitwarden vault for all company credentials + mandatory 2FA & data privacy policy.',
    priority: 'Day 1',
    completed: false
  },
  {
    id: 'acc-ops',
    category: 'People & Ops',
    accountName: 'Project Tracker, HR Templates & Payroll Account',
    purpose: 'Weekly task tracker, decision log, NDAs/IP assignment templates, SOP library & payroll setup.',
    priority: 'Pre-Launch',
    completed: false
  }
];

export function buildBaselineRiskMatrix(industry: string, location: string): RiskDimensionItem[] {
  return [
    {
      area: 'Market',
      severity: 'Critical',
      risksChallenges: `Unclear real customer need, weak product-market fit, or shifting buyer demand in ${industry || 'your sector'}.`,
      whatToDo: 'Interview 20–50 prospective customers, run a small paid pre-order/pilot offer, and measure willingness to pay before scaling.'
    },
    {
      area: 'Financial',
      severity: 'Critical',
      risksChallenges: 'Running out of cash, underestimating working capital, slow revenue collection, poor pricing, or difficulty raising funds.',
      whatToDo: 'Maintain a 12–24 month cash forecast, strictly separate personal and business bank accounts, and track monthly burn & runway weekly.'
    },
    {
      area: 'Product',
      severity: 'High',
      risksChallenges: 'Overbuilding features nobody pays for, technical debt, delivery delays, poor quality, or security/data breaches.',
      whatToDo: 'Ship the smallest MVP solving the core problem, collect real user feedback, enforce 2FA/backups, and build only validated features.'
    },
    {
      area: 'Operations',
      severity: 'High',
      risksChallenges: 'Supplier failures, delivery delays, inconsistent workflows, or inability to serve sudden demand spikes.',
      whatToDo: 'Document core SOPs for delivery and refunds early, maintain backup suppliers, and build clear quality-control checkpoints.'
    },
    {
      area: 'People',
      severity: 'Medium',
      risksChallenges: 'Founder conflict, unclear equity split/roles, difficulty hiring early talent, or losing key team members.',
      whatToDo: 'Put co-founder agreements, vesting schedules, IP assignment, and decision-making rules in writing from week one.'
    },
    {
      area: 'Legal and compliance',
      severity: 'High',
      risksChallenges: `Wrong entity structure, missing contracts/licenses, GST/tax errors, labor rules, IP disputes, or privacy gaps in ${location || 'your jurisdiction'}.`,
      whatToDo: 'Engage a qualified CA/lawyer for incorporation, tax registration, customer/vendor contracts, trademarks, and sector compliance.'
    },
    {
      area: 'Sales and marketing',
      severity: 'High',
      risksChallenges: 'High customer-acquisition cost (CAC), weak positioning, low conversion rate, and over-reliance on one channel.',
      whatToDo: 'Test 2–3 acquisition channels with small capped budgets; closely track CAC, conversion rate, retention, and payback period.'
    },
    {
      area: 'Competition',
      severity: 'Medium',
      risksChallenges: 'Larger incumbents copying core features, price wars, or better-funded rivals bidding up ad keywords.',
      whatToDo: 'Build a defensible edge via niche service quality, faster execution, proprietary workflow data, and direct distribution partnerships.'
    },
    {
      area: 'Funding and investors',
      severity: 'Medium',
      risksChallenges: 'Premature equity dilution, misaligned investor expectations, unfavorable term sheets, or fundraising distraction.',
      whatToDo: 'Raise only when use of funds and milestones are clear; consider non-dilutive grants (like DPIIT SISFS) and clean records first.'
    },
    {
      area: 'Reputation',
      severity: 'Medium',
      risksChallenges: 'Early negative reviews, product/service defects, over-promising claims, or slow complaint handling.',
      whatToDo: 'Set strict quality/SLA standards, resolve customer complaints swiftly, and maintain transparent refund and crisis policies.'
    },
    {
      area: 'Personal',
      severity: 'Medium',
      risksChallenges: 'Founder burnout, personal income uncertainty, family financial pressure, or decision isolation.',
      whatToDo: 'Ring-fence a personal emergency runway, lean on peer founder/mentor networks, and define clear 90-day continue/pivot checkpoints.'
    }
  ];
}
