import React, { useEffect, useRef, useState } from 'react';
import { BRAND, COPY, LINKS } from '../data/content';

interface NavbarProps {
  bagCount: number;
  bagBump: boolean;
  onOpenBag: () => void;
  bagBtnRef: React.RefObject<HTMLButtonElement | null>;
}

export function Navbar({
  bagCount,
  bagBump,
  onOpenBag,
  bagBtnRef,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('click', onClickOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', onClickOutside);
    };
  }, [menuOpen]);

  const handleAnchorClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    setMenuOpen(false);
    if (!href.startsWith('#')) return;
    const target = href === '#top' ? null : document.querySelector(href);
    if (href === '#top' || target) {
      e.preventDefault();
      const top =
        href === '#top'
          ? 0
          : (target as HTMLElement).getBoundingClientRect().top +
            window.scrollY -
            74;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    }
  };

  return (
    <header className="nav" ref={navRef}>
      <nav className="nav-in" aria-label="Main">
        <a
          className="logo mis"
          href="#top"
          aria-label={`${BRAND.name}, home`}
          onClick={(e) => handleAnchorClick(e, '#top')}
        >
          <span>{BRAND.name}</span>
        </a>

        <ul
          className={`nav-links${menuOpen ? ' open' : ''}`}
          id="navLinks"
        >
          {COPY.nav.links.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                onClick={(e) => handleAnchorClick(e, link.href)}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="nav-end">
          <a
            className="btn ghost small nav-quote"
            href={LINKS.secondary}
            onClick={(e) => handleAnchorClick(e, LINKS.secondary)}
          >
            <span>{COPY.nav.quote}</span>
          </a>

          <button
            ref={bagBtnRef}
            className="bag-btn"
            id="bagBtn"
            type="button"
            aria-haspopup="dialog"
            aria-controls="bag"
            aria-label={`${COPY.nav.bag}, ${bagCount} ${bagCount === 1 ? 'item' : 'items'}`}
            onClick={onOpenBag}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M5 8h14l-1 12H6L5 8z" />
              <path d="M9 8V6a3 3 0 016 0v2" />
            </svg>
            <span className="sr">{COPY.nav.bag}</span>
            <span
              className={`bag-count${bagBump ? ' bump' : ''}`}
              aria-live="polite"
            >
              {bagCount}
            </span>
          </button>

          <button
            className="menu-btn"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="navLinks"
            aria-label="Menu"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <i />
            <i />
          </button>
        </div>
      </nav>
    </header>
  );
}
