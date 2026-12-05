/* Scroll reveals and count-ups for the landing page, from the Presswork reference. */
import { useEffect, useRef, useState } from 'react';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Fires a one-shot entrance reveal at ~15% viewport intersection.
 * Never hides content when reduced motion is enabled or during initial SSR/crawl.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(delayMs = 0) {
  const ref = useRef<T | null>(null);
  const [state, setState] = useState<'visible' | 'pending'>(() =>
    prefersReducedMotion() ? 'visible' : 'pending'
  );

  useEffect(() => {
    if (prefersReducedMotion()) {
      setState('visible');
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setState('visible');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setState('visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -5% 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return {
    ref,
    'data-reveal-state': state,
    style: delayMs ? { transitionDelay: `${delayMs}ms` } : undefined,
  };
}

/**
 * Smooth count-up number hook triggered once at ~35% visibility.
 */
export function useCountUp(target: number, skipAnimation = false) {
  const ref = useRef<HTMLElement | null>(null);
  const [value, setValue] = useState<number>(() =>
    skipAnimation || prefersReducedMotion() ? target : 0
  );

  useEffect(() => {
    if (skipAnimation || prefersReducedMotion()) {
      setValue(target);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setValue(target);
      return;
    }

    let rafId = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          const start = performance.now();
          const duration = 1450;
          const tick = (now: number) => {
            const p = Math.min(1, (now - start) / duration);
            // Ease-out quadratic curve
            const eased = 1 - (1 - p) * (1 - p);
            setValue(Math.round(target * eased));
            if (p < 1) {
              rafId = requestAnimationFrame(tick);
            }
          };
          rafId = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(rafId);
    };
  }, [target, skipAnimation]);

  return { ref, value };
}
