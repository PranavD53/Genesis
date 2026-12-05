import { COPY } from '../data/content';
import { useReveal } from '../hooks/useReveal';

export function FaqSection() {
  const headReveal = useReveal();

  return (
    <section className="sec faq" id="faq" aria-labelledby="faqH">
      <div className="pw-container faq-grid">
        <header className="sec-head">
          <div className="reveal" {...headReveal}>
            <span className="chip">{COPY.faq.eyebrow}</span>
            <h2 id="faqH" className="mis">
              {COPY.faq.headingBefore} <em>{COPY.faq.headingAccent}</em>
            </h2>
          </div>
        </header>

        <div className="faq-list">
          {COPY.faq.items.map((item, idx) => (
            <details key={item.q} name="faq" open={idx === 0}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
