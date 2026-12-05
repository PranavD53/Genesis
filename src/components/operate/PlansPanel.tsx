import React from 'react';
import { VENTURE_OS_PLANS, chargeAmountInr } from '../../data/ventureOsCatalog';
import { CheckoutPlan } from './PlanCheckoutDialog';

/** The plan cards on the Operate screen. Paid plans open the checkout dialog via onSelect. */
export const PlansPanel: React.FC<{
  activePlan: string;
  paidUntil: string | null;
  isPaying: boolean;
  onSelect: (plan: CheckoutPlan) => void;
}> = ({ activePlan, paidUntil, isPaying, onSelect: handleSelectPlan }) => (
  <div className="space-y-5 text-sm">
    <div>
      <h2 className="text-sm font-bold text-brand">
        Venture operating system tiers & institutional portal
      </h2>
      <p className="text-sm text-muted">
        Hybrid subscription + outcome-based expert services built for individual founders and incubator cohorts.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
      {VENTURE_OS_PLANS.map(plan => {
        const isSelected = activePlan === plan.name;
        return (
          <div
            key={plan.name}
            className={`p-5 rounded-2xl border flex flex-col justify-between space-y-4 ${
              plan.recommended
                ? 'bg-brand/12 border-brand'
                : 'bg-surface/80 border-ink/10'
            }`}
          >
            <div className="space-y-2">
              <span className="text-xs text-muted block">{plan.targetUser}</span>
              <h3 className="text-base font-bold text-ink">
                {plan.name}
              </h3>
              <div className="text-sm font-bold text-brand">
                {plan.price}
              </div>
              {isSelected && paidUntil ? (
                <div className="text-xs text-positive">
                  Paid until {new Date(paidUntil).toLocaleDateString()}
                </div>
              ) : chargeAmountInr(plan.price) > 0 && plan.name !== 'Institutional' ? (
                <div className="text-xs text-muted">₹{chargeAmountInr(plan.price).toLocaleString('en-IN')} for 31 days · no auto-renew</div>
              ) : null}
              <p className="text-sm text-body leading-relaxed">
                {plan.includes}
              </p>
            </div>

            <button
              type="button"
              disabled={isPaying}
              onClick={() => handleSelectPlan(plan)}
              className={`w-full py-2 rounded-full text-xs font-bold transition-all ${
                isSelected
                  ? 'bg-positive text-on-brand'
                  : 'bg-ink/10 hover:bg-brand hover:text-on-brand text-ink'
              }`}
            >
              {isSelected ? '✓ Active Plan' : plan.price === '₹0 / mo' ? 'Use Free Tier' : 'Upgrade (Razorpay)'}
            </button>
          </div>
        );
      })}
    </div>
  </div>
);
