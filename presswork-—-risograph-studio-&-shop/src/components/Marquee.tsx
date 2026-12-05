import { COPY } from '../data/content';

export function Marquee() {
  const items = [...COPY.marquee, ...COPY.marquee];
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track">
        {items.map((phrase, idx) => (
          <span key={idx}>{phrase}</span>
        ))}
      </div>
    </div>
  );
}
