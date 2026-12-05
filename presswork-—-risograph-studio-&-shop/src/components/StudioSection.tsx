import { COPY, type StudioStat } from '../data/content';
import { useCountUp, useReveal } from '../hooks/useReveal';
import { HalftoneSlabSvg } from '../lib/risoArt';

export function StudioSection() {
  const copyReveal = useReveal();
  const pullReveal = useReveal<HTMLQuoteElement>(80);
  const rulesReveal = useReveal(140);

  return (
    <section className="sec studio" id="studio" aria-labelledby="studioH">
      <div className="pw-container studio-grid">
        <div className="studio-copy">
          <div className="reveal" {...copyReveal}>
            <span className="chip">{COPY.studio.eyebrow}</span>
            <h2 id="studioH" className="mis">
              {COPY.studio.headingBefore} <em>{COPY.studio.headingAccent}</em>{' '}
              {COPY.studio.headingAfter}
            </h2>
            <div className="studio-body">
              {COPY.studio.body.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </div>

          <ul className="stats">
            {COPY.studio.stats.map((stat, idx) => (
              <StudioStatItem key={stat.label} stat={stat} index={idx} />
            ))}
          </ul>
        </div>

        <div className="studio-art">
          <div className="halftone-slab" aria-hidden="true">
            <HalftoneSlabSvg />
          </div>

          <blockquote className="pull reveal" {...pullReveal}>
            <p>{COPY.studio.quote}</p>
            <footer>{COPY.studio.quoteBy}</footer>
          </blockquote>

          <div className="rules reveal" {...rulesReveal}>
            <i className="tape t1" aria-hidden="true" />
            <h3>{COPY.studio.rulesTitle}</h3>
            <ol>
              {COPY.studio.rules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

function StudioStatItem({
  stat,
  index,
}: {
  stat: StudioStat;
  index: number;
}) {
  const reveal = useReveal(index * 60);
  const { ref, value } = useCountUp(stat.value, Boolean(stat.isYear));
  const formatted = stat.isYear
    ? String(stat.value)
    : `${stat.prefix}${value.toLocaleString('en-US')}${stat.suffix}`;

  return (
    <li>
      <div className="reveal" {...reveal}>
        <b ref={ref}>{formatted}</b>
        <span>{stat.label}</span>
      </div>
    </li>
  );
}
