# Genesis frontend redesign

An audit of the frontend as it stood, and a report on the redesign that replaced it, December 2026.

The redesign changes how Genesis looks and moves. It does not change routes, APIs, authentication or
stored data, and it adds no features. Nothing is committed yet: the baseline is commit `926c569`.

## Summary

- **One brand system.** Seven colours, three typefaces and shared motion timings are defined once, in
  `src/design-system/tokens.ts`, and reach every screen through Tailwind.
- **Glass throughout.** Every canvas and surface fill is see-through and frosted, over a soft light behind
  the app. Panels, cards, menus, dialogs and bars all take it from the same tokens.
- **A new landing page.** Seven sections of glass panels over a 3D city, with the Genesis Core (the logo's
  amber core and rings, made of glass) floating in front and changing shape from section to section.
  GSAP ScrollTrigger drives the camera and the Core from the scroll, and Lenis smooths the scroll.
- **Interface motion.** Motion animates dialogs, menus, popovers, toasts and screen changes. anime.js draws
  the logo in when the landing page opens, and the two "Build your venture" buttons lean toward a nearby
  pointer.
- **The same page for everyone.** Visitors who prefer reduced motion see the city and the Core still.
  Browsers without WebGL show the panels over the app's backdrop. Every word and control is the same.

## 1. Audit: the frontend before the redesign

| Area | Before | After |
|---|---|---|
| Palette | "Ledger" greens on off-white: canvas `#F4F5F0`, ink `#15241D`, brand `#1F5C45`; dark theme `#0E1411` and `#7CC4A0` | Porcelain `#F4F0E8`, Sandstone `#D8C9B2`, Amber `#B47B43`, Forest `#263C35`, Charcoal `#272622`, Apricot `#E6A56D`, White |
| Type | Public Sans for the interface, Source Serif 4 for headings | Instrument Serif for display, Geist for reading and controls, Geist Mono for figures |
| Where colours are defined | CSS variables written by hand in `src/index.css` | Generated from `tokens.ts` by `tailwind.config.js` |
| Surfaces | Solid fills | Frosted glass over a soft light backdrop; solid for visitors who ask for less transparency or more contrast |
| Landing visuals | Floating cards with CSS float animations (`EternaCloudVisuals.tsx`) and fade-ins (`Reveal.tsx`) | A 3D city behind glass panels, and the Genesis Core changing shape through the page |
| Motion | CSS transitions and keyframes | Motion for the interface, GSAP ScrollTrigger for scroll, Lenis for smooth scrolling, anime.js for the logo |
| Page title | Genesis — Venture Intelligence Platform | Genesis · Where ideas become enterprises |

Because components already used role classes such as `bg-canvas` and `text-ink` rather than raw colours,
the workspace pages took on the new brand through the tokens alone. Their layouts were not rebuilt.

## 2. Design system

`src/design-system/tokens.ts` is the single source:

- `palette`: the seven brand colours, the same in both themes. The 3D scene and the landing's tinted
  panels (Forest and Charcoal) use it directly.
- `themes`: the job of each colour, per theme: canvas, surface, sand, ink, body, muted, faint, brand,
  accent, mark, and the status and severity colours. Every text colour is chosen to meet WCAG AA (4.5:1)
  on canvas and surface in both themes. `accent` reaches 3:1, so it is for large type, icons and rules,
  never small text.
- `glass`: per theme, how see-through canvas fills (0.55 light, 0.5 dark) and surface fills (0.62, 0.58)
  are, the blur behind them, the light along their top edge, and the soft glows behind the whole app.
- `fonts`, `motion` (durations and easing for Motion, GSAP and CSS) and `transitions` (Motion presets for
  popovers, dialog overlays and content that rises into place).

`tailwind.config.js` writes each theme as CSS variables (`:root, .light` and `.dark`) and exposes them as
utilities, so one class serves both themes and opacity modifiers such as `bg-brand/10` still work. It
also adds:

- `canvas` and `surface` colours whose alpha is multiplied by the theme's `--canvas-glass` or
  `--surface-glass`: this is what makes them glass;
- the `z-stage` (1) and `z-content` (2) layers, which keep the 3D canvas behind the landing's text;
- tighter corner radii, from 6 px (`lg`) to 16 px (`3xl`).

### Glass

The rules are at the top of `src/index.css`:

- `body::before` paints the theme's backdrop glows behind everything, so the glass has light to show.
- Every element with a `bg-surface` class is frosted (`blur(18px) saturate(1.5)`) and lit along its top
  edge. The rules use `:where()`, so a component's own classes win.
- A surface inside another surface is not frosted again, and neither is a surface that contains a fixed
  element such as a dialog: frosting would make the surface, not the window, the dialog's container.
- Top bars use the `glass-bar` class, which puts the frost on a layer behind the bar. A
  `backdrop-filter` on the bar itself would make it the backdrop root of its menus, and their frost would
  see only the bar.
- Solid fills (buttons, badges, the current page) catch the same light along their top edge.
- `prefers-reduced-transparency: reduce` and `prefers-contrast: more` make every surface solid, and so
  does printing.

To make one element less see-through, set its glass factor locally, as the landing's workspace preview
does with `[--canvas-glass:0.85]`. `bg-surface/90` does the opposite of what it suggests: the two alphas
multiply, so the surface becomes more see-through.

Text on glass over busy backgrounds stays `ink` or `body`. Lighter greys lose contrast where the city
shows through.

## 3. The landing page

The page is `src/components/opening/FocusedOpeningScreen.tsx`. Its copy is in
`src/components/opening/landingContent.ts`. Page names come from `MODULE_LABELS` and `MODULE_GROUPS` in
`src/data/ventureModules.ts`, so the landing and the workspace always use the same names.

| # | Section | Heading | What it shows | The Genesis Core |
|---|---|---|---|---|
| 1 | `#top` | Every great company starts somewhere. Start yours here. | The promise; "Build your venture" (registration first for signed-out visitors, then the intake); "Explore Genesis"; "Continue with {venture}" for returning founders | Right of the text: the amber glass core inside the mark's two rings |
| 2 | `#how` | An idea is just the beginning. | The six parts of the plan in order: market, competition, model, cash forecast, risk survey, 90-day brief | Moves left. One more orbit is drawn for each part of the plan as the list advances, up to six |
| 3 | `#nova` | You don't have to build alone. | Nova and seven roles (Researcher, Strategist, CFO, Scout, Clerk, Coach, Experts), each naming the workspace page where that work happens | Moves right. Seven glass beads, one per role, ride the orbits; the chosen role's bead grows and glows |
| 4 | `#run` | From strategy to something real. | Money desk, Documents, Live alerts, Activity log | Moves left, with the team still in orbit |
| 5 | `#capabilities` | Everything your venture needs. One intelligent ecosystem. | The workspace's 13 pages in its own four groups | Small, in the top right corner |
| 6 | `#workspace` | Your entire venture. One command center. | A replica of the Overview page, computed from the sample venture the app ships with, and captioned as a sample | Small, in the top left corner |
| 7 | `#begin` | The world doesn't need another idea. It needs your execution. | The final call to action, a privacy note and the city model's credit | The orbits fold away and a flower of eighteen rings opens around the panel |

Behind every section, the camera rises slowly over the city and the city turns with the scroll. Below
1024 px, where the panels fill the width, the Core waits above them: centred above the hero, small in
the top right corner after it, and centred again for the flower.

### Every claim maps to the code

| Claim on the page | Where it lives |
|---|---|
| Renewal emails 30 and 7 days before a document expires | `src/services/vault.ts` |
| Sales and spending from bank statements, Razorpay and bill photos; runway | `src/components/money/` |
| Daily checks for funding, schemes and news, each with an action | `src/components/intelligence/ContinuousSignalFeed.tsx` |
| Nova changes nothing until you say yes; voice in English and ten Indian languages | `src/components/nova/NovaPanel.tsx`, `src/services/voice.ts` |
| Eleven risk areas, each scored, each with what to do | `src/components/decision/RiskOpportunityRadar.tsx`, `src/types/venture.ts` |
| Startup India and DPIIT support | `src/components/resources/ResourcesAndLaunchKitView.tsx` |
| Validation sprint | `src/components/venture/BusinessDNAOrbit.tsx` |
| Weekly goals, daily check-ins, plans and vetted experts | `src/components/operate/`, `src/data/ventureOsCatalog.ts` |
| The sample venture in the workspace preview | `initialMockVentureState` in `src/data/mockVentureData.ts` |

## 4. The 3D scene

| File | Holds |
|---|---|
| `src/components/opening/LandingScene.tsx` | The canvas, the camera's path down the page and the frame-rate guard |
| `src/components/three/LullabyCity.tsx` | The city: the model, its tint per theme, its turn and the red sun |
| `src/components/three/red-city.glb`, `public/draco/` | The model, Draco-compressed (364 kB), and three.js's Draco decoder |
| `src/components/three/GenesisCore.tsx` | The Genesis Core: its parts, and its pose and shape per section |
| `src/components/three/story.ts` | The scroll state that the page writes and the scene reads, and `ringsFor` |

How it works:

- One fixed canvas fills the window behind the glass panels for the whole page. It is `aria-hidden`:
  everything it shows is also said in words.
- `story` is a plain mutable object. ScrollTrigger writes the page's scroll, the section across the middle
  of the window, the part of the plan in focus and the chosen Nova role, and the scene reads them every
  frame. Scrolling causes no React renders.
- The camera follows a three-point path (`PATH`) down the page, eased, and moves a little with the
  pointer. The city turns slowly by itself, and further as the page scrolls.
- The city is unlit: one shared material, tinted per theme, fading into fog the colour of the sky.
- The Core rides with the camera, 12 units in front of it, so it keeps its place on screen while the city
  moves behind it. Each section has a pose (where on screen, and how big) given as fractions of the
  window, with a second set of poses below 1024 px.
- The Core is transmission glass (`MeshPhysicalMaterial`, with dispersion and iridescence) around a gold
  knot and a swirl of sparks. It reflects a `RoomEnvironment` generated on the GPU, so there is nothing to
  download. The glass clears the depth buffer before it draws, so the city's buildings never cut through
  it.
- The orbits and the flower are lines that draw themselves in. They are Apricot in the dark theme and
  Porcelain in the light one, where Apricot disappeared into the orange sky.
- With the pointer over it, the Core spins faster and glows brighter.
- The canvas renders `flat`, with no tone mapping, so the palette's hex values appear as written.

Performance:

- three.js, React Three Fiber, the city and the Core load in their own chunks after the page's text. The
  scene fades in once the model has loaded.
- The pixel ratio is capped at 1.5 on phones and 1.75 elsewhere. If the first two seconds run below 45
  frames a second, `FrameBudget` drops it to 1.
- The glass costs a second drawing of the city each frame, into a buffer at 0.75 of the canvas's size
  (0.5 on phones).
- Geometries, materials, textures and the environment map are disposed of on unmount.

## 5. Scroll

- `src/components/opening/smoothScroll.ts` runs Lenis on GSAP's ticker and reports every scroll to
  ScrollTrigger, so the camera and the Core stay in step. Dialogs scroll natively. `scrollToSection` goes
  through Lenis when it runs.
- Each section sets `story.section` while it crosses the middle of the window. The "how" section also
  sets the part of the plan in focus, which marks the list and adds the Core's orbits.
- One trigger spanning the page writes its scroll progress for the camera.
- The hero headline rises line by line once (GSAP SplitText, masked lines), and the rest of the hero
  follows.
- ScrollTrigger measures again once the web fonts load, because they change line lengths and heights.

## 6. Interface motion

- `MotionConfig reducedMotion="user"` wraps the app, so every Motion animation follows the visitor's
  setting.
- Screens fade in on change. The fade animates opacity only, because a transform on the wrapper would
  trap the landing's fixed canvas.
- Dialogs (sign-in, account settings, expert booking, plan checkout, sharing), the account menu, the
  notifications panel and toasts use the `transitions` presets from the tokens.
- On the landing page the logo draws itself in: the core grows, then the inner and outer rings draw
  around it. anime.js does this with `createDrawable`, and only its `animation` and `svg` modules load,
  on demand (12.8 kB gzipped). The mark stays hidden until they arrive, and appears still if they take
  more than a second.
- The two "Build your venture" buttons lean toward a pointer within 50 px of them and spring back when it
  leaves (`src/hooks/useMagnet.ts`, after React Bits' Magnet, on Motion springs). Touch screens and
  reduced motion get plain buttons.

## 7. Accessibility

- **Reduced motion:** the city and the Core are drawn once and stay still, the Core in its hero pose.
  There is no Lenis, no headline animation, no logo draw-in, no magnetic pull and no Motion animation.
- **No WebGL:** `canDraw3D()` checks before loading the scene. If the scene still fails, an
  `ErrorBoundary` with an empty fallback leaves the page whole, with the panels over the app's backdrop.
- **Glass and contrast:** the landing's text was measured against what actually renders behind it (city,
  Core and frost) at every section, on desktop and phone, in both themes, and all of it meets WCAG AA.
  The workspace pages were measured the same way. Visitors who ask for less transparency or more
  contrast get solid surfaces.
- **Structure:** one `h1`, and every section is labelled by its heading. The plan's parts are an ordered
  list that marks the current one with `aria-current="step"`. Nova's roles are toggle buttons
  (`aria-pressed`), and the chosen role's description is announced through an `aria-live` region.
- **Focus:** every control shows a focus ring. On the Forest and Charcoal panels the ring is Apricot.

## 8. Changing things

| To change | Edit |
|---|---|
| A colour, font or timing | `src/design-system/tokens.ts`. Tailwind and the 3D scene both follow. |
| How see-through the glass is | `glass` in the tokens, or for one element a local `[--canvas-glass:…]` or `[--surface-glass:…]` class |
| Landing copy | `landingContent.ts`, and the headings in `FocusedOpeningScreen.tsx` |
| The camera's path | `PATH` in `LandingScene.tsx` |
| Where the Core sits and how big it is, per section | `WIDE` and `NARROW` in `GenesisCore.tsx` |
| What the Core shows per section | `ringsFor` in `story.ts`, and the section checks in the frame loop of `GenesisCore.tsx` |
| Add a section | Its id in `SECTIONS` (`story.ts`), the section in `FocusedOpeningScreen.tsx`, and a pose in both `WIDE` and `NARROW` (TypeScript asks for both) |

## 9. Verification

Run on 5 December 2026:

| Check | Result |
|---|---|
| `npm run lint` (TypeScript, app and node configs) | Pass |
| `npx vitest run` | 21 files and 255 tests pass, including `tests/ui/landing.test.tsx` and a test of `ringsFor` |
| `npm run build` (type checks, `vite build` and the server bundle) | Pass |

Browser checks, in headless Chromium with the API stubbed to return 503:

- desktop at 1440 × 900 in the light and dark themes, through all seven sections;
- phone at 390 × 844;
- reduced motion;
- the logo draw-in, the Core's hover, choosing a Nova role and the magnetic buttons, checked by script;
- text contrast over the city and the Core, measured from screenshots at 8 scroll positions on desktop
  and 11 on the phone, in both themes: no text fell below WCAG AA;
- the console showed only the stubbed 503 errors and Motion's development notice about reduced motion,
  with no page errors.

Bundle sizes from the production build:

| Chunk | Size | Gzip | Loads |
|---|---|---|---|
| `three` (three.js, React Three Fiber) | 872.8 kB | 235.3 kB | On the landing page, after the text |
| `red-city.glb` (the city model) | 364.0 kB | Already compressed | With `three` |
| `index` (the app) | 231.6 kB | 77.4 kB | At start |
| `motion` | 165.5 kB | 57.9 kB | At start |
| `scroll` (GSAP, Lenis) | 146.8 kB | 55.3 kB | At start, because the landing is the entry page |
| anime.js (`animation` and `svg`) | 32.5 kB | 12.8 kB | On the landing page, for the logo |
| `LandingScene` (camera, city and Core) | 8.1 kB | 3.9 kB | With `three` |

`chunkSizeWarningLimit` in `vite.config.ts` is 900 kB so that the lazy `three` chunk does not warn.

## 10. Where the build departs from the brief

The briefs were guides. Where they and the project disagreed, the project's real content won.

### The first brief

- Buttons use sentence case ("Build your venture") to match the rest of the app.
- Nova's team shows only roles Genesis has, and each names the page where it works.
- The command-center preview uses the sample venture the app ships with, labelled as a sample, rather
  than invented figures.
- The workspace pages were re-themed through the tokens, not re-laid-out.
- The first build's five scroll-driven scenes were replaced by the city, at the owner's request, and then
  joined by the Genesis Core.

### The city

The landing page is staged after Poimandres's "Lullaby City" example (MIT), with its model, "Red City" by
jemepousse (CC BY 4.0). The licence requires the credit the page shows in its last section: keep it
while the model stays.

### "Where ideas take form": the Genesis Core

The idea was one persistent 3D object, the Genesis Core, transforming across the page with GSAP in
control: an arrival, a journey from spark to launch, an AI ecosystem orbiting the Core, the workspace
shown as real interface, and an invitation where the Core blooms into a geometric flower.

- The Core is the logo made 3D, so the mark and the scene are one identity.
- The journey runs through the page's existing sections and copy rather than new ones: the plan's six
  parts are the orbits, Nova's roles are the ecosystem, and the workspace section is the real interface.
- The flower is drawn in rings rather than glass petals. Glass petals rendered as muddy brown shapes
  against the night sky, and rings repeat the mark.
- Each library has one job, as the idea proposed: three.js and React Three Fiber for the scene, GSAP for
  scroll, Motion for the interface, Lenis for smooth scrolling and anime.js for the logo's SVG.
- Not used: drei and postprocessing (plain three.js covered the Core, and a bloom pass would cost every
  frame on phones), and React Bits as a package (its one effect used here, Magnet, is 36 lines on
  Motion). Left for later: the bee and the audio.
- anime.js is 4.5 rather than 5.0, which was released on 1 December 2026, days before this build.

## 11. Known limitations

- `public/og-image.png` and `public/apple-touch-icon.png` still show the old brand.
- The emails the server sends (`server/genesisApi.ts`) still use an older purple scheme. The backend was
  out of scope.
- The `three` chunk is large, and the city model adds 364 kB. Both load only on the landing page, after
  the text, but on a slow connection the scene arrives late.
- The glass draws the city twice a frame. The frame rate was not measured on real phones or GPUs: the
  browser checks ran on Chromium's software renderer.
- WebGL draws lines one device pixel wide, so the orbits look finer on high-density screens.
- Motion could load through `LazyMotion` with `m` components to shrink its chunk.
- The 3D has no automated tests beyond `ringsFor`: jsdom has no WebGL, so the landing test runs the
  reduced-motion page. The scene was checked by eye at the sizes above.

## 12. Files

New:

- `src/design-system/tokens.ts`
- `src/components/three/story.ts`, `LullabyCity.tsx`, `red-city.glb` and `GenesisCore.tsx`, and
  `public/draco/`
- `src/components/opening/CommandCenterPreview.tsx`, `landingContent.ts` and `smoothScroll.ts`
- `src/components/common/GenesisMark.tsx`
- `src/hooks/useMagnet.ts`
- `tests/ui/landing.test.tsx`

Rewritten: `src/components/opening/FocusedOpeningScreen.tsx` and `LandingScene.tsx`.

Re-themed, made glass or given Motion: `src/App.tsx`, `index.html`, `src/index.css`,
`tailwind.config.js`, `public/favicon.svg`, and these components: `FloatingNavBar`, `VentureModuleNav`,
`HeaderActions`, `NotificationsPopover`, `Toaster`, `TransitionScreen`, `WorkspaceTopBar`,
`ErrorBoundary` (an optional `fallback`), `AuthModal`, `AccountSettingsModal`, `ExpertBookingDialog`,
`ExpertsPanel`, `PlanCheckoutDialog`, `PlansPanel`, `ShareVentureDialog`, `GlassPanel`, `PrimaryButton`,
`ConversationalIntake`, the workspace pages (whose own backgrounds gave way to the glass, with contrast
fixes in `BusinessModelView`, `FinancialScenariosView`, `MarketAnalysisView`, `RiskOpportunityRadar` and
`ResourcesAndLaunchKitView`), and the page title in `src/hooks/useStageRouting.ts`.

Build and tests: `vite.config.ts` (vendor chunks), `package.json`, `tests/ui/setup.ts` (`matchMedia` and
canvas stand-ins for jsdom) and `tests/ui/units.test.ts`.

Deleted: `src/components/common/EternaCloudVisuals.tsx` and `src/components/common/Reveal.tsx`, which
nothing imported any more, with their float animations in `src/index.css`; and
`src/components/opening/HeroBackdrop.tsx`, whose still picture the still city and Core replace.

New dependencies: `three` 0.173, `@react-three/fiber` 8.18, `gsap` 3.15, `lenis` 1.3, `motion` 15,
`animejs` 4.5, and `@types/three`.
