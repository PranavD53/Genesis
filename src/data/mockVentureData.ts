import { VentureState } from '../types/venture';
import { BASELINE_COMPANY_ACCOUNTS, buildBaselineRiskMatrix } from './ventureOsCatalog';

export const initialMockVentureState: VentureState = {
  currentStage: 'opening',
  isDemoMode: true,
  startupDetails: {
    name: 'WasteWise Systems',
    idea: 'AI-driven dynamic inventory & kitchen waste prevention for independent dining venues',
    description: 'WasteWise helps local independent restaurant operators monitor real-time food inventory degradation and forecast daily chef prep sheets.',
    industry: 'FoodTech / B2B SaaS',
    stage: 'Concept',
    location: 'Bengaluru, India',
    scope: 'Independent casual dining restaurants (1-5 locations) with expansion into cloud kitchens',
    duration: '12–24 Months (90-Day Operating Launch)',
    initialBudget: '₹15 Lakhs Seed Budget',
    founderSkills: 'Full-stack engineering & hospitality sales',
    teamStructure: '2 Co-founders (Tech + Operations)',
    goal90Day: 'Validate with 25 restaurant interviews, build POS-connected MVP & close 10 paying venues'
  },
  problem: {
    statement: 'Independent restaurant operators lose 12-18% of gross margin to unmonitored food ingredient waste and inaccurate daily prep forecasts.',
    affectedAudience: 'Independent casual dining owners and head chefs',
    context: 'Perishable ingredients are ordered on intuition without predictive demand forecasting.',
    currentWorkarounds: 'Manual whiteboards, post-shift spreadsheets'
  },
  solution: {
    proposedSolution: 'A lightweight mobile kitchen copilot that integrates with POS order feeds to track ingredient velocity and auto-generate daily chef prep sheets.',
    coreFeatures: [
      'Predictive Daily Prep Sheet Generator',
      'POS Order Velocity & Degradation Sync',
      'Supplier Reorder Triggers'
    ],
    valueProposition: 'Recover 8-12% of lost gross food margins within 30 days without changing chef workflow.'
  },
  targetCustomers: {
    primarySegment: 'Independent Casual Dining Restaurants (1-5 locations)',
    buyerPersona: 'Restaurant Owner-Operator or Executive Chef',
    coreNeeds: ['Reduce food COGS', 'Zero hardware overhead', 'Simple daily prep alerts'],
    operationalConstraints: 'Kitchen staff have minimal computer literacy during rush hours'
  },
  businessDNA: {
    coreAttributes: {
      problemSummary: 'Food ingredient margin decay in independent dining',
      solutionSummary: 'AI-assisted predictive chef prep copilot',
      targetCustomerSummary: 'Independent casual dining operators (1-5 locations)',
      valuePropSummary: '8-12% gross margin recovery in 30 days',
      industrySector: 'FoodTech / Restaurant SaaS',
      primaryRevenueModel: 'Monthly SaaS Tier per Location (₹2,999 - ₹4,999)'
    },
    assumptions: ['POS data feeds accessible via webhooks', 'Chefs adopt 1-tap morning prep alerts'],
    constraints: ['Low tolerance for complex ERP software'],
    isConstructed: true,
    lastUpdated: '2026-10-05'
  },
  derivedInsights: {
    problemInsight: 'Food waste is driven by weak demand forecasting, creating a direct margin recovery opportunity.',
    customerInsight: 'Independent restaurants are the clearest initial customer segment.',
    marketThesis: '₹180 Cr initial opportunity within a ₹4,200 Cr reachable segment.',
    positioningGap: 'Genesis identifies a gap between basic reactive POS tools and expensive enterprise inventory systems.',
    monetizationFlow: 'Predictive prep guidance becomes a recurring software subscription for independent restaurants.',
    economicOutlook: 'The model can reach break-even through recurring software revenue without hardware capital.',
    baseRunway: '₹15L initial capital supports a 12-month lean runway toward 50+ paying venues.',
    verdict: 'PROMISING',
    verdictRationale: 'Clear customer pain, measurable economic value and a focused initial market create a credible entry point.',
    keyStrength: 'Urgent margin improvement opportunity with zero hardware dependency.',
    keyConstraint: 'Kitchen workflow adoption during peak rush hours.',
    nextHighestImpactAction: 'Interview 20 independent restaurant owners in Bengaluru this week and pre-sell 5 founding pilot slots at ₹2,999/mo before writing full automation code.',
    nextActions: [
      'Interview 20–30 restaurant owners to verify daily prep waste loss',
      'Open company domain, dedicated business bank account & draft co-founder agreement',
      'Ship thin WhatsApp daily prep MVP for 5 pilot kitchens'
    ]
  },
  marketAnalysis: {
    tam: '₹28,500 Cr',
    sam: '₹4,200 Cr',
    som: '₹180 Cr',
    cagr: '18.4%',
    demandDriver: 'High raw ingredient inflation forcing independent dining venues to adopt automated margin controls.',
    attractivenessAssessment: 'Large enough to matter. Focused enough to enter.',
    trajectory: [
      { year: 'Year 1', marketValue: '₹420 Cr', heightPercent: 35 },
      { year: 'Year 2', marketValue: '₹1,200 Cr', heightPercent: 60 },
      { year: 'Year 3', marketValue: '₹4,200 Cr', heightPercent: 88 }
    ],
    recommendedLocations: [
      {
        place: 'Bengaluru (Indiranagar & Koramangala)',
        costTier: 'Moderate',
        demandLevel: 'High Demand',
        rationale: 'Dense cluster of tech-savvy casual dining brands and cloud kitchens with active POS adoption.'
      },
      {
        place: 'Mumbai (Bandra & Lower Parel)',
        costTier: 'High Cost',
        demandLevel: 'High Demand',
        rationale: 'High commercial kitchen rent makes 8-12% food COGS recovery immediately valuable.'
      },
      {
        place: 'Hyderabad (Jubilee Hills & Gachibowli)',
        costTier: 'Low Cost',
        demandLevel: 'Growing',
        rationale: 'Rapid F&B expansion with lower local customer acquisition and field sales cost.'
      }
    ]
  },
  competitorAnalysis: {
    positioningSummary: 'Genesis occupies the focused gap between low-cost reactive POS modules and enterprise-priced chain systems.',
    competitorNodes: [
      { name: 'Basic POS Modules', type: 'basic', label: 'Reactive Stock Logging' },
      { name: 'WasteWise (Genesis)', type: 'genesis', label: 'Predictive Prep Guidance' },
      { name: 'Enterprise ERPs', type: 'enterprise', label: 'High Cost / Complex' }
    ],
    peerNetwork: [
      {
        name: 'Petpooja Inventory',
        demandLevel: 'High Adoption (Tier 1/2 India)',
        estimatedRoi: '3-5% waste reduction via manual logging',
        businessModel: 'Annual POS Add-on Subscription',
        takeaway: 'Strong POS distribution, weak predictive AI automation.'
      },
      {
        name: 'Tenzo / MarketMan',
        demandLevel: 'Growing (Global Chains)',
        estimatedRoi: '5-8% margin improvement',
        businessModel: 'Multi-seat SaaS ($200+/mo)',
        takeaway: 'Too expensive and complex for independent 1-5 venue operators.'
      }
    ]
  },
  businessModel: {
    flowSteps: [
      'Independent Restaurants',
      'Predictive Prep Guidance',
      'Lower Ingredient Waste',
      'Recurring SaaS Subscription'
    ],
    summary: 'Recurring software revenue with low hardware dependency supports a scalable model.',
    serviceModel: 'Zero-hardware B2B SaaS + WhatsApp Daily Prep Copilot',
    revenueStreams: [
      { stream: 'Core Location Subscription', pricing: '₹3,999 / venue / month', marginType: '88% Gross Margin' },
      { stream: 'Multi-Outlet Analytics Pro', pricing: '₹2,500 / add-on / month', marginType: '92% Gross Margin' }
    ],
    marketingStrategy: {
      primaryHook: 'Save ₹25,000+ per kitchen monthly in 30 days—zero hardware required.',
      channels: [
        {
          channel: 'Direct Field Audits & WhatsApp',
          format: '15-min kitchen waste audit',
          budgetShare: '45%',
          estimatedCac: '₹3,200',
          tactic: 'Offer free 7-day prep forecast audit to restaurant owners.'
        },
        {
          channel: 'Meta & Instagram Reels Ads',
          format: 'Founder ROI case-study shorts',
          budgetShare: '30%',
          estimatedCac: '₹4,800',
          tactic: 'Geo-target restaurant owners in Bengaluru and Mumbai.'
        },
        {
          channel: 'POS Marketplace Partners',
          format: 'Co-branded integration listing',
          budgetShare: '25%',
          estimatedCac: '₹2,100',
          tactic: 'Revenue-share referrals via POS integration partners.'
        }
      ]
    },
    helpfulResources: [
      {
        name: 'Startup India & DPIIT Portal',
        category: 'Funding / Grant',
        purpose: 'Apply for DPIIT recognition, Startup India Seed Fund Scheme (SISFS), and IPR fee rebates.'
      },
      {
        name: 'Petpooja / UrbanPiper Developer APIs',
        category: 'Tech / Tooling',
        purpose: 'Real-time order velocity webhooks from live restaurant POS terminals.'
      }
    ],
    sustainableGrowth: {
      sustainabilityPractice: 'Directly cuts commercial food spoilage by 12-18%, lowering methane landfill impact.',
      retentionEngine: 'Daily WhatsApp morning prep sheets become embedded in chef opening routines.',
      acquisitionStrategy: 'POS ecosystem co-selling and multi-outlet referral loops.'
    }
  },
  financialProfile: {
    baseRunway: '12 Months Runway',
    baseVenueTarget: 100,
    capitalRequired: '₹15 Lakhs Seed Capital',
    durationHorizon: '12–24 Months Cash Forecast',
    budgetBreakdown: [
      { category: 'Product MVP & Cloud/AI Infra', amount: '₹4.5 Lakhs', sharePercent: 30, note: 'POS webhooks, cloud hosting, database' },
      { category: 'Marketing, Pilot Audits & Sales', amount: '₹3.5 Lakhs', sharePercent: 23, note: 'Targeted local outreach & ad tests' },
      { category: 'Operations & Lean Stipends', amount: '₹5.0 Lakhs', sharePercent: 34, note: 'Monthly burn runway during validation' },
      { category: 'Incorporation, CA/Legal & Reserve', amount: '₹2.0 Lakhs', sharePercent: 13, note: 'Entity setup, GST, IP & contingency buffer' }
    ],
    profitProjection: {
      monthlyRevenue: '₹4,50,000 / mo',
      monthlyOpEx: '₹3,10,000 / mo',
      monthlyNetProfit: '+₹1,40,000 / mo',
      grossMarginPercent: '86%',
      burnRate: '₹1.25L / mo (Pre-Break-Even)',
      paybackPeriod: '1.2 Months CAC Payback',
      roiEstimate: '3.1x Capital Efficiency',
      revenueFillPercent: 72,
      opexFillPercent: 50,
      milestones: ['M1: Validate', 'M4: 15 Paid Venues', 'M9: Break-Even (78 Venues)', 'M18: 180 Venues']
    },
    cashForecast12to24Months: [
      { period: 'Months 1–3 (Validate & MVP)', revenue: '₹40,000/mo', burnOrProfit: '-₹1.1L/mo net burn', milestone: '30 customer interviews + 10 pilot venues' },
      { period: 'Months 4–6 (Incorporate & Sell)', revenue: '₹1.4L/mo', burnOrProfit: '-₹65k/mo net burn', milestone: '35 paying kitchens + POS integration' },
      { period: 'Months 7–12 (Break-Even)', revenue: '₹3.6L/mo', burnOrProfit: '+₹45k/mo net profit', milestone: '90 paying kitchens, unit economics proven' },
      { period: 'Months 13–24 (Scale)', revenue: '₹9.5L/mo', burnOrProfit: '+₹3.8L/mo net profit', milestone: '240+ venues across 3 metro hubs' }
    ],
    fundingOptions: [
      {
        type: 'Government Grant',
        providers: 'Startup India Seed Fund Scheme (SISFS) / DPIIT',
        amountRange: '₹15L - ₹30L',
        fitReason: 'Supports proof of concept, prototype development & product trials without equity dilution.'
      },
      {
        type: 'Bank / Startup Loan',
        providers: 'SIDBI CGTMSE / Mudra Tarun Loan',
        amountRange: '₹10L - ₹25L (Collateral-free)',
        fitReason: 'Covers early working capital once business plan & 2-year projections are ready.'
      },
      {
        type: 'Venture Capital / Angel',
        providers: 'FoodTech Angels & Micro-VCs',
        amountRange: '₹50L - ₹1.5 Cr Seed',
        fitReason: 'Only raise after reaching repeatable CAC & retention at 30+ venues.'
      }
    ],
    scenarios: [
      { name: 'Conservative', growth: '50 venues', breakEvenMonths: 15 },
      { name: 'Base Expansion', growth: '100 venues', breakEvenMonths: 11 },
      { name: 'Aggressive Scale', growth: '250 venues', breakEvenMonths: 7 }
    ]
  },
  riskOpportunity: {
    topRisks: [
      { title: 'Adoption Friction during Rush Hours', mitigation: 'Deliver 1-tap WhatsApp morning prep alert to head chef.' },
      { title: 'POS Integration Permissions', mitigation: 'Build open webhooks for top regional POS providers.' }
    ],
    fullRiskMatrix: buildBaselineRiskMatrix('FoodTech / B2B SaaS', 'Bengaluru, India')
  },
  validationSprint: {
    interviewQuestions: [
      'Walk me through how you decide how much perishable prep to make tomorrow morning?',
      'In the last 30 days, which 3 ingredients caused the largest end-of-night spoilage write-off?',
      'If a WhatsApp sheet at 7 AM cut spoilage by ₹20,000/month without new kitchen tablets, what stops you from testing it this Monday?'
    ],
    landingPageHeadline: 'Stop Losing 15% of Kitchen Margin to Guesswork Prep.',
    landingPageSubheadline: 'From POS velocity to morning WhatsApp prep sheets in 30 days—built for independent dining venues.',
    ctaOffer: 'Book a Free 7-Day Kitchen Margin Audit',
    pricingExperiments: [
      { tierName: 'Pilot Pass', price: '₹1,999/mo (first 60 days)', targetSegment: 'Single-outlet cafes', testHypothesis: 'Tests urgency and rapid onboarding under 48 hours' },
      { tierName: 'Growth Outlet', price: '₹3,999/mo', targetSegment: 'Casual dining (1-5 outlets)', testHypothesis: 'Core profitable SaaS price anchored against ₹25k/mo savings' }
    ],
    validationScorecard: [
      { metric: 'Discovery Interviews Completed', targetThreshold: '25 Owners', whyItMatters: 'Confirms pain urgency before heavy engineering' },
      { metric: 'Pre-Order / Paid Pilot Rate', targetThreshold: '≥ 25% of interviews', whyItMatters: 'Real proof that customers will pay for the core solution' },
      { metric: '7-Day Prep Sheet Open Rate', targetThreshold: '≥ 80% daily usage', whyItMatters: 'Verifies chef habit formation during morning prep' }
    ]
  },
  launchKit: {
    recommendedEntity: 'Private Limited Company or LLP (for multi-founder equity vesting & DPIIT recognition)',
    registrationSteps: [
      'Reserve unique company name & incorporate LLP/Pvt Ltd via MCA portal with CA/CS support',
      'Execute written Co-founder Agreement (equity split, 4-yr vesting, IP assignment, deadlock rules)',
      'Obtain Company PAN, TAN, GST registration & open dedicated Current Bank Account',
      'Register on Startup India Portal & apply for DPIIT Recognition for tax/SISFS access'
    ],
    brandBrief: 'Clinical, practical kitchen margin co-pilot: fast, zero-jargon, measurable rupee savings every morning.',
    websiteHeroCopy: 'Recover 8–12% Food Margin in 30 Days Without Changing Your Chef Workflow.',
    salesPitchOneLiner: 'WasteWise reads your daily POS sales and texts your chef an exact morning prep sheet so you cut spoilage by ₹25,000+/month.',
    coldOutreachTemplate: 'Hi [Owner Name], noticed [Restaurant Name] runs busy weekend dinner covers in [Area]. Most independent venues lose 12–15% of food COGS on Monday morning over-prep. Can we run a zero-hardware 7-day prep audit on your POS data—no cost unless you see clear savings?',
    invoiceAndContractNotes: 'Use a clean 1-page MSA + Refund Policy (30-day pilot opt-out) signed via e-sign and reconciled inside Zoho Books/Razorpay.',
    customerOnboardingFlow: [
      'Day 1: 15-min onboarding call + connect POS export/webhook',
      'Day 2: Audit top 15 perishable SKUs & establish baseline spoilage',
      'Day 3–7: Deliver automated 7 AM WhatsApp prep alerts & track savings weekly'
    ],
    indiaSupport: {
      isApplicable: true,
      dpiitGuidance: 'Register on Startup India (startupindia.gov.in) for DPIIT recognition to unlock Seed Fund Scheme (SISFS), IPR fee rebates, and easier compliance.',
      schemes: ['Startup India Seed Fund Scheme (SISFS)', 'Credit Guarantee Scheme for Startups (CGSS)', 'MAARG National Mentorship']
    }
  },
  resourcesChecklist: {
    foundationSummary: 'Choose Pvt Ltd/LLP, lock founder vesting & IP assignment early, register company domain & DPIIT.',
    bankingAndTaxSummary: 'Strict personal/business separation with dedicated Current Account, Razorpay/UPI, Zoho Books & GST.',
    growthStackSummary: 'Landing page with conversion analytics (GA4), CRM pipeline, WhatsApp Business & Google Business Profile.',
    productSecuritySummary: 'GitHub private repo, cloud staging/prod backups, password manager, mandatory 2FA & privacy policy.',
    peopleOpsSummary: 'Documented SOPs for onboarding/refunds, NDA & contractor IP agreements, and CA + legal advisors.',
    accounts: BASELINE_COMPANY_ACCOUNTS.map(a => ({ ...a }))
  },
  longTermSequence: [
    { stepNumber: 1, phase: 'Validate', objective: 'Interview 20–50 target buyers & pre-sell pilot', keyDeliverable: '25 interviews + 5 paid pre-orders', timeline: 'Weeks 1–2' },
    { stepNumber: 2, phase: 'Incorporate', objective: 'Form entity, founder agreement & business bank account', keyDeliverable: 'Entity, PAN/GST, Bank & DPIIT', timeline: 'Weeks 2–3' },
    { stepNumber: 3, phase: 'Build an MVP', objective: 'Ship smallest workflow solving core pain (avoid bloat)', keyDeliverable: 'Thin WhatsApp/POS MVP', timeline: 'Weeks 3–5' },
    { stepNumber: 4, phase: 'Get First Paying Customers', objective: 'Close direct pilot customers via outreach & partners', keyDeliverable: '10 paying venues', timeline: 'Weeks 6–8' },
    { stepNumber: 5, phase: 'Measure', objective: 'Track burn, CAC, conversion, gross margin & churn', keyDeliverable: 'Weekly KPI & cash dashboard', timeline: 'Weeks 9–10' },
    { stepNumber: 6, phase: 'Systematize', objective: 'Lock finance, legal SOPs, customer support & HR docs', keyDeliverable: 'SOP playbook + accounting cadence', timeline: 'Weeks 11–12' },
    { stepNumber: 7, phase: 'Raise or Bootstrap Deliberately', objective: 'Tap SISFS grants, loans, or seed capital with clear milestones', keyDeliverable: 'Funding DPR / Seed Deck', timeline: 'Month 4–6' },
    { stepNumber: 8, phase: 'Scale Carefully', objective: 'Replicate only proven channels and unit economics', keyDeliverable: 'Multi-city rollout', timeline: 'Month 6+' }
  ],
  weeklyRoadmap: [
    { id: 'w-1-2', week: 'Weeks 1–2', phase: 'Validate', action: 'Conduct 20–30 founder customer interviews & test pre-order willingness', outcome: '5 signed LOIs / paid pilots', completed: false },
    { id: 'w-3-4', week: 'Weeks 3–4', phase: 'Foundation', action: 'Setup company email, domain, entity/founder agreement & business bank account', outcome: 'Clean legal & banking separation', completed: false },
    { id: 'w-5-6', week: 'Weeks 5–6', phase: 'MVP Launch', action: 'Ship narrowest core MVP + live landing page conversion test', outcome: 'First 5 pilots live on MVP', completed: false },
    { id: 'w-7-8', week: 'Weeks 7–8', phase: 'First Revenue', action: 'Run direct outreach & small capped ad experiments; invoice first 10 customers', outcome: 'Proven CAC & first MRR', completed: false },
    { id: 'w-9-10', week: 'Weeks 9–10', phase: 'Measure & SOPs', action: 'Track 12–24m cash forecast, support refund SOP & bookkeeping reconciliation', outcome: 'Verified gross margin & burn', completed: false },
    { id: 'w-11-12', week: 'Weeks 11–12', phase: 'Scale / Finance', action: 'Apply for DPIIT/SISFS or working capital credit & standardize repeatability', outcome: 'Operating business in 90 days', completed: false }
  ],
  operatingMetrics: {
    monthlyRevenueValue: 40000,
    monthlyExpenseValue: 120000,
    cashBalanceValue: 1380000,
    customersAcquired: 10,
    activePipelineLeads: 28,
    currencySymbol: '₹',
    weeklyGoals: [
      { id: 'wg-1', title: 'Complete 10 customer validation interviews', completed: false },
      { id: 'wg-2', title: 'Separate personal & business bank transactions', completed: false },
      { id: 'wg-3', title: 'Convert 3 pilot users to paid invoice', completed: false }
    ],
    bookedExperts: [],
    activePlan: 'Free / Explorer'
  },
  signals: [
    {
      id: 'sig-1',
      timestamp: '2026-10-04',
      category: 'Market Trend',
      severity: 'critical',
      headline: 'Commercial Raw Ingredient Inflation Rises 12%',
      relevanceImpact: 'Increases urgency for independent venues to optimize ingredient yield.',
      suggestedAction: 'Highlight ingredient inflation protection in venue pitch.'
    }
  ],
  refinementHistory: []
};

export const emptyVentureState: VentureState = {
  currentStage: 'opening',
  isDemoMode: false,
  startupDetails: {
    name: '',
    idea: '',
    description: '',
    industry: '',
    stage: 'Concept',
    location: '',
    scope: '',
    duration: '12–24 Months',
    initialBudget: '',
    founderSkills: '',
    teamStructure: '',
    goal90Day: '',
    legalStructure: ''
  },
  problem: {
    statement: '',
    affectedAudience: '',
    context: '',
    currentWorkarounds: ''
  },
  solution: {
    proposedSolution: '',
    coreFeatures: [],
    valueProposition: ''
  },
  targetCustomers: {
    primarySegment: '',
    buyerPersona: '',
    coreNeeds: [],
    operationalConstraints: ''
  },
  businessDNA: {
    coreAttributes: {
      problemSummary: '',
      solutionSummary: '',
      targetCustomerSummary: '',
      valuePropSummary: '',
      industrySector: '',
      primaryRevenueModel: ''
    },
    assumptions: [],
    constraints: [],
    isConstructed: false,
    lastUpdated: new Date().toISOString().split('T')[0]
  },
  derivedInsights: {
    problemInsight: '',
    customerInsight: '',
    marketThesis: '',
    positioningGap: '',
    monetizationFlow: '',
    economicOutlook: '',
    baseRunway: '',
    verdict: 'PROMISING',
    verdictRationale: '',
    keyStrength: '',
    keyConstraint: '',
    nextHighestImpactAction: '',
    nextActions: []
  },
  marketAnalysis: {
    tam: '',
    sam: '',
    som: '',
    cagr: '',
    demandDriver: '',
    attractivenessAssessment: '',
    trajectory: [],
    recommendedLocations: []
  },
  competitorAnalysis: {
    positioningSummary: '',
    competitorNodes: [],
    peerNetwork: []
  },
  businessModel: {
    flowSteps: [],
    summary: '',
    serviceModel: '',
    revenueStreams: [],
    marketingStrategy: {
      primaryHook: '',
      channels: []
    },
    helpfulResources: [],
    sustainableGrowth: {
      sustainabilityPractice: '',
      retentionEngine: '',
      acquisitionStrategy: ''
    }
  },
  financialProfile: {
    baseRunway: '',
    baseVenueTarget: 0,
    capitalRequired: '',
    durationHorizon: '12–24 Months',
    budgetBreakdown: [],
    profitProjection: {
      monthlyRevenue: '',
      monthlyOpEx: '',
      monthlyNetProfit: '',
      grossMarginPercent: '',
      burnRate: '',
      paybackPeriod: '',
      roiEstimate: '',
      revenueFillPercent: 60,
      opexFillPercent: 45,
      milestones: []
    },
    cashForecast12to24Months: [],
    fundingOptions: [],
    scenarios: []
  },
  riskOpportunity: {
    topRisks: [],
    fullRiskMatrix: []
  },
  validationSprint: {
    interviewQuestions: [],
    landingPageHeadline: '',
    landingPageSubheadline: '',
    ctaOffer: '',
    pricingExperiments: [],
    validationScorecard: []
  },
  launchKit: {
    recommendedEntity: '',
    registrationSteps: [],
    brandBrief: '',
    websiteHeroCopy: '',
    salesPitchOneLiner: '',
    coldOutreachTemplate: '',
    invoiceAndContractNotes: '',
    customerOnboardingFlow: []
  },
  resourcesChecklist: {
    foundationSummary: '',
    bankingAndTaxSummary: '',
    growthStackSummary: '',
    productSecuritySummary: '',
    peopleOpsSummary: '',
    accounts: BASELINE_COMPANY_ACCOUNTS.map(a => ({ ...a }))
  },
  longTermSequence: [],
  weeklyRoadmap: [],
  operatingMetrics: {
    monthlyRevenueValue: 0,
    monthlyExpenseValue: 0,
    cashBalanceValue: 0,
    customersAcquired: 0,
    activePipelineLeads: 0,
    currencySymbol: '₹',
    weeklyGoals: [],
    bookedExperts: [],
    activePlan: 'Free / Explorer'
  },
  signals: [],
  refinementHistory: []
};
