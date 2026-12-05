import React, { useRef, useState } from 'react';
import { COPY } from '../data/content';
import { useReveal } from '../hooks/useReveal';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function NewsletterSection() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const copyReveal = useReveal();
  const formReveal = useReveal(70);

  const validate = (val: string) => {
    if (!EMAIL_RE.test(val.trim())) {
      return 'Add a valid email, then we can print you a welcome.';
    }
    return '';
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const err = validate(email);
    if (err) {
      setError(err);
      setSuccess('');
      inputRef.current?.focus();
      return;
    }
    setError('');
    setSuccess(COPY.newsletter.success);
    setEmail('');
  };

  return (
    <section className="news" id="news" aria-labelledby="newsH">
      <div className="pw-container news-in">
        <div className="reveal" {...copyReveal}>
          <span className="chip ink">{COPY.newsletter.eyebrow}</span>
          <h2 id="newsH">
            {COPY.newsletter.headingBefore}{' '}
            <em>{COPY.newsletter.headingAccent}</em>{' '}
            {COPY.newsletter.headingAfter}
          </h2>
          <p className="lede">{COPY.newsletter.sub}</p>
        </div>

        <div className="reveal" {...formReveal}>
          <form
            className="nform"
            id="newsForm"
            noValidate
            aria-label="Newsletter signup"
            onSubmit={handleSubmit}
          >
            <label className="sr" htmlFor="nEmail">
              Email
            </label>
            <input
              ref={inputRef}
              id="nEmail"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder={COPY.newsletter.placeholder}
              value={email}
              aria-invalid={error ? 'true' : 'false'}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              onBlur={() => {
                if (email.trim()) setError(validate(email));
              }}
            />
            <button className="btn solid dark" type="submit">
              <span>{COPY.newsletter.cta}</span>
            </button>

            <span className="err" role="alert">
              {error}
            </span>

            {success && (
              <p className="form-ok" role="status">
                {success}
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
