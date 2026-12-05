import React, { useEffect, useRef, useState } from 'react';
import { COPY, formatMoney, SHOP_CONFIG } from '../data/content';
import { ProductArtwork } from '../lib/risoArt';

export interface BagLineItem {
  id: string;
  pairIndex: number;
  qty: number;
}

interface BagDrawerProps {
  open: boolean;
  items: BagLineItem[];
  onClose: () => void;
  onUpdateQty: (index: number, delta: number) => void;
  onRemove: (index: number) => void;
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
}

export function BagDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemove,
  returnFocusRef,
}: BagDrawerProps) {
  const drawerRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [checkoutNote, setCheckoutNote] = useState('');

  const subtotal = items.reduce((sum, item) => {
    const product = SHOP_CONFIG.products.find((p) => p.id === item.id);
    return sum + (product?.price ?? 0) * item.qty;
  }, 0);

  const remainingForFreeShip = Math.max(
    0,
    SHOP_CONFIG.freeShippingOver - subtotal
  );
  const shipRatio = Math.min(1, subtotal / SHOP_CONFIG.freeShippingOver);

  useEffect(() => {
    if (!open) {
      setCheckoutNote('');
      return;
    }

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 40);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        returnFocusRef.current?.focus();
        return;
      }
      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = Array.from(
          drawerRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, returnFocusRef]);

  const handleClose = () => {
    onClose();
    returnFocusRef.current?.focus();
  };

  return (
    <>
      <div
        className={`scrim${open ? ' on' : ''}`}
        aria-hidden="true"
        onClick={handleClose}
      />

      <aside
        ref={drawerRef}
        className={`bag${open ? ' on' : ''}`}
        id="bag"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bagT"
        aria-hidden={!open}
      >
        <header className="bag-head">
          <h2 id="bagT">{SHOP_CONFIG.bag.title}</h2>
          <button
            ref={closeBtnRef}
            className="bag-close"
            type="button"
            aria-label="Close bag"
            onClick={handleClose}
          >
            ×
          </button>
        </header>

        <div className="ship" aria-live="polite">
          {remainingForFreeShip > 0 ? (
            <span>
              {formatMoney(remainingForFreeShip)} to go for free UK shipping
            </span>
          ) : (
            <span>
              {COPY.shop.free} {formatMoney(SHOP_CONFIG.freeShippingOver)}:
              unlocked
            </span>
          )}
          <div className="bar">
            <i style={{ transform: `scaleX(${shipRatio})` }} />
          </div>
        </div>

        {items.length === 0 ? (
          <p className="bag-empty">{SHOP_CONFIG.bag.empty}</p>
        ) : (
          <ul className="bag-list">
            {items.map((item, idx) => {
              const product = SHOP_CONFIG.products.find(
                (p) => p.id === item.id
              );
              const pair = SHOP_CONFIG.inkPairs[item.pairIndex];
              if (!product || !pair) return null;

              return (
                <li key={`${item.id}-${item.pairIndex}`}>
                  <div
                    className="b-art"
                    style={
                      {
                        '--ia': pair.a,
                        '--ib': pair.b,
                        '--sheet': 'var(--paper)',
                      } as React.CSSProperties
                    }
                  >
                    <ProductArtwork
                      art={product.art}
                      prefix={`bag-${idx}-${product.id}-`}
                    />
                  </div>

                  <div className="b-info">
                    <h3>{product.name}</h3>
                    <small>
                      {pair.name} · {product.spec}
                    </small>
                    <div className="qty">
                      <button
                        type="button"
                        aria-label={`Fewer ${product.name}`}
                        onClick={() => onUpdateQty(idx, -1)}
                      >
                        −
                      </button>
                      <span aria-live="polite">{item.qty}</span>
                      <button
                        type="button"
                        aria-label={`More ${product.name}`}
                        onClick={() => onUpdateQty(idx, 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="b-right">
                    <div className="b-price">
                      {formatMoney(product.price * item.qty)}
                    </div>
                    <button
                      type="button"
                      className="b-rm"
                      onClick={() => onRemove(idx)}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <footer className="bag-foot">
          <div className="sub" aria-live="polite">
            <span>{SHOP_CONFIG.bag.subtotal}</span>
            <b>{formatMoney(subtotal)}</b>
          </div>

          <button
            className="btn solid wide"
            type="button"
            disabled={items.length === 0}
            onClick={() => setCheckoutNote(SHOP_CONFIG.bag.done)}
          >
            <span>{SHOP_CONFIG.bag.checkout}</span>
            <span className="arr" aria-hidden="true">
              →
            </span>
          </button>

          {checkoutNote && (
            <p className="bag-note" role="status">
              {checkoutNote}
            </p>
          )}
        </footer>
      </aside>
    </>
  );
}
