import { useCallback, useEffect, useRef, useState } from 'react';
import { BagDrawer, type BagLineItem } from './components/BagDrawer';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { HowItWorks } from './components/HowItWorks';
import { Marquee } from './components/Marquee';
import { Navbar } from './components/Navbar';
import { NewsletterSection } from './components/NewsletterSection';
import { QuoteSection } from './components/QuoteSection';
import { ShopSection } from './components/ShopSection';
import { StudioSection } from './components/StudioSection';
import { COPY } from './data/content';

export default function App() {
  const [selectedPair, setSelectedPair] = useState(0);
  const [bagOpen, setBagOpen] = useState(false);
  const [bagItems, setBagItems] = useState<BagLineItem[]>([]);
  const [bagBump, setBagBump] = useState(false);

  const bagBtnRef = useRef<HTMLButtonElement | null>(null);
  const bumpTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => window.clearTimeout(bumpTimerRef.current);
  }, []);

  const bagCount = bagItems.reduce((sum, item) => sum + item.qty, 0);

  const handleAddToBag = useCallback(
    (productId: string) => {
      setBagItems((prev) => {
        const idx = prev.findIndex(
          (item) => item.id === productId && item.pairIndex === selectedPair
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
          return next;
        }
        return [...prev, { id: productId, pairIndex: selectedPair, qty: 1 }];
      });

      setBagBump(true);
      window.clearTimeout(bumpTimerRef.current);
      bumpTimerRef.current = window.setTimeout(() => setBagBump(false), 320);
    },
    [selectedPair]
  );

  const handleUpdateQty = useCallback((index: number, delta: number) => {
    setBagItems((prev) => {
      const next = [...prev];
      const item = next[index];
      if (!item) return prev;
      const qty = item.qty + delta;
      if (qty <= 0) {
        next.splice(index, 1);
      } else {
        next[index] = { ...item, qty };
      }
      return next;
    });
  }, []);

  const handleRemove = useCallback((index: number) => {
    setBagItems((prev) => prev.filter((_, i) => i !== index));
  }, []);

  return (
    <>
      {/* Animated SVG turbulence filter for ink-bleed hover on Hero headline words */}
      <svg className="defs" width="0" height="0" aria-hidden="true" focusable="false">
        <filter id="inkbleed" x="-5%" y="-10%" width="110%" height="120%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".045 .09"
            numOctaves={2}
            seed={7}
            result="n"
          >
            <animate
              attributeName="baseFrequency"
              dur=".9s"
              values=".045 .09;.06 .11;.04 .08;.045 .09"
              repeatCount="indefinite"
            />
          </feTurbulence>
          <feDisplacementMap
            in="SourceGraphic"
            in2="n"
            scale={3.2}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>

      <a className="skip" href="#shop">
        {COPY.skipLink}
      </a>

      <Navbar
        bagCount={bagCount}
        bagBump={bagBump}
        onOpenBag={() => setBagOpen(true)}
        bagBtnRef={bagBtnRef}
      />

      <main>
        <Hero />
        <Marquee />
        <HowItWorks />
        <ShopSection
          selectedPair={selectedPair}
          onSelectPair={setSelectedPair}
          onAddToBag={handleAddToBag}
        />
        <QuoteSection
          selectedPair={selectedPair}
          onSelectPair={setSelectedPair}
        />
        <StudioSection />
        <FaqSection />
        <NewsletterSection />
      </main>

      <Footer />

      <BagDrawer
        open={bagOpen}
        items={bagItems}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemove}
        returnFocusRef={bagBtnRef}
      />

      <div className="paper-grain" aria-hidden="true" />
    </>
  );
}
