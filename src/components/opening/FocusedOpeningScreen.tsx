import React, { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { getBusinessId, useVenture } from '../../context/VentureContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { MODULE_GROUPS, MODULE_LABELS } from '../../data/ventureModules';
import { motion as motionTokens } from '../../design-system/tokens';
import { ventureDisplayName } from '../../services/ventureName';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { ICONS } from '../common/VentureModuleNav';
import { useMagnet } from '../../hooks/useMagnet';
import { SECTIONS, buildStep, resetStory, story } from '../three/story';
import { CommandCenterPreview } from './CommandCenterPreview';
import { BUILD_PIECES, MODULE_SUMMARIES, NOVA_ROLES, RUN_BEATS } from './landingContent';
import { prefersReducedMotion, scrollToSection, useSmoothScroll } from './smoothScroll';

gsap.registerPlugin(ScrollTrigger, SplitText);

// three.js and the city arrive after the page's words, in their own chunk.
const LandingScene = lazy(() => import('./LandingScene'));

/** Whether this browser can draw the 3D city. */
function canDraw3D(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') || canvas.getContext('webgl')) as WebGLRenderingContextBase | null;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

const container = 'relative z-content mx-auto w-full max-w-[88rem] px-4 sm:px-8 lg:px-12';
// Each section fills the window, so the city stays in view around its glass panel.
const section = 'relative flex min-h-[100svh] items-center py-24';
// Frosted glass over the city. Text on it stays ink or body: lighter greys lose contrast where the city shows through.
const glass =
  'rounded-[1.75rem] border border-white/50 bg-surface p-6 shadow-[0_30px_80px_-32px_rgb(39_38_34/0.6)] backdrop-blur-2xl sm:p-10 dark:border-white/10';
const tintedGlass =
  'rounded-[1.75rem] border border-white/15 p-6 text-porcelain shadow-[0_30px_80px_-32px_rgb(39_38_34/0.7)] backdrop-blur-2xl sm:p-10 [&_*:focus-visible]:outline-apricot';
const sectionTitle = 'font-display text-[clamp(2.3rem,4.4vw,4.25rem)] leading-[1.02] tracking-[-0.015em]';
const primaryButton =
  'inline-flex items-center justify-center rounded-full bg-brand px-7 py-3.5 text-[0.95rem] font-medium text-on-brand shadow-lg shadow-brand/25 transition-colors hover:bg-brand-hover';
const glassButton =
  'inline-flex items-center justify-center rounded-full border border-white/60 bg-white/40 px-7 py-3.5 text-[0.95rem] font-medium text-ink backdrop-blur-xl transition-colors hover:bg-white/60 dark:border-white/15 dark:bg-white/10 dark:hover:bg-white/15';

/**
 * The landing page: seven sections telling Genesis's story, from an idea to a running business, on glass
 * panels over a 3D city. GSAP ScrollTrigger follows the scroll and the city's camera follows it; Lenis
 * smooths the scroll. Visitors who ask for reduced motion see the city still; browsers without WebGL see
 * the panels over the app's backdrop.
 */
export const FocusedOpeningScreen: React.FC = () => {
  const { resetVenture, businesses, activeBusinessId, switchBusiness } = useVenture();
  const { user, openAuthModal } = useAuth();
  const { theme } = useTheme();
  const root = useRef<HTMLDivElement>(null!);
  const [reduced] = useState(prefersReducedMotion);
  const [show3D] = useState(canDraw3D);
  const [step, setStep] = useState(0);
  const [role, setRole] = useState(0);
  const heroMagnet = useMagnet<HTMLButtonElement>(!reduced);
  const beginMagnet = useMagnet<HTMLButtonElement>(!reduced);
  useSmoothScroll(!reduced);

  const handleStartVenture = () => {
    if (!user) {
      openAuthModal('register', () => {
        resetVenture('input-1');
      });
      return;
    }
    resetVenture('input-1');
  };

  const returning = businesses.find(b => getBusinessId(b) === activeBusinessId) || businesses[0];

  useEffect(resetStory, []);

  useEffect(() => {
    if (!show3D || reduced) return;
    const follow = (e: PointerEvent) => {
      story.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      story.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', follow, { passive: true });
    return () => window.removeEventListener('pointermove', follow);
  }, [show3D, reduced]);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      // The part of the plan in focus follows the "how" section across the middle of the window.
      ScrollTrigger.create({
        trigger: '#how',
        start: 'top center',
        end: 'bottom center',
        onUpdate: self => {
          story.step = buildStep(self.progress);
          setStep(story.step);
        }
      });
      // The Genesis Core takes the shape of the section across the middle of the window.
      for (const id of SECTIONS) {
        ScrollTrigger.create({
          trigger: `#${id}`,
          start: 'top center',
          end: 'bottom center',
          onToggle: self => {
            if (self.isActive) story.section = id;
          }
        });
      }
      // The city's camera follows the whole page.
      ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: self => {
          story.scroll = self.progress;
        }
      });

      if (!reduced) {
        // The page's one entrance: the headline rises line by line, then the rest of the hero follows.
        SplitText.create('#hero-title', {
          type: 'lines',
          mask: 'lines',
          autoSplit: true,
          onSplit: self =>
            gsap.from(self.lines, {
              yPercent: 105,
              duration: motionTokens.duration.scene,
              ease: 'power4.out',
              stagger: 0.1,
              delay: 0.2
            })
        });
        gsap.from('[data-hero-rise]', {
          autoAlpha: 0,
          y: 18,
          duration: 0.9,
          ease: motionTokens.gsapEase,
          stagger: 0.08,
          delay: 0.6
        });
      }
    }, root);

    // Web fonts change line lengths and section heights: measure again once they're in.
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => ctx.revert();
  }, [reduced]);

  return (
    <div ref={root} className="relative text-ink">
      {show3D && (
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <LandingScene dark={theme === 'dark'} still={reduced} />
          </Suspense>
        </ErrorBoundary>
      )}

      {/* 1. Where it starts */}
      <section
        id="top"
        aria-labelledby="hero-title"
        className="relative flex min-h-[100svh] items-end pb-6 pt-28 sm:pb-10 lg:items-center lg:pb-16"
      >
        <div className={container}>
          <div className={`${glass} max-w-[42rem]`}>
            <h1
              id="hero-title"
              className="font-display text-[clamp(2.6rem,5.6vw,5.25rem)] leading-[0.98] tracking-[-0.02em]"
            >
              Every great company starts somewhere.{' '}
              <br />
              Start yours here.
            </h1>
            <p data-hero-rise className="mt-6 text-xl text-ink">
              Your idea. Your AI co-founder. Your next big venture.
            </p>
            <p data-hero-rise className="mt-3 max-w-[34rem] leading-relaxed text-body">
              Describe your idea in plain words. Genesis searches the live web, builds your market, money and
              90-day plan, then stays to help you run the business.
            </p>
            <div data-hero-rise className="mt-8 flex flex-col gap-3 sm:flex-row">
              <motion.button {...heroMagnet} type="button" onClick={handleStartVenture} className={primaryButton}>
                Build your venture
              </motion.button>
              <button type="button" onClick={() => scrollToSection('how')} className={glassButton}>
                Explore Genesis
              </button>
            </div>
            {returning && (
              <p data-hero-rise className="mt-6 text-sm text-body">
                <button
                  type="button"
                  onClick={() => switchBusiness(getBusinessId(returning), 'library')}
                  className="underline decoration-accent decoration-2 underline-offset-4 transition-colors hover:text-ink"
                >
                  Continue with {ventureDisplayName(returning.startupDetails, 'your venture')}
                </button>
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 2. The plan */}
      <section id="how" aria-labelledby="how-title" className={section}>
        <div className={`${container} flex lg:justify-end`}>
          <div className={`${glass} w-full max-w-[38rem]`}>
            <h2 id="how-title" className={sectionTitle}>
              An idea is just the beginning.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-body">
              From one conversation, Genesis builds six connected parts of a plan, using a live web search and your
              answers.
            </p>
            <ol className="mt-8 space-y-1">
              {BUILD_PIECES.map((piece, i) => {
                const current = i === step;
                return (
                  <li
                    key={piece.stage}
                    aria-current={current ? 'step' : undefined}
                    className={`border-l-2 py-2.5 pl-5 transition-colors duration-500 ${
                      current ? 'border-accent' : 'border-ink/15'
                    }`}
                  >
                    <h3 className="flex items-baseline gap-4 text-[1.05rem] font-medium text-ink">
                      <span className="font-mono text-sm text-body">{i + 1}</span>
                      {MODULE_LABELS[piece.stage]}
                    </h3>
                    <p className="pl-8 pt-1.5 text-sm leading-relaxed text-body">{piece.line}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* 3. Nova and the team around you */}
      <section id="nova" aria-labelledby="nova-title" className={section}>
        <div className={container}>
          <div className={`${tintedGlass} w-full max-w-[38rem] bg-forest/80`}>
            <h2 id="nova-title" className={sectionTitle}>
              You don’t have to build alone.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-porcelain/85">
              Nova, your AI co-founder, works beside you in every part of your venture. Type to it, or talk in English
              or one of ten Indian languages. It changes nothing until you say yes, and your activity log keeps the
              record.
            </p>
            <div role="group" aria-label="Who works with you" className="mt-8 flex flex-wrap gap-2">
              {NOVA_ROLES.map((r, i) => (
                <button
                  key={r.name}
                  type="button"
                  aria-pressed={i === role}
                  onClick={() => {
                    story.role = i;
                    setRole(i);
                  }}
                  className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                    i === role
                      ? 'border-apricot bg-apricot text-charcoal'
                      : 'border-porcelain/30 bg-white/5 text-porcelain hover:border-porcelain/60 hover:bg-white/10'
                  }`}
                >
                  {r.name}
                </button>
              ))}
            </div>
            <div aria-live="polite" className="mt-7 min-h-[7rem]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={role}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: motionTokens.duration.base, ease: motionTokens.ease }}
                >
                  <p className="font-display text-2xl leading-snug sm:text-[1.75rem]">{NOVA_ROLES[role].line}</p>
                  <p className="mt-3 text-sm text-porcelain/80">
                    In your workspace: {MODULE_LABELS[NOVA_ROLES[role].stage]}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Running the business */}
      <section id="run" aria-labelledby="run-title" className={section}>
        <div className={`${container} flex lg:justify-end`}>
          <div className={`${glass} w-full max-w-[38rem]`}>
            <h2 id="run-title" className={sectionTitle}>
              From strategy to something real.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-body">
              Once the plan is built, Genesis is where you run the business, day to day.
            </p>
            <dl className="mt-9 grid gap-x-10 gap-y-7 sm:grid-cols-2">
              {RUN_BEATS.map(beat => (
                <div key={beat.stage} className="border-t border-ink/15 pt-4">
                  <dt className="font-medium text-ink">{MODULE_LABELS[beat.stage]}</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-body">{beat.line}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* 5. Every page of the workspace */}
      <section id="capabilities" aria-labelledby="capabilities-title" className={section}>
        <div className={container}>
          <div className={glass}>
            <div className="max-w-[44rem]">
              <h2 id="capabilities-title" className={sectionTitle}>
                Everything your venture needs. One intelligent ecosystem.
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-body">
                Every page works from the same venture, grouped the way the work happens.
              </p>
            </div>
            <div className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
              {MODULE_GROUPS.filter(group => group.title).map(group => (
                <div key={group.title}>
                  <h3 className="font-display text-[1.75rem] text-ink">{group.title}</h3>
                  <ul className="mt-5 space-y-5">
                    {group.items.map(item => {
                      const Icon = ICONS[item.stage];
                      return (
                        <li key={item.stage} className="flex gap-3.5">
                          <span aria-hidden="true" className="mt-0.5 shrink-0 text-accent">
                            <Icon className="h-[18px] w-[18px]" />
                          </span>
                          <div>
                            <p className="font-medium text-ink">{item.label}</p>
                            <p className="mt-1 text-sm leading-relaxed text-body">{MODULE_SUMMARIES[item.stage]}</p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. The workspace */}
      <section id="workspace" aria-labelledby="workspace-title" className={section}>
        <div className={container}>
          <div className={glass}>
            <div className="max-w-[44rem]">
              <h2 id="workspace-title" className={sectionTitle}>
                Your entire venture. One command center.
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-body">
                The overview reads like an investor memo: the verdict, the figures that matter and your next step,
                with every other page a click away.
              </p>
            </div>
            <CommandCenterPreview className="mt-10" />
          </div>
        </div>
      </section>

      {/* 7. Begin */}
      <section id="begin" aria-labelledby="begin-title" className={section}>
        <div className={`${container} flex justify-center`}>
          <div className={`${tintedGlass} w-full max-w-[46rem] bg-charcoal/80 text-center sm:px-14 sm:py-16`}>
            <h2
              id="begin-title"
              className="mx-auto max-w-[16ch] font-display text-[clamp(2.4rem,4.6vw,4.5rem)] leading-none tracking-[-0.015em]"
            >
              The world doesn’t need another idea. It needs your execution.
            </h2>
            <p className="mt-6 text-lg text-porcelain/85 sm:text-xl">Turn your ambition into a venture with Genesis.</p>
            <motion.button
              {...beginMagnet}
              type="button"
              onClick={handleStartVenture}
              className="mt-10 rounded-full bg-apricot px-8 py-4 font-medium text-charcoal transition-colors hover:bg-apricot/85"
            >
              Build your venture
            </motion.button>
            <p className="mt-5 text-sm text-porcelain/80">Your ventures stay private unless you share a link.</p>
            {show3D && (
              <p className="mt-10 text-xs text-porcelain/70">
                The city is{' '}
                <a
                  href="https://sketchfab.com/models/356c773c4b9a45d8b9d4aa04c60ecb27"
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-2 hover:text-porcelain"
                >
                  “Red City”
                </a>{' '}
                by jemepousse,{' '}
                <a
                  href="https://creativecommons.org/licenses/by/4.0/"
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-2 hover:text-porcelain"
                >
                  CC BY 4.0
                </a>
                , tinted and lit in fog for this page.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
