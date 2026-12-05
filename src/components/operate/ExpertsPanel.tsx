import React from 'react';
import { Calendar, Star } from 'lucide-react';
import { VETTED_EXPERTS_DIRECTORY, VettedExpert } from '../../data/ventureOsCatalog';
import { VentureOperatingMetrics } from '../../types/venture';

/** Vetted expert directory with a category filter, plus the founder's booked sessions. */
export const ExpertsPanel: React.FC<{
  bookedExperts: VentureOperatingMetrics['bookedExperts'];
  expertFilter: string;
  onFilterChange: (category: string) => void;
  onBook: (expert: VettedExpert) => void;
}> = ({ bookedExperts, expertFilter, onFilterChange: setExpertFilter, onBook: setBookingExpert }) => {
  const ops = { bookedExperts };
  const categories = ['All', 'Accounting / CA', 'Legal & IP', 'Design', 'Engineering', 'Marketing', 'Fundraising'];
  const visibleExperts =
    expertFilter === 'All'
      ? VETTED_EXPERTS_DIRECTORY
      : VETTED_EXPERTS_DIRECTORY.filter(e => e.category === expertFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-brand">
            Expert escalation: vetted CAs, lawyers, designers, engineers & mentors
          </h2>
          <p className="text-sm text-muted">
            Book standardized deliverable sessions when regulated filings, brand design, or technical architecture need human expertise.
          </p>
        </div>
      </div>

      {ops.bookedExperts.length > 0 && (
        <div className="p-4 rounded-2xl bg-positive/10 border border-positive/30 space-y-2 text-sm">
          <span className="text-xs font-bold text-positive block">
            Booked expert sessions ({ops.bookedExperts.length})
          </span>
          {ops.bookedExperts.map((b, i) => (
            <div key={i} className="flex flex-wrap justify-between gap-2 text-sm text-ink">
              <span>
                <strong>{b.expertName}</strong> ({b.specialty}) — {b.topic}
              </span>
              <span className="text-positive">Requested ({b.bookedAt})</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 text-xs">
        {categories.map(cat => (
          <button
            key={cat}
            type="button"
            onClick={() => setExpertFilter(cat)}
            className={`px-3 py-1.5 rounded-full border ${
              expertFilter === cat
                ? 'bg-brand text-on-brand font-bold border-transparent'
                : 'bg-ink/5 border-ink/10 text-muted'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
        {visibleExperts.map(exp => (
          <div
            key={exp.id}
            className="p-5 rounded-2xl bg-surface/80 border border-ink/10 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <span className="px-2 py-0.5 rounded bg-brand/20 text-brand text-xs font-bold">
                  {exp.category}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-caution font-bold">
                  <Star className="w-3 h-3 fill-accent text-accent" /> {exp.rating}
                </span>
              </div>

              <div>
                <h3 className="text-sm font-bold text-ink">
                  {exp.name}
                </h3>
                <p className="text-sm text-muted">{exp.role}</p>
              </div>

              <p className="text-xs text-body">
                {exp.experience} • {exp.city}
              </p>

              <div className="p-2.5 rounded-lg bg-canvas text-sm text-body">
                <span className="text-xs text-muted block">Standard Deliverable:</span>
                {exp.deliverables}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-ink/10">
              <span className="font-bold text-positive">{exp.rate}</span>
              <button
                type="button"
                onClick={() => setBookingExpert(exp)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-bold bg-brand text-on-brand hover:scale-105 transition-transform"
              >
                <Calendar className="w-3 h-3" />
                Book Session
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
