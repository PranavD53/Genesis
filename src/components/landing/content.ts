import { MODULE_LABELS } from '../../data/ventureModules';
import { BUILD_PIECES, NOVA_ROLES } from '../opening/landingContent';

/*
 * The landing page's words, laid out the way the print-shop page needs them. Every line describes
 * something Genesis does today (the product lines come from landingContent.ts), so when a feature
 * changes, change its line there or here. No counters, no made-up figures.
 */

export type StepArtKey = 'idea' | 'build' | 'run';
export type PlanArtKey = 'market' | 'competitor' | 'business' | 'financial' | 'decisions' | 'roadmap';

/** Two-ink pairs for the plan's sample pages. The first is the house pair. */
export const INK_PAIRS = [
  { name: 'Blue + Orange', a: '#2B2F8F', b: '#FF5A36' },
  { name: 'Pink + Teal', a: '#FF48B0', b: '#00838A' },
  { name: 'Violet + Sunflower', a: '#765BA7', b: '#FFB511' },
  { name: 'Green + Red', a: '#00A95C', b: '#E8403C' },
  { name: 'Ink + Lime', a: '#1A1A22', b: '#9BE000' }
];

/** The hero's riso stage. */
export const MEDIA = {
  inkA: '#2B2F8F',
  inkB: '#FF5A36',
  paper: '#EFE6D6',
  // A slight misregistration at rest, in normalised picture coordinates.
  restOffset: [0.0042, -0.0028] as [number, number],
  orangeFill: 0.3
};

const PLAN_SPECS: Record<PlanArtKey, string> = {
  market: 'Size · growth · where to launch',
  competitor: 'Peers · gaps · your position',
  business: 'Buyer · delivery · revenue · channels',
  financial: '12–24 months · three scenarios',
  decisions: '11 risk areas · each scored',
  roadmap: '90 days · shareable link'
};

export const PLAN_PARTS = BUILD_PIECES.map((piece, i) => ({
  art: piece.stage as PlanArtKey,
  name: MODULE_LABELS[piece.stage],
  spec: PLAN_SPECS[piece.stage as PlanArtKey],
  desc: piece.line,
  tag: i === 0 ? 'Part 1 of 6' : ''
}));

export { NOVA_ROLES };

export const COPY = {
  nav: {
    links: [
      { label: 'How it works', href: '#how' },
      { label: 'The plan', href: '#plan' },
      { label: 'Nova', href: '#nova' },
      { label: 'FAQ', href: '#faq' }
    ],
    signIn: 'Sign in',
    ventures: 'Your ventures',
    start: 'Build your venture'
  },
  hero: {
    eyebrow: 'Venture intelligence for founders',
    headlineLead: 'Every great company starts somewhere.',
    headlineAccent: 'Start yours here.',
    sub: 'Describe your idea in plain words. Genesis searches the live web, builds your market, money and 90-day plan, then stays to help you run the business.',
    cta: 'Build your venture',
    explore: 'See how it works',
    pagesLabel: 'Pages in every workspace',
    pages: 14,
    regLabel: 'Ink drift',
    hint: 'Drag the sprout to shift the second ink. Hover for the loupe, move fast for a rougher print.',
    fig: 'Fig. 1. An idea, two inks, first leaves.',
    stickerLine1: 'Built from one',
    stickerLine2: 'conversation',
    loupe: 'Loupe ·',
    slug: 'GENESIS PROOF · BLUE 2B2F8F · ORANGE FF5A36 · 2 PASSES'
  },
  marquee: [
    'Live web research',
    '12–24 month cash forecast',
    'Eleven risk areas, scored',
    'Your first 90 days, week by week',
    'Nova speaks English and ten Indian languages',
    'Startup India and DPIIT help',
    'Built from one conversation'
  ],
  how: {
    eyebrow: 'How Genesis works',
    headingBefore: 'Three steps,',
    headingAccent: 'one conversation,',
    headingAfter: 'a real venture.',
    sub: 'An idea is just the beginning. Genesis turns yours into a plan you can act on, then stays on as the place you run the business.',
    steps: [
      {
        title: 'Describe your idea',
        text: 'Tell Genesis what you want to build, in your own words. It asks a few follow-up questions, then gets to work.',
        art: 'idea' as StepArtKey
      },
      {
        title: 'Genesis builds the plan',
        text: 'It searches the live web and writes six connected parts: market, competitors, business model, cash forecast, risks and your first 90 days.',
        art: 'build' as StepArtKey
      },
      {
        title: 'Run it with Nova',
        text: 'Your workspace keeps the books, files your documents, watches for funding and checks in on your goals. Nova changes nothing without your yes.',
        art: 'run' as StepArtKey
      }
    ]
  },
  plan: {
    eyebrow: 'The plan',
    headingBefore: 'Six parts,',
    headingAccent: 'one',
    headingAfter: 'connected plan.',
    sub: 'From one conversation, Genesis builds six connected parts of a plan, using a live web search and your answers. Pick two inks and every sample page re-inks itself.',
    pickLabel: 'Pick your two inks',
    pickHint: 'House pair: Blue + Orange'
  },
  runway: {
    eyebrow: 'Runway check',
    headingBefore: 'How many',
    headingAccent: 'months',
    headingAfter: 'can you keep going?',
    sub: 'A back-of-the-envelope sum before the real thing. Genesis builds the full forecast with you, from your own numbers.',
    perks: [
      'A 12–24 month cash forecast in three scenarios',
      'Loans worth a look, alongside the forecast',
      'Once you are running, Nova watches your runway'
    ],
    estLabel: 'Ballpark runway',
    estNote: 'A rough sum on four numbers. Nothing you type here is saved or sent anywhere.',
    submit: 'Build my full forecast'
  },
  nova: {
    eyebrow: 'Nova, your AI co-founder',
    headingBefore: 'You don’t have to',
    headingAccent: 'build alone.',
    body: [
      'Nova works beside you in every part of your venture. Type to it, or talk in English or one of ten Indian languages.',
      'It changes nothing until you say yes, and your activity log keeps the record. When you need a person, book a vetted expert.'
    ],
    rolesLabel: 'Who works with you',
    quote: 'An idea is just the beginning.',
    quoteBy: 'Genesis, at the start of every conversation',
    rulesTitle: 'House rules',
    rules: [
      'Nothing changes without your yes.',
      'Every change is logged, with the date.',
      'Your ventures stay private unless you share a link.',
      'Live sources over guesses.'
    ],
    stats: [
      { value: 14, label: 'pages in every venture’s workspace' },
      { value: 11, label: 'risk areas scored for every idea' },
      { value: 90, label: 'days planned, week by week' },
      { value: 24, label: 'months of cash forecast, at most' }
    ]
  },
  faq: {
    eyebrow: 'FAQ',
    headingBefore: 'Questions founders',
    headingAccent: 'ask first.',
    items: [
      {
        q: 'What do I need to start?',
        a: 'Your idea, in your own words. Genesis asks a few follow-up questions, then builds the plan. You sign in first, so your venture is saved to your account.'
      },
      {
        q: 'Where do the numbers come from?',
        a: 'A live web search and your answers. The market, competitors and forecast are built from what Genesis finds and what you tell it, so check the figures that matter before you act on them.'
      },
      {
        q: 'Is my idea private?',
        a: 'Yes. Your ventures stay private unless you share a link, and a shared roadmap is read-only.'
      },
      {
        q: 'What happens after the plan?',
        a: 'Genesis becomes the place you run the business: money from bank statements, Razorpay and bill photos, a document vault with renewal reminders, a daily check for funding and schemes, and a dated log of every change.'
      },
      {
        q: 'Can Nova change things on its own?',
        a: 'No. Nova suggests and you decide. Nothing changes until you say yes, and the activity log keeps the record.'
      },
      {
        q: 'Can I work on more than one idea?',
        a: 'Yes. Each venture gets its own workspace, and you can switch between them from your library.'
      }
    ]
  },
  closing: {
    eyebrow: 'Your turn',
    headingBefore: 'The world doesn’t need another idea. It needs',
    headingAccent: 'your execution.',
    sub: 'Turn your ambition into a venture with Genesis. Your ventures stay private unless you share a link.'
  },
  footer: {
    blurb: 'Venture intelligence for founders. From one conversation to a plan, and from the plan to a running business.',
    cols: [
      {
        title: 'Genesis',
        links: [
          { label: 'How it works', href: '#how' },
          { label: 'The plan', href: '#plan' },
          { label: 'Runway check', href: '#runway' }
        ]
      },
      {
        title: 'Working together',
        links: [
          { label: 'Nova', href: '#nova' },
          { label: 'FAQ', href: '#faq' }
        ]
      }
    ],
    legal: `© ${new Date().getFullYear()} Genesis. Printed in two inks, misregistered on purpose.`
  }
};
