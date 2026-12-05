import { COPY } from '../data/content';
import { useReveal } from '../hooks/useReveal';
import { StepArtwork } from '../lib/risoArt';

export function HowItWorks() {
  const headReveal = useReveal();

  return (
    <section className="sec how" id="how" aria-labelledby="howH">
      <div className="pw-container">
        <header className="sec-head">
          <div className="reveal" {...headReveal}>
            <span className="chip">{COPY.how.eyebrow}</span>
            <h2 id="howH" className="mis">
              {COPY.how.headingBefore} <em>{COPY.how.headingAccent}</em>{' '}
              {COPY.how.headingAfter}
            </h2>
            <p className="lede">{COPY.how.sub}</p>
          </div>
        </header>

        <ol className="steps">
          {COPY.how.steps.map((step, idx) => (
            <StepCard key={step.art} step={step} index={idx} />
          ))}
        </ol>
      </div>
    </section>
  );
}

function StepCard({
  step,
  index,
}: {
  step: (typeof COPY.how.steps)[number];
  index: number;
}) {
  const reveal = useReveal(index * 70);
  return (
    <li className="step">
      <div className="card reveal" {...reveal}>
        <div className="step-art">
          <StepArtwork kind={step.art} prefix={`step-${step.art}-`} />
        </div>
        <div className="step-n" aria-hidden="true">
          {index + 1}
        </div>
        <h3>{step.title}</h3>
        <p>{step.text}</p>
      </div>
    </li>
  );
}
