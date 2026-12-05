import type { ModuleStage } from '../../data/ventureModules';

/*
 * The landing page's words about the product. Every line describes something the app does today,
 * so when a feature changes, change its line here. Page names come from MODULE_LABELS.
 */

/** The six parts of the plan, in the order the build writes them. */
export const BUILD_PIECES: Array<{ stage: ModuleStage; line: string }> = [
  { stage: 'market', line: 'How big your market is, how fast it is growing and where to launch first.' },
  { stage: 'competitor', line: 'Who already serves your customers, and the gap left for you.' },
  { stage: 'business', line: 'Who buys, what you deliver, how you earn and the channels that reach your buyers.' },
  { stage: 'financial', line: 'A 12–24 month cash forecast in three scenarios, and the loans worth a look.' },
  { stage: 'decisions', line: 'Eleven areas of risk, from market to personal, each scored with what to do.' },
  { stage: 'roadmap', line: 'Your first 90 days, week by week, ready to share as a read-only link.' }
];

/** Who works on the venture with the founder: Nova's jobs across the workspace, and the human experts. */
export const NOVA_ROLES: Array<{ name: string; stage: ModuleStage; line: string }> = [
  { name: 'Researcher', stage: 'market', line: 'Searches the live web to size your market and find where to launch.' },
  { name: 'Strategist', stage: 'business', line: 'Shapes your business model and marketing plan around the buyer.' },
  {
    name: 'CFO',
    stage: 'money',
    line: 'Keeps your books from bank statements, Razorpay and bill photos, and watches your runway.'
  },
  {
    name: 'Scout',
    stage: 'strategy',
    line: 'Checks every day for funding openings, government schemes and news that affect you.'
  },
  {
    name: 'Clerk',
    stage: 'documents',
    line: 'Files your documents, reads their expiry dates and emails you 30 and 7 days before each renewal.'
  },
  {
    name: 'Coach',
    stage: 'operate',
    line: 'Checks in at the time you pick, goes over your goals and alerts with you, and sets the day’s focus.'
  },
  {
    name: 'Experts',
    stage: 'operate',
    line: 'When you need a person, book a vetted expert in accounting, law, fundraising, design and more.'
  }
];

/** What running the business on Genesis looks like, day to day. */
export const RUN_BEATS: Array<{ stage: ModuleStage; line: string }> = [
  { stage: 'money', line: 'Sales and spending come in from bank statements, Razorpay and bill photos.' },
  { stage: 'documents', line: 'Every document in one vault, with a reminder before anything lapses.' },
  { stage: 'strategy', line: 'A daily check for funding, schemes and news, each with the action to take.' },
  { stage: 'activity', line: 'A dated record of every change, made by you or by Nova.' }
];

/** One line per workspace page. */
export const MODULE_SUMMARIES: Record<ModuleStage, string> = {
  overview: 'The verdict, the key figures and your next step, on one page.',
  dna: 'Your idea as a blueprint: problem, customer and value, with a validation sprint.',
  market: 'Market size and growth, and the best places to launch.',
  competitor: 'The peers and competitors around you, and where you stand.',
  business: 'Customer, service model, value, revenue and marketing.',
  financial: 'A 12–24 month cash forecast in three scenarios, plus loans.',
  decisions: 'Eleven risk areas, each scored, each with what to do.',
  resources: 'The accounts and registrations to set up, with Startup India and DPIIT support.',
  roadmap: 'Your first 90 days, week by week, shareable as a link.',
  operate: 'Weekly goals, daily check-ins, plans and vetted experts.',
  money: 'Sales, spending and runway, from statements, Razorpay and bills.',
  documents: 'Your documents filed, with renewal reminders by email.',
  strategy: 'Daily alerts on funding, schemes and news, with what to do.',
  activity: 'Every change you or Nova made, with the date.'
};
