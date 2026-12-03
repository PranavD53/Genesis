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
    <div className="space-y-6 font-mono">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold uppercase text-[#B8A7FF]">
            EXPERT ESCALATION: VETTED CAs, LAWYERS, DESIGNERS, ENGINEERS & MENTORS
          </h2>
          <p className="text-sm text-[#A7A7AD]">
            Book standardized deliverable sessions when regulated filings, brand design, or technical architecture need human expertise.
          </p>
        </div>
      </div>

      {ops.bookedExperts.length > 0 && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-2 text-sm">
          <span className="text-xs font-bold uppercase text-emerald-400 block">
            BOOKED EXPERT SESSIONS ({ops.bookedExperts.length})
          </span>
          {ops.bookedExperts.map((b, i) => (
            <div key={i} className="flex flex-wrap justify-between gap-2 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
              <span>
                <strong>{b.expertName}</strong> ({b.specialty}) — {b.topic}
              </span>
              <span className="text-emerald-400">Requested ({b.bookedAt})</span>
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
                ? 'bg-[#B8A7FF] text-[#050505] font-bold border-transparent'
                : 'bg-white/5 border-white/10 text-[#A7A7AD]'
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
            className="p-5 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <span className="px-2 py-0.5 rounded bg-[#B8A7FF]/20 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15] text-xs font-bold uppercase">
                  {exp.category}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-amber-400 font-bold">
                  <Star className="w-3 h-3 fill-amber-400" /> {exp.rating}
                </span>
              </div>

              <div>
                <h3 className="text-sm font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                  {exp.name}
                </h3>
                <p className="text-sm text-[#A7A7AD]">{exp.role}</p>
              </div>

              <p className="text-xs text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#58724A]">
                {exp.experience} • {exp.city}
              </p>

              <div className="p-2.5 rounded-lg bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] text-sm text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32]">
                <span className="text-xs uppercase text-[#A7A7AD] block">Standard Deliverable:</span>
                {exp.deliverables}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <span className="font-bold text-emerald-400">{exp.rate}</span>
              <button
                type="button"
                onClick={() => setBookingExpert(exp)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-bold uppercase bg-[#B8A7FF] text-[#050505] hover:scale-105 transition-transform"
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
