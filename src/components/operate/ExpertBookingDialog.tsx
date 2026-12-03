import React, { useId } from 'react';
import { useDialog } from '../../hooks/useDialog';
import { VettedExpert } from '../../data/ventureOsCatalog';

/** Asks what the session should cover, then books (and pays, when Razorpay is configured). */
export const ExpertBookingDialog: React.FC<{
  expert: VettedExpert;
  topic: string;
  onTopicChange: (topic: string) => void;
  paying: boolean;
  paymentsEnabled: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ expert, topic, onTopicChange, paying, paymentsEnabled, onConfirm, onCancel }) => {
  const ref = useDialog<HTMLDivElement>(!paying, onCancel);
  const titleId = useId();
  const topicId = useId();

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 font-mono">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/15 light:border-[#E6D9C4] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4"
      >
        <h3 id={titleId} className="text-base font-bold text-[#F5F5F5] light:text-[#304B32]">
          Book {expert.name}
        </h3>
        <p className="text-sm text-[#A7A7AD]">
          {expert.role} • <strong>{expert.rate}</strong>
        </p>
        <label htmlFor={topicId} className="block text-xs uppercase tracking-wider font-bold text-[#A7A7AD]">
          What do you want help with?
        </label>
        <textarea
          id={topicId}
          rows={3}
          value={topic}
          onChange={e => onTopicChange(e.target.value)}
          placeholder={`Default: ${expert.deliverables}`}
          className="w-full p-3 rounded-xl bg-[#050505] light:bg-white border border-white/15 light:border-[#E6D9C4] text-sm text-[#F5F5F5] light:text-[#304B32]"
        />
        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
          <button type="button" onClick={onCancel} disabled={paying} className="min-h-[44px] px-4 py-2 rounded-xl text-sm text-[#A7A7AD]">
            Cancel
          </button>
          <button
            type="button"
            disabled={paying}
            onClick={onConfirm}
            className="min-h-[44px] px-5 py-2 rounded-xl text-sm font-bold uppercase bg-[#B8A7FF] text-[#050505] disabled:opacity-50"
          >
            {paying ? 'Opening Razorpay…' : paymentsEnabled ? `Book & Pay (${expert.rate})` : 'Confirm Booking Request'}
          </button>
        </div>
      </div>
    </div>
  );
};
