import { useEffect, useRef } from 'react';
import { useSpring } from 'motion/react';

/** How far beyond its edges the pointer pulls, in pixels, and how weakly: the lean is the distance divided by this. */
const REACH = 50;
const STRENGTH = 6;
const SPRING = { stiffness: 220, damping: 18, mass: 0.5 };

/**
 * A magnetic pull, after React Bits' "Magnet": the element leans toward a pointer that comes near it and
 * springs back when it leaves. Off on touch screens and when `enabled` is false (reduced motion).
 * Spread the result onto a motion element: `<motion.button {...magnet}>`.
 */
export function useMagnet<T extends HTMLElement>(enabled: boolean) {
  const ref = useRef<T>(null);
  const x = useSpring(0, SPRING);
  const y = useSpring(0, SPRING);

  useEffect(() => {
    if (!enabled || !window.matchMedia('(pointer: fine)').matches) return;
    const pull = (e: PointerEvent) => {
      const box = ref.current?.getBoundingClientRect();
      if (!box) return;
      // Measured from where the element rests, not from where the pull has moved it.
      const dx = e.clientX - (box.left + box.width / 2 - x.get());
      const dy = e.clientY - (box.top + box.height / 2 - y.get());
      const near = Math.abs(dx) < box.width / 2 + REACH && Math.abs(dy) < box.height / 2 + REACH;
      x.set(near ? dx / STRENGTH : 0);
      y.set(near ? dy / STRENGTH : 0);
    };
    window.addEventListener('pointermove', pull, { passive: true });
    return () => window.removeEventListener('pointermove', pull);
  }, [enabled, x, y]);

  return { ref, style: { x, y } };
}
