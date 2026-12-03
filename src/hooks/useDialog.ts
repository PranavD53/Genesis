import { useEffect, useRef } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Open dialogs, innermost last: only the top one reacts to Escape and Tab.
const stack: symbol[] = [];

/**
 * Keyboard behaviour for a dialog: moves focus into it when it opens, closes it on Escape,
 * keeps Tab inside it (when `trapFocus`), and gives focus back to whatever had it before.
 * Put the returned ref on the dialog's panel.
 */
export function useDialog<T extends HTMLElement = HTMLDivElement>(
  open: boolean,
  onClose: () => void,
  { trapFocus = true }: { trapFocus?: boolean } = {}
) {
  const ref = useRef<T>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const id = Symbol('dialog');
    stack.push(id);
    const previouslyFocused = document.activeElement as HTMLElement | null;

    const focusables = () =>
      ref.current
        ? Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(el => el.offsetParent !== null)
        : [];

    const frame = requestAnimationFrame(() => {
      const node = ref.current;
      if (!node || node.contains(document.activeElement)) return;
      const target = node.querySelector<HTMLElement>('input:not([disabled]), textarea:not([disabled])') || focusables()[0] || node;
      target.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== id) return;
      const node = ref.current;
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !trapFocus || !node) return;
      const items = focusables();
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !node.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !node.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };

    const node = ref.current;
    document.addEventListener('keydown', onKeyDown);
    return () => {
      // Only pull focus back if it was inside the dialog (or was lost when it unmounted),
      // not when the user closed it by clicking into something else.
      const active = document.activeElement;
      const focusWasInside = !active || active === document.body || (node ? node.contains(active) : false);
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown);
      const i = stack.indexOf(id);
      if (i >= 0) stack.splice(i, 1);
      if (focusWasInside && previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus();
    };
  }, [open, trapFocus]);

  return ref;
}
