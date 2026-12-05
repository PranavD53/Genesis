import React, { useRef } from 'react';
import { SHOP_CONFIG } from '../data/content';
import { InkSwatchSvg } from '../lib/risoArt';

interface InkPickerProps {
  selectedIndex: number;
  onSelect: (index: number) => void;
  labelledBy: string;
  small?: boolean;
}

export function InkPicker({
  selectedIndex,
  onSelect,
  labelledBy,
  small = false,
}: InkPickerProps) {
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const total = SHOP_CONFIG.inkPairs.length;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
      return;
    }
    e.preventDefault();
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : total - 1;
    const next = (selectedIndex + delta) % total;
    onSelect(next);
    btnRefs.current[next]?.focus();
  };

  return (
    <div
      className={`ink-picker${small ? ' small' : ''}`}
      role="radiogroup"
      aria-labelledby={labelledBy}
      onKeyDown={handleKeyDown}
    >
      {SHOP_CONFIG.inkPairs.map((pair, idx) => {
        const checked = idx === selectedIndex;
        return (
          <button
            key={pair.name}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            className="ink-opt"
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={pair.name}
            title={pair.name}
            tabIndex={checked ? 0 : -1}
            onClick={() => onSelect(idx)}
          >
            <InkSwatchSvg a={pair.a} b={pair.b} />
          </button>
        );
      })}
    </div>
  );
}
