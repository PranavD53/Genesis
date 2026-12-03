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
  <div className="space-y-5 font-mono text-sm">
    <div>
      <h2 className="text-sm font-bold uppercase text-[#B8A7FF]">
        VENTURE OPERATING SYSTEM TIERS & INSTITUTIONAL PORTAL
      </h2>
      <p className="text-sm text-[#A7A7AD]">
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
                ? 'bg-[#B8A7FF]/12 border-[#B8A7FF]'
                : 'bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE] border-white/10 dark:border-white/10 light:border-[#E6D9C4]'
            }`}
          >
            <div className="space-y-2">
              <span className="text-xs uppercase text-[#A7A7AD] block">{plan.targetUser}</span>
              <h3 className="text-base font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                {plan.name}
              </h3>
              <div className="text-sm font-bold text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15]">
                {plan.price}
              </div>
              {isSelected && paidUntil ? (
                <div className="text-xs text-emerald-300 light:text-emerald-700">
                  Paid until {new Date(paidUntil).toLocaleDateString()}
                </div>
              ) : chargeAmountInr(plan.price) > 0 && plan.name !== 'Institutional' ? (
                <div className="text-xs text-[#A7A7AD]">₹{chargeAmountInr(plan.price).toLocaleString('en-IN')} for 31 days · no auto-renew</div>
              ) : null}
              <p className="text-sm text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#58724A] leading-relaxed">
                {plan.includes}
              </p>
            </div>

            <button
              type="button"
              disabled={isPaying}
              onClick={() => handleSelectPlan(plan)}
              className={`w-full py-2 rounded-full text-xs font-bold uppercase transition-all ${
                isSelected
                  ? 'bg-emerald-500 text-black'
                  : 'bg-white/10 hover:bg-[#B8A7FF] hover:text-black text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]'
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
