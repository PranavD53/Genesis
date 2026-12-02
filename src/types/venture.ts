export interface StartupDetails {
  name: string;
  idea: string;
  description: string;
  industry: string;
  stage: 'Concept' | 'Prototype' | 'Early Traction' | 'Growth';
  location: string;
  scope?: string;
  duration?: string;
  initialBudget?: string;
  founderSkills?: string;
  teamStructure?: string;
  goal90Day?: string;
  legalStructure?: string;
}

export interface ProblemDetails {
  statement: string;
  affectedAudience: string;
  context: string;
  currentWorkarounds: string;
}

export interface SolutionDetails {
  proposedSolution: string;
  coreFeatures: string[];
  valueProposition: string;
}

export interface TargetCustomerDetails {
  primarySegment: string;
  buyerPersona: string;
  coreNeeds: string[];
  operationalConstraints: string;
}

export interface IntakeTurnResponse {
  assistantReply: string;
  isReadyToBuild: boolean;
  readinessScore: number;
  extracted: {
    startupDetails: Partial<StartupDetails>;
    problem: Partial<ProblemDetails>;
    solution: Partial<SolutionDetails>;
    targetCustomers: Partial<TargetCustomerDetails>;
  };
  capturedHighlights: string[];
  missingSummary: string[];
}

export interface IntakeChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export interface DerivedVentureInsights {
  problemInsight: string;
  customerInsight: string;
  marketThesis: string;
  positioningGap: string;
  monetizationFlow: string;
  economicOutlook: string;
  baseRunway: string;
  verdict: 'PROMISING' | 'REQUIRES REFINEMENT' | 'HIGH RISK';
  verdictRationale: string;
  keyStrength: string;
  keyConstraint: string;
  nextHighestImpactAction: string;
  nextActions: string[];
}

export interface BusinessDNA {
  coreAttributes: {
    problemSummary: string;
    solutionSummary: string;
    targetCustomerSummary: string;
    valuePropSummary: string;
    industrySector: string;
    primaryRevenueModel: string;
  };
  assumptions: string[];
  constraints: string[];
  isConstructed: boolean;
  lastUpdated: string;
}

export type VentureEvolutionStage =
  | 'opening'
  | 'input-1'
  | 'trans-dna'
  | 'dna'
  | 'market'
  | 'competitor'
  | 'business'
  | 'financial'
  | 'decisions'
  | 'resources'
  | 'operate'
  | 'roadmap'
  | 'strategy';

export interface RefinementLog {
  id?: string;
  timestamp: string;
  changedField: string;
  previousValue?: string;
  newValue: string;
  reAnalysisSummary?: string;
}

export interface LaunchLocationRecommendation {
  place: string;
  costTier: 'Low Cost' | 'Moderate' | 'High Cost';
  demandLevel: 'High Demand' | 'Growing' | 'Niche';
  rationale: string;
}

export interface PeerBusinessBenchmark {
  name: string;
  demandLevel: string;
  estimatedRoi: string;
  businessModel: string;
  takeaway: string;
  url?: string;
}

export interface MarketingChannelPlan {
  channel: string;
  format: string;
  budgetShare: string;
  estimatedCac: string;
  tactic: string;
}

export interface HelpfulResourceItem {
  name: string;
  category: 'Funding / Grant' | 'Tech / Tooling' | 'Regulatory / Legal' | 'Ecosystem / Network';
  purpose: string;
  url?: string;
}

export interface BudgetLineItem {
  category: string;
  amount: string;
  sharePercent: number;
  note: string;
}

export interface FundingPathway {
  type: 'Bank / Startup Loan' | 'Venture Capital / Angel' | 'Government Grant' | 'Bootstrapped / Revenue';
  providers: string;
  amountRange: string;
  fitReason: string;
}

export interface RiskDimensionItem {
  area:
    | 'Market'
    | 'Financial'
    | 'Product'
    | 'Operations'
    | 'People'
    | 'Legal and compliance'
    | 'Sales and marketing'
    | 'Competition'
    | 'Funding and investors'
    | 'Reputation'
    | 'Personal';
  severity: 'High' | 'Medium' | 'Critical';
  risksChallenges: string;
  whatToDo: string;
}

export interface ResourceChecklistAccount {
  id: string;
  category: 'Business Foundation' | 'Financial & Banking' | 'Customers & Growth' | 'Product & Tech' | 'People & Ops';
  accountName: string;
  purpose: string;
  priority: 'Day 1' | 'Pre-Launch' | 'Scale';
  completed: boolean;
}

export interface ValidationSprintToolkit {
  interviewQuestions: string[];
  landingPageHeadline: string;
  landingPageSubheadline: string;
  ctaOffer: string;
  pricingExperiments: Array<{ tierName: string; price: string; targetSegment: string; testHypothesis: string }>;
  validationScorecard: Array<{ metric: string; targetThreshold: string; whyItMatters: string }>;
}

export interface VentureLaunchKit {
  recommendedEntity: string;
  registrationSteps: string[];
  brandBrief: string;
  websiteHeroCopy: string;
  salesPitchOneLiner: string;
  coldOutreachTemplate: string;
  invoiceAndContractNotes: string;
  customerOnboardingFlow: string[];
  indiaSupport?: {
    isApplicable: boolean;
    dpiitGuidance: string;
    schemes: string[];
  };
}

export interface SequenceStageItem {
  stepNumber: number;
  phase: string;
  objective: string;
  keyDeliverable: string;
  timeline: string;
}

export interface WeeklyActionItem {
  id: string;
  week: string;
  phase: string;
  action: string;
  outcome: string;
  completed: boolean;
}

export interface VentureOperatingMetrics {
  monthlyRevenueValue: number;
  monthlyExpenseValue: number;
  cashBalanceValue: number;
  customersAcquired: number;
  activePipelineLeads: number;
  currencySymbol: string;
  weeklyGoals: Array<{ id: string; title: string; completed: boolean }>;
  bookedExperts: Array<{ expertId: string; expertName: string; specialty: string; bookedAt: string; topic: string }>;
  activePlan: 'Free / Explorer' | 'Starter' | 'Growth' | 'Pro / Fundraise' | 'Institutional';
}

export interface VentureSignal {
  id: string;
  timestamp: string;
  category: string;
  severity?: 'critical' | 'opportunity' | 'watch';
  headline: string;
  relevanceImpact: string;
  suggestedAction: string;
  sourceUrl?: string;
  acknowledged?: boolean;
}

export interface VentureState {
  currentStage: VentureEvolutionStage;
  startupDetails: StartupDetails;
  problem: ProblemDetails;
  solution: SolutionDetails;
  targetCustomers: TargetCustomerDetails;
  businessDNA: BusinessDNA;
  derivedInsights: DerivedVentureInsights;
  marketAnalysis: {
    tam: string;
    sam: string;
    som: string;
    cagr?: string;
    demandDriver?: string;
    attractivenessAssessment: string;
    trajectory?: Array<{ year: string; marketValue: string; heightPercent: number }>;
    recommendedLocations?: LaunchLocationRecommendation[];
    liveBenchmarks?: {
      fedFundsRate?: string;
      sectorSymbol?: string;
      sectorName?: string;
      sectorPrice?: string;
      sectorChange?: string;
      newsHeadlines?: Array<{ title: string; url: string; source: string }>;
    };
  };
  competitorAnalysis: {
    positioningSummary: string;
    competitorNodes: Array<{ name: string; type: 'basic' | 'genesis' | 'enterprise'; label: string }>;
    peerNetwork?: PeerBusinessBenchmark[];
  };
  businessModel: {
    flowSteps: string[];
    summary: string;
    serviceModel?: string;
    revenueStreams?: Array<{ stream: string; pricing: string; marginType: string }>;
    marketingStrategy?: {
      primaryHook: string;
      channels: MarketingChannelPlan[];
    };
    helpfulResources?: HelpfulResourceItem[];
    sustainableGrowth?: {
      sustainabilityPractice: string;
      retentionEngine: string;
      acquisitionStrategy: string;
    };
  };
  financialProfile: {
    baseRunway: string;
    baseVenueTarget: number;
    capitalRequired: string;
    durationHorizon?: string;
    budgetBreakdown?: BudgetLineItem[];
    profitProjection?: {
      monthlyRevenue: string;
      monthlyOpEx: string;
      monthlyNetProfit: string;
      grossMarginPercent: string;
      burnRate: string;
      paybackPeriod: string;
      roiEstimate: string;
      revenueFillPercent: number;
      opexFillPercent: number;
      milestones?: string[];
    };
    cashForecast12to24Months?: Array<{ period: string; revenue: string; burnOrProfit: string; milestone: string }>;
    fundingOptions?: FundingPathway[];
    scenarios: Array<{ name: string; growth: string; breakEvenMonths: number }>;
  };
  riskOpportunity: {
    topRisks: Array<{ title: string; mitigation: string }>;
    fullRiskMatrix?: RiskDimensionItem[];
  };
  validationSprint?: ValidationSprintToolkit;
  launchKit?: VentureLaunchKit;
  resourcesChecklist?: {
    foundationSummary: string;
    bankingAndTaxSummary: string;
    growthStackSummary: string;
    productSecuritySummary: string;
    peopleOpsSummary: string;
    accounts: ResourceChecklistAccount[];
  };
  longTermSequence?: SequenceStageItem[];
  weeklyRoadmap?: WeeklyActionItem[];
  operatingMetrics?: VentureOperatingMetrics;
  signals: VentureSignal[];
  refinementHistory: RefinementLog[];
  isDemoMode: boolean;
}
