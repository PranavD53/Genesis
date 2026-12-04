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
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-surface border border-ink/15 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4"
      >
        <h3 id={titleId} className="text-base font-bold text-ink">
          Book {expert.name}
        </h3>
        <p className="text-sm text-muted">
          {expert.role} • <strong>{expert.rate}</strong>
        </p>
        <label htmlFor={topicId} className="block text-xs font-bold text-muted">
          What do you want help with?
        </label>
        <textarea
          id={topicId}
          rows={3}
          value={topic}
          onChange={e => onTopicChange(e.target.value)}
          placeholder={`Default: ${expert.deliverables}`}
          className="w-full p-3 rounded-xl bg-canvas border border-ink/15 text-sm text-ink"
        />
        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
          <button type="button" onClick={onCancel} disabled={paying} className="min-h-[44px] px-4 py-2 rounded-xl text-sm text-muted">
            Cancel
          </button>
          <button
            type="button"
            disabled={paying}
            onClick={onConfirm}
            className="min-h-[44px] px-5 py-2 rounded-xl text-sm font-bold bg-brand text-on-brand disabled:opacity-50"
          >
            {paying ? 'Opening Razorpay…' : paymentsEnabled ? `Book & Pay (${expert.rate})` : 'Confirm Booking Request'}
          </button>
        </div>
      </div>
    </div>
  );
};
