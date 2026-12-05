import React, { useLayoutEffect, useRef } from 'react';

/**
 * The Genesis mark: an amber core inside two rings, the idea and what grows around it. With `drawIn`
 * the core grows and the rings draw themselves around it (anime.js, loaded on demand), unless the
 * visitor prefers reduced motion.
 */
export const GenesisMark: React.FC<{ className?: string; drawIn?: boolean }> = ({
  className = 'w-7 h-7',
  drawIn = false
}) => {
  const ref = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    const mark = ref.current;
    if (!drawIn || !mark || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Hidden until anime.js arrives, so the mark doesn't show whole and then start again. On a slow
    // connection it shows, still, after a second rather than leaving the header without its mark.
    const show = () => {
      mark.style.visibility = '';
    };
    mark.style.visibility = 'hidden';
    let live = true;
    let finish = () => {};
    const late = window.setTimeout(() => {
      live = false;
      show();
    }, 1000);
    // Only the parts used, not the whole library.
    Promise.all([import('animejs/animation'), import('animejs/svg')])
      .then(
        ([{ animate }, { createDrawable }]) => {
          if (!live) return;
          const core = mark.querySelector<SVGElement>('[data-core]')!;
          core.style.transform = 'scale(0)';
          const grow = animate(core, { scale: [0, 1], duration: 700, delay: 150, ease: 'outBack' });
          // The inner ring (second in the markup) first, then the outer.
          const rings = animate(createDrawable(mark.querySelectorAll('[data-ring]')), {
            draw: ['0 0', '0 1'],
            duration: 1100,
            delay: (_, i) => 400 + (1 - (i ?? 0)) * 220,
            ease: 'inOutCubic'
          });
          finish = () => {
            grow.complete();
            rings.complete();
          };
        },
        () => {} // Offline or the chunk is gone: the mark just shows, still.
      )
      .finally(() => {
        window.clearTimeout(late);
        show();
      });
    return () => {
      live = false;
      window.clearTimeout(late);
      finish();
      show();
    };
  }, [drawIn]);

  return (
    <svg ref={ref} viewBox="0 0 32 32" className={`text-accent shrink-0 ${className}`} aria-hidden="true">
      <circle data-ring cx="16" cy="16" r="14.75" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1" />
      <circle data-ring cx="16" cy="16" r="9.75" fill="none" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.25" />
      <circle data-core cx="16" cy="16" r="5.25" fill="currentColor" className="origin-center [transform-box:fill-box]" />
    </svg>
  );
};

/** Mark and wordmark, as a home button. `drawIn` plays the mark's entrance (the landing page's arrival). */
export const GenesisLogo: React.FC<{ onClick: () => void; className?: string; drawIn?: boolean }> = ({
  onClick,
  className = '',
  drawIn = false
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Genesis home"
    className={`group flex items-center gap-2.5 rounded-md ${className}`}
  >
    <GenesisMark drawIn={drawIn} className="w-7 h-7 transition-transform duration-500 ease-out group-hover:rotate-90" />
    <span className="font-display text-[1.6rem] leading-none text-ink">Genesis</span>
  </button>
);
