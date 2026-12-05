/**
 * The landing page's scroll state, shared by the page and the 3D scene. GSAP writes it as the visitor
 * scrolls and the scene reads it every frame, so scrolling never re-renders React.
 */

/** The landing page's sections, top to bottom (their element ids). */
export const SECTIONS = ['top', 'how', 'nova', 'run', 'capabilities', 'workspace', 'begin'] as const;
export type SectionId = (typeof SECTIONS)[number];

export const story = {
  /** How far down the whole page, 0 to 1. */
  scroll: 0,
  /** Pointer position from the window's centre, -1 to 1 on each axis. */
  pointer: { x: 0, y: 0 },
  /** The section across the middle of the window. */
  section: 'top' as SectionId,
  /** The part of the plan in focus in the "how" section, 0 to 5. */
  step: 0,
  /** The Nova role picked in the "nova" section. */
  role: 0
};

/** Back to the top, for a fresh visit to the landing page. */
export function resetStory() {
  story.scroll = 0;
  story.pointer.x = 0;
  story.pointer.y = 0;
  story.section = 'top';
  story.step = 0;
  story.role = 0;
}

/** The part of the plan in focus as the "how" section crosses the middle of the window, 0 to 5. */
export const buildStep = (progress: number) => Math.min(5, Math.max(0, Math.floor(progress * 6)));

/**
 * How many of the Genesis Core's six orbits (one per part of the plan) are drawn: the mark's two at the
 * top, one more for each part of the plan in "how", all six beside the later sections, none once it blooms.
 */
export function ringsFor(section: SectionId, step: number): number {
  if (section === 'top') return 2;
  if (section === 'how') return Math.max(2, step + 1);
  if (section === 'begin') return 0;
  return 6;
}
