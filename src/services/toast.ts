/**
 * Tiny app-wide notification bus. Callable from anywhere (components, contexts, services);
 * <Toaster /> renders whatever is published here.
 */
export type ToastKind = 'error' | 'success' | 'info';

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
  action?: { label: string; onClick: () => void };
}

type Listener = (toasts: Toast[]) => void;

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach(l => l(toasts));
}

export function dismissToast(id: number): void {
  toasts = toasts.filter(t => t.id !== id);
  emit();
}

function show(kind: ToastKind, message: string, options: { action?: Toast['action']; durationMs?: number } = {}): number {
  // Don't stack the same message twice.
  const duplicate = toasts.find(t => t.kind === kind && t.message === message);
  if (duplicate) return duplicate.id;
  const id = nextId++;
  toasts = [...toasts.slice(-3), { id, kind, message, action: options.action }];
  emit();
  const duration = options.durationMs ?? (kind === 'error' ? 8000 : 4500);
  if (duration > 0) setTimeout(() => dismissToast(id), duration);
  return id;
}

export const toast = {
  error: (message: string, options?: { action?: Toast['action']; durationMs?: number }) => show('error', message, options),
  success: (message: string, options?: { action?: Toast['action']; durationMs?: number }) => show('success', message, options),
  info: (message: string, options?: { action?: Toast['action']; durationMs?: number }) => show('info', message, options)
};

export function subscribeToasts(listener: Listener): () => void {
  listeners.add(listener);
  listener(toasts);
  return () => {
    listeners.delete(listener);
  };
}
