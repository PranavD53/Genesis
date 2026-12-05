import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getBusinessId, useVenture } from '../../context/VentureContext';
import { useAuth } from '../../context/AuthContext';
import { MODULE_LABELS } from '../../data/ventureModules';
import { ventureDisplayName } from '../../services/ventureName';
import { COPY, INK_PAIRS, NOVA_ROLES, PLAN_PARTS } from './content';
import { PressHero } from './PressHero';
import { HalftoneSlabSvg, InkSwatchSvg, PlanArtwork, StepArtwork } from './risoArt';
import { useCountUp, useReveal, prefersReducedMotion } from './useReveal';
import './presswork.css';

/*
 * The landing page, laid out as a two-ink risograph print shop (after the Presswork reference) and
 * filled with Genesis: how it works, the six parts of the plan, a runway check, Nova, FAQ.
 * It is always printed on cream paper, whatever the app's theme.
 */

/** Scrolls to a section below the fixed nav. */
function scrollToId(href: string) {
  const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
  if (href === '#top') {
    window.scrollTo({ top: 0, behavior });
    return;
  }
  const target = document.querySelector<HTMLElement>(href);
  if (target) window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - 74, behavior });
}

const onAnchor = (e: React.MouseEvent<HTMLAnchorElement>, href: string, after?: () => void) => {
  e.preventDefault();
  after?.();
  scrollToId(href);
};

export const PressLanding: React.FC = () => {
  const { resetVenture, businesses, activeBusinessId, switchBusiness } = useVenture();
  const { user, openAuthModal } = useAuth();
  const [pair, setPair] = useState(0);

  const handleStart = () => {
    if (!user) {
      openAuthModal('register', () => resetVenture('input-1'));
      return;
    }
    resetVenture('input-1');
  };

  const latest = businesses.find(b => getBusinessId(b) === activeBusinessId) || businesses[0];
  const returning = latest
    ? {
        name: ventureDisplayName(latest.startupDetails, 'your venture'),
        open: () => switchBusiness(getBusinessId(latest), 'library')
      }
    : null;

  return (
    <div className="pw">
      {/* Turbulence for the ink-bleed hover on the hero headline's words. */}
      <svg className="defs" width="0" height="0" aria-hidden="true" focusable="false">
        <filter id="inkbleed" x="-5%" y="-10%" width="110%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency=".045 .09" numOctaves={2} seed={7} result="n">
            <animate attributeName="baseFrequency" dur=".9s" values=".045 .09;.06 .11;.04 .08;.045 .09" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="n" scale={3.2} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>

      <Navbar
        signedIn={!!user}
        onSignIn={() => openAuthModal('signin')}
        onStart={handleStart}
        onVentures={returning?.open}
      />

      <PressHero onStart={handleStart} onExplore={() => scrollToId('#how')} returning={returning} />
      <Marquee />
      <HowItWorks />
      <PlanSection pair={pair} onPair={setPair} />
      <RunwaySection onStart={handleStart} />
      <NovaSection />
      <FaqSection />
      <Closing onStart={handleStart} returning={returning} />
      <Footer onStart={handleStart} onSignIn={user ? undefined : () => openAuthModal('signin')} />
    </div>
  );
};

/* ---------------------------------------------------------------- nav */

function Navbar({
  signedIn,
  onSignIn,
  onStart,
  onVentures
}: {
  signedIn: boolean;
  onSignIn: () => void;
  onStart: () => void;
  onVentures?: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    const onClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('click', onClickOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', onClickOutside);
    };
  }, [menuOpen]);

  // Signed in with a venture: back to the library. Signed out: sign in. Signed in, no venture yet: nothing.
  const account = signedIn
    ? onVentures && { label: COPY.nav.ventures, onClick: onVentures }
    : { label: COPY.nav.signIn, onClick: onSignIn };

  return (
    <header className="nav" ref={navRef}>
      <nav className="nav-in" aria-label="Main">
        <a className="logo mis" href="#top" aria-label="Genesis, back to top" onClick={e => onAnchor(e, '#top', () => setMenuOpen(false))}>
          <span>Genesis</span>
        </a>

        <ul className={`nav-links${menuOpen ? ' open' : ''}`} id="navLinks">
          {COPY.nav.links.map(link => (
            <li key={link.href}>
              <a href={link.href} onClick={e => onAnchor(e, link.href, () => setMenuOpen(false))}>
                {link.label}
              </a>
            </li>
          ))}
          {account && (
            <li className="nav-phone">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  account.onClick();
                }}
              >
                {account.label}
              </button>
            </li>
          )}
        </ul>

        <div className="nav-end">
          {account && (
            <button type="button" className="btn ghost small nav-quote" onClick={account.onClick}>
              <span>{account.label}</span>
            </button>
          )}
          <button type="button" className="btn solid small nav-start" onClick={onStart}>
            <span>{COPY.nav.start}</span>
          </button>
          <button
            className="menu-btn"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="navLinks"
            aria-label="Menu"
            onClick={() => setMenuOpen(open => !open)}
          >
            <i />
            <i />
          </button>
        </div>
      </nav>
    </header>
  );
}

/* ------------------------------------------------------------ marquee */

function Marquee() {
  const items = [...COPY.marquee, ...COPY.marquee];
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track">
        {items.map((phrase, i) => (
          <span key={i}>{phrase}</span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------- how it works */

function HowItWorks() {
  const head = useReveal();
  return (
    <section className="sec how" id="how" aria-labelledby="howH">
      <div className="pw-container">
        <header className="sec-head">
          <div className="reveal" {...head}>
            <span className="chip">{COPY.how.eyebrow}</span>
            <h2 id="howH" className="mis">
              {COPY.how.headingBefore} <em>{COPY.how.headingAccent}</em> {COPY.how.headingAfter}
            </h2>
            <p className="lede">{COPY.how.sub}</p>
          </div>
        </header>
        <ol className="steps">
          {COPY.how.steps.map((step, i) => (
            <StepCard key={step.art} step={step} index={i} />
          ))}
        </ol>
      </div>
    </section>
  );
}

function StepCard({ step, index }: { step: (typeof COPY.how.steps)[number]; index: number }) {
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

/* ----------------------------------------------------------- the plan */

function InkPicker({ selected, onSelect, labelledBy }: { selected: number; onSelect: (i: number) => void; labelledBy: string }) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const next = (selected + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : INK_PAIRS.length - 1)) % INK_PAIRS.length;
    onSelect(next);
    refs.current[next]?.focus();
  };
  return (
    <div className="ink-picker" role="radiogroup" aria-labelledby={labelledBy} onKeyDown={onKeyDown}>
      {INK_PAIRS.map((p, i) => (
        <button
          key={p.name}
          ref={el => {
            refs.current[i] = el;
          }}
          className="ink-opt"
          type="button"
          role="radio"
          aria-checked={i === selected}
          aria-label={p.name}
          title={p.name}
          tabIndex={i === selected ? 0 : -1}
          onClick={() => onSelect(i)}
        >
          <InkSwatchSvg a={p.a} b={p.b} />
        </button>
      ))}
    </div>
  );
}

function PlanSection({ pair, onPair }: { pair: number; onPair: (i: number) => void }) {
  const inks = INK_PAIRS[pair];
  const head = useReveal();
  const picker = useReveal(70);
  const [reinkTick, setReinkTick] = useState(0);

  return (
    <section className="sec shop" id="plan" aria-labelledby="planH" style={{ '--ia': inks.a, '--ib': inks.b } as React.CSSProperties}>
      <div className="pw-container">
        <header className="sec-head split">
          <div className="reveal" {...head}>
            <span className="chip">{COPY.plan.eyebrow}</span>
            <h2 id="planH" className="mis">
              {COPY.plan.headingBefore} <em>{COPY.plan.headingAccent}</em> {COPY.plan.headingAfter}
            </h2>
            <p className="lede">{COPY.plan.sub}</p>
          </div>
          <div className="inks reveal" {...picker}>
            <p className="inks-label" id="inksLabel">
              {COPY.plan.pickLabel}
            </p>
            <InkPicker
              selected={pair}
              onSelect={i => {
                if (i !== pair) setReinkTick(t => t + 1);
                onPair(i);
              }}
              labelledBy="inksLabel"
            />
            <p className="inks-now" aria-live="polite">
              <span>{inks.name}</span>
              <span className="inks-hint">{COPY.plan.pickHint}</span>
            </p>
          </div>
        </header>
        <ul className="shop-grid">
          {PLAN_PARTS.map((part, i) => (
            <PlanCard key={part.art} part={part} index={i} reinkTick={reinkTick} />
          ))}
        </ul>
      </div>
    </section>
  );
}

function PlanCard({ part, index, reinkTick }: { part: (typeof PLAN_PARTS)[number]; index: number; reinkTick: number }) {
  const reveal = useReveal((index % 3) * 70);
  const artRef = useRef<HTMLDivElement | null>(null);
  const [flash, setFlash] = useState(false);
  const [touchLoupe, setTouchLoupe] = useState(false);

  useEffect(() => {
    if (reinkTick === 0) return;
    setFlash(true);
    const id = window.setTimeout(() => setFlash(false), 460);
    return () => window.clearTimeout(id);
  }, [reinkTick]);

  const placeLoupe = (clientX: number, clientY: number, inset = 0) => {
    const el = artRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--lx', `${Math.max(inset, Math.min(rect.width - inset, clientX - rect.left))}px`);
    el.style.setProperty('--ly', `${Math.max(inset, Math.min(rect.height - inset, clientY - rect.top))}px`);
  };
  const clearLoupe = () => {
    artRef.current?.style.removeProperty('--lx');
    artRef.current?.style.removeProperty('--ly');
  };

  return (
    <li>
      <article className="p-card reveal" {...reveal}>
        {part.tag && <span className="tag">{part.tag}</span>}
        <div
          ref={artRef}
          className={`art${flash ? ' reinking' : ''}${touchLoupe ? ' loupe-active' : ''}`}
          onPointerMove={e => e.pointerType !== 'touch' && placeLoupe(e.clientX, e.clientY)}
          onPointerLeave={clearLoupe}
          onClick={e => {
            // Touch screens: a tap puts the 4× loupe down, a second tap lifts it.
            if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
            if (touchLoupe) clearLoupe();
            else placeLoupe(e.clientX, e.clientY, 24);
            setTouchLoupe(!touchLoupe);
          }}
        >
          <PlanArtwork art={part.art} prefix={`plan-${part.art}-`} />
          <span className="loupe" aria-hidden="true" />
          <span className="ring" aria-hidden="true" />
        </div>
        <div className="p-body">
          <div className="p-top">
            <h3>{part.name}</h3>
            <span className="price">{String(index + 1).padStart(2, '0')}</span>
          </div>
          <span className="spec">{part.spec}</span>
          <p>{part.desc}</p>
        </div>
      </article>
    </li>
  );
}

/* ------------------------------------------------------ runway check */

const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const HORIZON = 60;

/**
 * Months until the cash runs out: each month revenue minus spend is added to the bank, and revenue
 * grows by `growth` (a fraction). Null when the cash lasts past the horizon.
 */
export function runwayMonths(cash: number, spend: number, revenue: number, growth: number): number | null {
  let bank = cash;
  let rev = revenue;
  for (let m = 1; m <= HORIZON; m++) {
    bank += rev - spend;
    if (bank < 0) return m - 1 + Math.max(0, Math.min(1, (bank - (rev - spend)) / (spend - rev)));
    rev *= 1 + growth;
  }
  return null;
}

function NumberField({ id, label, value, onChange }: { id: string; label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={0}
        step={1000}
        value={Number.isFinite(value) ? value : ''}
        onChange={e => onChange(Math.max(0, Number(e.target.value) || 0))}
      />
    </div>
  );
}

function RunwaySection({ onStart }: { onStart: () => void }) {
  const copy = useReveal();
  const form = useReveal(70);
  const [cash, setCash] = useState(500000);
  const [spend, setSpend] = useState(60000);
  const [revenue, setRevenue] = useState(15000);
  const [growth, setGrowth] = useState(8);

  const months = useMemo(() => runwayMonths(cash, spend, revenue, growth / 100), [cash, spend, revenue, growth]);
  const estimate = months === null ? `${HORIZON}+ months` : months < 1 ? 'Under a month' : `${months.toFixed(1)} months`;

  return (
    <section className="sec quote" id="runway" aria-labelledby="runwayH" style={{ '--ia': INK_PAIRS[0].a, '--ib': INK_PAIRS[0].b } as React.CSSProperties}>
      <div className="pw-container quote-grid">
        <div className="quote-copy reveal" {...copy}>
          <span className="chip inv">{COPY.runway.eyebrow}</span>
          <h2 id="runwayH" className="mis">
            {COPY.runway.headingBefore} <em>{COPY.runway.headingAccent}</em> {COPY.runway.headingAfter}
          </h2>
          <p className="lede">{COPY.runway.sub}</p>
          <ul className="perks">
            {COPY.runway.perks.map(perk => (
              <li key={perk}>{perk}</li>
            ))}
          </ul>
          <div className="estimate" aria-live="polite">
            <span className="lbl">{COPY.runway.estLabel}</span>
            <output className="est-num" htmlFor="rCash rSpend rRevenue rGrowth">
              {estimate}
            </output>
            <span className="est-meta">
              {rupees(spend)} a month out · {rupees(revenue)} in, growing {growth}% a month
            </span>
            <span className="est-note">{COPY.runway.estNote}</span>
          </div>
        </div>
        <div className="reveal" {...form}>
          <form
            className="qform"
            aria-label="Runway check"
            onSubmit={e => {
              e.preventDefault();
              onStart();
            }}
          >
            <NumberField id="rCash" label="Money in the bank (₹)" value={cash} onChange={setCash} />
            <NumberField id="rSpend" label="Spend each month (₹)" value={spend} onChange={setSpend} />
            <NumberField id="rRevenue" label="Revenue each month now (₹)" value={revenue} onChange={setRevenue} />
            <div className="field">
              <label htmlFor="rGrowth">
                Revenue growth: <b>{growth}%</b> <i>a month</i>
              </label>
              <input id="rGrowth" type="range" min={0} max={30} step={1} value={growth} onChange={e => setGrowth(Number(e.target.value))} />
            </div>
            <button className="btn solid wide" type="submit">
              <span>{COPY.runway.submit}</span>
              <span className="arr" aria-hidden="true">
                →
              </span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- nova */

function NovaSection() {
  const copy = useReveal();
  const pull = useReveal<HTMLQuoteElement>(80);
  const rules = useReveal(140);
  const [role, setRole] = useState(0);

  return (
    <section className="sec studio" id="nova" aria-labelledby="novaH">
      <div className="pw-container studio-grid">
        <div className="studio-copy">
          <div className="reveal" {...copy}>
            <span className="chip">{COPY.nova.eyebrow}</span>
            <h2 id="novaH" className="mis">
              {COPY.nova.headingBefore} <em>{COPY.nova.headingAccent}</em>
            </h2>
            <div className="studio-body">
              {COPY.nova.body.map(p => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <div role="group" aria-label={COPY.nova.rolesLabel} className="roles">
              {NOVA_ROLES.map((r, i) => (
                <button key={r.name} type="button" className="chip role" aria-pressed={i === role} onClick={() => setRole(i)}>
                  {r.name}
                </button>
              ))}
            </div>
            <p className="role-line" aria-live="polite">
              {NOVA_ROLES[role].line} <span className="lbl">In your workspace: {MODULE_LABELS[NOVA_ROLES[role].stage]}</span>
            </p>
          </div>
          <ul className="stats">
            {COPY.nova.stats.map((stat, i) => (
              <Stat key={stat.label} value={stat.value} label={stat.label} index={i} />
            ))}
          </ul>
        </div>

        <div className="studio-art">
          <div className="halftone-slab" aria-hidden="true">
            <HalftoneSlabSvg />
          </div>
          <blockquote className="pull reveal" {...pull}>
            <p>{COPY.nova.quote}</p>
            <footer>{COPY.nova.quoteBy}</footer>
          </blockquote>
          <div className="rules reveal" {...rules}>
            <i className="tape t1" aria-hidden="true" />
            <h3>{COPY.nova.rulesTitle}</h3>
            <ol>
              {COPY.nova.rules.map(rule => (
                <li key={rule}>{rule}</li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ value, label, index }: { value: number; label: string; index: number }) {
  const reveal = useReveal(index * 60);
  const count = useCountUp(value);
  return (
    <li>
      <div className="reveal" {...reveal}>
        <b ref={count.ref}>{count.value}</b>
        <span>{label}</span>
      </div>
    </li>
  );
}

/* ---------------------------------------------------------------- faq */

function FaqSection() {
  const head = useReveal();
  return (
    <section className="sec faq" id="faq" aria-labelledby="faqH">
      <div className="pw-container faq-grid">
        <header className="sec-head">
          <div className="reveal" {...head}>
            <span className="chip">{COPY.faq.eyebrow}</span>
            <h2 id="faqH" className="mis">
              {COPY.faq.headingBefore} <em>{COPY.faq.headingAccent}</em>
            </h2>
          </div>
        </header>
        <div className="faq-list">
          {COPY.faq.items.map((item, i) => (
            <details key={item.q} name="faq" open={i === 0}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ closing */

function Closing({ onStart, returning }: { onStart: () => void; returning: { name: string; open: () => void } | null }) {
  const copy = useReveal();
  const ctas = useReveal(70);
  return (
    <section className="news" id="start" aria-labelledby="startH">
      <div className="pw-container news-in">
        <div className="reveal" {...copy}>
          <span className="chip ink">{COPY.closing.eyebrow}</span>
          <h2 id="startH">
            {COPY.closing.headingBefore} <em>{COPY.closing.headingAccent}</em>
          </h2>
          <p className="lede">{COPY.closing.sub}</p>
        </div>
        <div className="reveal news-cta" {...ctas}>
          <button type="button" className="btn solid dark" onClick={onStart}>
            <span>{COPY.hero.cta}</span>
            <span className="arr" aria-hidden="true">
              →
            </span>
          </button>
          {returning && (
            <button type="button" className="btn" onClick={returning.open}>
              <span>Continue with {returning.name}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- footer */

function Footer({ onStart, onSignIn }: { onStart: () => void; onSignIn?: () => void }) {
  return (
    <footer className="foot">
      <div className="pw-container foot-in">
        <p className="wordmark mis" aria-hidden="true">
          <span>Genesis</span>
        </p>
        <p className="foot-blurb">{COPY.footer.blurb}</p>
        <div className="foot-cols">
          {COPY.footer.cols.map(col => (
            <div key={col.title}>
              <h3>{col.title}</h3>
              <ul>
                {col.links.map(link => (
                  <li key={link.label}>
                    <a href={link.href} onClick={e => onAnchor(e, link.href)}>
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h3>Get going</h3>
            <ul>
              <li>
                <button type="button" onClick={onStart}>
                  {COPY.nav.start}
                </button>
              </li>
              {onSignIn && (
                <li>
                  <button type="button" onClick={onSignIn}>
                    {COPY.nav.signIn}
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>
        <p className="legal">{COPY.footer.legal}</p>
      </div>
    </footer>
  );
}
