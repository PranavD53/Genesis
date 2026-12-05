import { BRAND, COPY } from '../data/content';

export function Footer() {
  return (
    <footer className="foot">
      <div className="pw-container foot-in">
        <p className="wordmark mis" aria-hidden="true">
          <span>{BRAND.name}</span>
        </p>

        <p className="foot-blurb">{COPY.footer.blurb}</p>

        <div className="foot-cols">
          {COPY.footer.cols.map((col) => (
            <div key={col.title}>
              <h3>{col.title}</h3>
              <ul>
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a href={link.href}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="legal">{COPY.footer.legal}</p>
      </div>
    </footer>
  );
}
