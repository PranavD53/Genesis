import type { VentureEvolutionStage } from '../types/venture';

/** A page of the venture workspace (everything except the landing page, intake, build screen and the library shelf). */
export type ModuleStage = Exclude<VentureEvolutionStage, 'opening' | 'input-1' | 'trans-dna' | 'library'>;

/** The workspace's pages in reading order, grouped by what the founder is doing. */
export const MODULE_GROUPS: Array<{ title: string | null; items: Array<{ stage: ModuleStage; label: string }> }> = [
  { title: null, items: [{ stage: 'overview', label: 'Overview' }] },
  {
    title: 'Understand',
    items: [
      { stage: 'dna', label: 'Blueprint & validation' },
      { stage: 'market', label: 'Market & locations' },
      { stage: 'competitor', label: 'Peers & competition' }
    ]
  },
  {
    title: 'Plan',
    items: [
      { stage: 'business', label: 'Model & marketing' },
      { stage: 'financial', label: 'Cash forecast & loans' },
      { stage: 'decisions', label: 'Risk survey' }
    ]
  },
  {
    title: 'Launch',
    items: [
      { stage: 'resources', label: 'Resources & launch kit' },
      { stage: 'roadmap', label: '90-day brief' }
    ]
  },
  {
    title: 'Run',
    items: [
      { stage: 'operate', label: 'Operating OS & experts' },
      { stage: 'money', label: 'Money desk' },
      { stage: 'documents', label: 'Documents' },
      { stage: 'strategy', label: 'Live alerts' },
      { stage: 'activity', label: 'Activity log' }
    ]
  }
];

export const MODULE_LABELS = Object.fromEntries(
  MODULE_GROUPS.flatMap(group => group.items.map(item => [item.stage, item.label]))
) as Record<ModuleStage, string>;

// Own keys only: `in` would also accept inherited names like "toString", and Nova passes AI output here.
export const isModuleStage = (stage: VentureEvolutionStage): stage is ModuleStage =>
  Object.prototype.hasOwnProperty.call(MODULE_LABELS, stage);
