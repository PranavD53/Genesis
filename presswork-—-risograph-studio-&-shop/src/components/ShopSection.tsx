import React, { useEffect, useRef, useState } from 'react';
import {
  COPY,
  formatMoney,
  SHOP_CONFIG,
  type Product,
} from '../data/content';
import { useReveal } from '../hooks/useReveal';
import { ProductArtwork } from '../lib/risoArt';
import { InkPicker } from './InkPicker';

interface ShopSectionProps {
  selectedPair: number;
  onSelectPair: (index: number) => void;
  onAddToBag: (productId: string) => void;
}

export function ShopSection({
  selectedPair,
  onSelectPair,
  onAddToBag,
}: ShopSectionProps) {
  const pair = SHOP_CONFIG.inkPairs[selectedPair];
  const headReveal = useReveal();
  const inksReveal = useReveal(70);
  const [reinkTick, setReinkTick] = useState(0);

  const handleSelectPair = (idx: number) => {
    if (idx !== selectedPair) {
      setReinkTick((t) => t + 1);
    }
    onSelectPair(idx);
  };

  return (
    <section
      className="sec shop"
      id="shop"
      aria-labelledby="shopH"
      style={
        {
          '--ia': pair.a,
          '--ib': pair.b,
        } as React.CSSProperties
      }
    >
      <div className="pw-container">
        <header className="sec-head split">
          <div className="reveal" {...headReveal}>
            <span className="chip">{COPY.shop.eyebrow}</span>
            <h2 id="shopH" className="mis">
              {COPY.shop.headingBefore} <em>{COPY.shop.headingAccent}</em>{' '}
              {COPY.shop.headingAfter}
            </h2>
            <p className="lede">{COPY.shop.sub}</p>
          </div>

          <div className="inks reveal" {...inksReveal}>
            <p className="inks-label" id="inksLabel">
              {COPY.shop.pickLabel}
            </p>
            <InkPicker
              selectedIndex={selectedPair}
              onSelect={handleSelectPair}
              labelledBy="inksLabel"
            />
            <p className="inks-now" aria-live="polite">
              <span>{pair.name}</span>
              <span className="inks-hint">{COPY.shop.pickHint}</span>
            </p>
          </div>
        </header>

        <ul className="shop-grid">
          {SHOP_CONFIG.products.map((product, idx) => (
            <ProductCard
              key={product.id}
              product={product}
              index={idx}
              reinkTick={reinkTick}
              onAdd={() => onAddToBag(product.id)}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}

function ProductCard({
  product,
  index,
  reinkTick,
  onAdd,
}: {
  product: Product;
  index: number;
  reinkTick: number;
  onAdd: () => void;
}) {
  const reveal = useReveal((index % 3) * 70);
  const artRef = useRef<HTMLDivElement | null>(null);
  const [added, setAdded] = useState(false);
  const [touchLoupe, setTouchLoupe] = useState(false);
  const [flash, setFlash] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (reinkTick === 0) return;
    setFlash(true);
    const id = window.setTimeout(() => setFlash(false), 460);
    return () => window.clearTimeout(id);
  }, [reinkTick]);

  useEffect(() => {
    return () => window.clearTimeout(timerRef.current);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const el = artRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    el.style.setProperty('--lx', `${x}px`);
    el.style.setProperty('--ly', `${y}px`);
  };

  const handlePointerLeave = () => {
    const el = artRef.current;
    if (!el) return;
    el.style.removeProperty('--lx');
    el.style.removeProperty('--ly');
  };

  // Touch equivalent for the 4x halftone loupe on mobile/tablet
  const handleArtClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const el = artRef.current;
    if (!el) return;
    if (touchLoupe) {
      setTouchLoupe(false);
      el.style.removeProperty('--lx');
      el.style.removeProperty('--ly');
    } else {
      const rect = el.getBoundingClientRect();
      const x = Math.max(24, Math.min(rect.width - 24, e.clientX - rect.left));
      const y = Math.max(24, Math.min(rect.height - 24, e.clientY - rect.top));
      el.style.setProperty('--lx', `${x}px`);
      el.style.setProperty('--ly', `${y}px`);
      setTouchLoupe(true);
    }
  };

  const handleAdd = () => {
    onAdd();
    setAdded(true);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setAdded(false), 1100);
  };

  return (
    <li>
      <article className="p-card reveal" {...reveal}>
        {product.tag && <span className="tag">{product.tag}</span>}
        <div
          ref={artRef}
          className={`art${flash ? ' reinking' : ''}${touchLoupe ? ' loupe-active' : ''}`}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onClick={handleArtClick}
        >
          <ProductArtwork art={product.art} prefix={`shop-${product.id}-`} />
          <span className="loupe" aria-hidden="true" />
          <span className="ring" aria-hidden="true" />
        </div>
        <div className="p-body">
          <div className="p-top">
            <h3>{product.name}</h3>
            <span className="price">{formatMoney(product.price)}</span>
          </div>
          <span className="spec">{product.spec}</span>
          <p>{product.desc}</p>
          <div className="p-buy">
            <button
              className="btn solid wide"
              type="button"
              disabled={added}
              onClick={handleAdd}
            >
              <span>{added ? `${COPY.shop.added} ✓` : COPY.shop.add}</span>
            </button>
          </div>
        </div>
      </article>
    </li>
  );
}
