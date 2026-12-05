import React, { useEffect, useRef, useState } from 'react';
import { COPY, PRICING, SHOP_CONFIG } from '../data/content';
import { prefersReducedMotion, useReveal } from '../hooks/useReveal';
import { InkPicker } from './InkPicker';

interface QuoteSectionProps {
  selectedPair: number;
  onSelectPair: (index: number) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface QuoteErrors {
  name?: string;
  email?: string;
  what?: string;
}

function calculateEstimate(qty: number, size: string, paper: string) {
  const breakMult = PRICING.breaks.find((b) => qty >= b.qty)?.mult ?? 1;
  const unit = (PRICING.size[size] ?? 0.1) * (PRICING.paper[paper] ?? 1) * breakMult;
  const mid = PRICING.setup + qty * unit;
  const lo = Math.round(mid * PRICING.spread[0]);
  const hi = Math.round(mid * PRICING.spread[1]);
  const days = 5 + Math.ceil(qty / 400);
  return { lo, hi, days };
}

export function QuoteSection({
  selectedPair,
  onSelectPair,
}: QuoteSectionProps) {
  const pair = SHOP_CONFIG.inkPairs[selectedPair];

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [what, setWhat] = useState('');
  const [size, setSize] = useState('A5');
  const [qty, setQty] = useState(250);
  const [paper, setPaper] = useState('Uncoated');
  const [neededBy, setNeededBy] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<QuoteErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const nameRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const whatRef = useRef<HTMLSelectElement | null>(null);

  const targetEst = calculateEstimate(qty, size, paper);
  const [displayEst, setDisplayEst] = useState({
    lo: targetEst.lo,
    hi: targetEst.hi,
  });
  const displayEstRef = useRef(displayEst);
  displayEstRef.current = displayEst;

  useEffect(() => {
    if (prefersReducedMotion()) {
      setDisplayEst({ lo: targetEst.lo, hi: targetEst.hi });
      return;
    }
    const startLo = displayEstRef.current.lo;
    const startHi = displayEstRef.current.hi;
    if (startLo === targetEst.lo && startHi === targetEst.hi) return;

    const start = performance.now();
    const duration = 420;
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const ease = 1 - (1 - p) * (1 - p);
      setDisplayEst({
        lo: Math.round(startLo + (targetEst.lo - startLo) * ease),
        hi: Math.round(startHi + (targetEst.hi - startHi) * ease),
      });
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [targetEst.lo, targetEst.hi]);

  const validateField = (field: keyof QuoteErrors, val: string): string => {
    if (field === 'name') {
      return val.trim().length > 1 ? '' : 'Tell us who to reply to.';
    }
    if (field === 'email') {
      return EMAIL_RE.test(val.trim()) ? '' : 'That email looks a bit off.';
    }
    if (field === 'what') {
      return val ? '' : 'Pick what we are printing.';
    }
    return '';
  };

  const handleBlur = (field: keyof QuoteErrors, val: string) => {
    const msg = validateField(field, val);
    setErrors((prev) => ({ ...prev, [field]: msg }));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors: QuoteErrors = {
      name: validateField('name', name),
      email: validateField('email', email),
      what: validateField('what', what),
    };
    setErrors(nextErrors);

    if (nextErrors.name) {
      nameRef.current?.focus();
      return;
    }
    if (nextErrors.email) {
      emailRef.current?.focus();
      return;
    }
    if (nextErrors.what) {
      whatRef.current?.focus();
      return;
    }

    setSubmitting(true);
    const refCode = `#PW-${Math.floor(1000 + Math.random() * 9000)}`;
    window.setTimeout(() => {
      setSubmitting(false);
      setSuccessMsg(COPY.quote.success.replace('{ref}', refCode));
      setName('');
      setEmail('');
      setWhat('');
      setSize('A5');
      setQty(250);
      setPaper('Uncoated');
      setNeededBy('');
      setNotes('');
      setErrors({});
    }, 280);
  };

  const copyReveal = useReveal();
  const formReveal = useReveal(80);

  return (
    <section
      className="sec quote"
      id="quote"
      aria-labelledby="quoteH"
      style={
        {
          '--ia': pair.a,
          '--ib': pair.b,
        } as React.CSSProperties
      }
    >
      <div className="pw-container quote-grid">
        <div className="quote-copy reveal" {...copyReveal}>
          <span className="chip inv">{COPY.quote.eyebrow}</span>
          <h2 id="quoteH" className="mis">
            {COPY.quote.headingBefore} <em>{COPY.quote.headingAccent}</em>{' '}
            {COPY.quote.headingAfter}
          </h2>
          <p className="lede">{COPY.quote.sub}</p>

          <ul className="perks">
            {COPY.quote.perks.map((perk) => (
              <li key={perk}>{perk}</li>
            ))}
          </ul>

          <div className="estimate" aria-live="polite">
            <span className="lbl">{COPY.quote.estLabel}</span>
            <output className="est-num" id="estNum">
              {SHOP_CONFIG.currency}
              {displayEst.lo} – {SHOP_CONFIG.currency}
              {displayEst.hi}
            </output>
            <span className="est-meta" id="estMeta">
              {qty.toLocaleString('en-GB')} × {size} · {paper} · about{' '}
              {targetEst.days} working days
            </span>
            <span className="est-note">{COPY.quote.estNote}</span>
          </div>
        </div>

        <div className="reveal" {...formReveal}>
          <form
            className="qform"
            id="quoteForm"
            noValidate
            aria-label="Custom print run quote request"
            onSubmit={handleSubmit}
          >
            <div className={`field${errors.name ? ' bad' : ''}`}>
              <label htmlFor="qName">Your name</label>
              <input
                ref={nameRef}
                id="qName"
                name="name"
                autoComplete="name"
                required
                value={name}
                aria-invalid={errors.name ? 'true' : 'false'}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                }}
                onBlur={() => handleBlur('name', name)}
              />
              <span className="err" role="alert">
                {errors.name || ''}
              </span>
            </div>

            <div className={`field${errors.email ? ' bad' : ''}`}>
              <label htmlFor="qEmail">Email</label>
              <input
                ref={emailRef}
                id="qEmail"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                required
                value={email}
                aria-invalid={errors.email ? 'true' : 'false'}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((p) => ({ ...p, email: '' }));
                }}
                onBlur={() => handleBlur('email', email)}
              />
              <span className="err" role="alert">
                {errors.email || ''}
              </span>
            </div>

            <div className={`field${errors.what ? ' bad' : ''}`}>
              <label htmlFor="qWhat">What are we printing?</label>
              <select
                ref={whatRef}
                id="qWhat"
                name="what"
                required
                value={what}
                aria-invalid={errors.what ? 'true' : 'false'}
                onChange={(e) => {
                  setWhat(e.target.value);
                  if (errors.what) setErrors((p) => ({ ...p, what: '' }));
                }}
                onBlur={() => handleBlur('what', what)}
              >
                <option value="">Choose one</option>
                {COPY.quote.whatOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              <span className="err" role="alert">
                {errors.what || ''}
              </span>
            </div>

            <div className="field">
              <label htmlFor="qSize">Size</label>
              <select
                id="qSize"
                name="size"
                value={size}
                onChange={(e) => setSize(e.target.value)}
              >
                {COPY.quote.sizes.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="field wide">
              <label htmlFor="qQty">
                Quantity: <b>{qty.toLocaleString('en-GB')}</b> sheets
              </label>
              <input
                id="qQty"
                name="qty"
                type="range"
                min={25}
                max={2000}
                step={25}
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label htmlFor="qPaper">Paper</label>
              <select
                id="qPaper"
                name="paper"
                value={paper}
                onChange={(e) => setPaper(e.target.value)}
              >
                {COPY.quote.papers.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="qDate">
                Needed by <i>(optional)</i>
              </label>
              <input
                id="qDate"
                name="date"
                type="date"
                value={neededBy}
                onChange={(e) => setNeededBy(e.target.value)}
              />
            </div>

            <div className="field wide">
              <span className="flabel" id="qInksL">
                Inks — {pair.name}
              </span>
              <InkPicker
                selectedIndex={selectedPair}
                onSelect={onSelectPair}
                labelledBy="qInksL"
                small
              />
            </div>

            <div className="field wide">
              <label htmlFor="qNote">Anything we should know?</label>
              <textarea
                id="qNote"
                name="notes"
                rows={3}
                placeholder="Folding, trimming, a deadline that makes you sweat"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <button
              className="btn solid wide"
              type="submit"
              disabled={submitting}
            >
              <span>{submitting ? 'Calculating...' : COPY.quote.submit}</span>
              <span className="arr" aria-hidden="true">
                →
              </span>
            </button>

            {successMsg && (
              <p className="form-ok" role="status">
                {successMsg}
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
