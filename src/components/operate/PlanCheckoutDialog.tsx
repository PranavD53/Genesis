import React, { useState } from 'react';
import { CheckCircle2, CreditCard, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useDialog } from '../../hooks/useDialog';
import { transitions } from '../../design-system/tokens';
import { PrimaryButton } from '../ui/PrimaryButton';
import { chargeAmountInr } from '../../data/ventureOsCatalog';

export interface CheckoutPlan {
  name: string;
  price: string;
  includes: string;
  targetUser: string;
}

type PayResult = { status: 'paid' | 'cancelled' | 'error'; paymentId?: string; message?: string };

/** Billing period the server grants for one plan payment (see GET /api/billing/plan). */
const PLAN_PERIOD_DAYS = 31;

/**
 * Shows exactly what will be charged before Razorpay opens, then a clear confirmation afterwards.
 */
export const PlanCheckoutDialog: React.FC<{
  plan: CheckoutPlan;
  onPay: () => Promise<PayResult>;
  onClose: () => void;
  onDone: () => void;
}> = ({ plan, onPay, onClose, onDone }) => {
  const [state, setState] = useState<'review' | 'paying' | 'paid'>('review');
  const [error, setError] = useState<string | null>(null);
  const [paymentId, setPaymentId] = useState<string | undefined>();
  const close = state === 'paid' ? onDone : onClose;
  const ref = useDialog<HTMLDivElement>(state !== 'paying', close);

  const amount = chargeAmountInr(plan.price);
  const paidUntil = new Date(Date.now() + PLAN_PERIOD_DAYS * 86_400_000).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  const pay = async () => {
    setError(null);
    setState('paying');
    const res = await onPay();
    if (res.status === 'paid') {
      setPaymentId(res.paymentId);
      setState('paid');
    } else {
      setState('review');
      if (res.status === 'error') setError(res.message || 'Payment could not be completed.');
    }
  };

  return (
    <motion.div {...transitions.overlay} className="fixed inset-0 z-50 bg-coal/50 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4">
      <motion.div
        {...transitions.rise}
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        tabIndex={-1}
        className="relative w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-surface border border-ink/15 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-5 text-left"
      >
        {state !== 'paying' && (
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute top-4 right-4 p-2 rounded-full text-muted hover:text-ink hover:bg-ink/5"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {state === 'paid' ? (
          <div role="status" className="space-y-4 text-center pt-2">
            <CheckCircle2 className="w-12 h-12 text-positive mx-auto" aria-hidden="true" />
            <h3 id="checkout-title" className="font-display text-xl font-medium text-ink">
              You're on {plan.name}
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              ₹{amount.toLocaleString('en-IN')} paid. Your plan is active until <strong>{paidUntil}</strong> and won't renew
              automatically.
            </p>
            {paymentId && <p className="text-xs text-faint break-all">Payment reference: {paymentId}</p>}
            <PrimaryButton type="button" onClick={onDone}>
              Continue
            </PrimaryButton>
          </div>
        ) : (
          <>
            <div className="space-y-1 pr-8">
              <span className="text-xs text-brand font-bold">
                {plan.targetUser}
              </span>
              <h3 id="checkout-title" className="font-display text-xl font-medium text-ink">
                Upgrade to {plan.name}
              </h3>
            </div>

            <p className="text-sm text-body leading-relaxed">{plan.includes}</p>

            <dl className="rounded-2xl border border-ink/10 divide-y divide-ink/10 text-sm">
              <div className="flex justify-between gap-4 p-3.5">
                <dt className="text-muted">Charged today</dt>
                <dd className="font-bold text-ink">₹{amount.toLocaleString('en-IN')}</dd>
              </div>
              <div className="flex justify-between gap-4 p-3.5">
                <dt className="text-muted">Active until</dt>
                <dd className="text-ink">{paidUntil}</dd>
              </div>
              <div className="flex justify-between gap-4 p-3.5">
                <dt className="text-muted">Renewal</dt>
                <dd className="text-ink">Doesn't renew automatically</dd>
              </div>
            </dl>

            {error && (
              <p role="alert" className="p-3 rounded-xl bg-negative/10 border border-negative/20 text-sm text-negative">
                {error}
              </p>
            )}

            <PrimaryButton type="button" onClick={pay} loading={state === 'paying'}>
              <span className="inline-flex items-center gap-2">
                <CreditCard className="w-4 h-4" aria-hidden="true" />
                Pay ₹{amount.toLocaleString('en-IN')} with Razorpay
              </span>
            </PrimaryButton>
            <p className="text-xs text-faint text-center">Payments are processed securely by Razorpay.</p>
          </>
        )}
      </motion.div>
    </motion.div>
  );
};
