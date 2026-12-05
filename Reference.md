# Genesis frontend reference

How the Genesis frontend looks, moves and speaks, and the idea behind it. This file covers the concept,
the tokens and materials, the recurring components, the landing page's story and the rules that keep it
all consistent. It describes the code as of December 2026. Where this file and the code disagree, the
code wins: the values live in `src/design-system/tokens.ts`, `tailwind.config.js` and `src/index.css`.

How the design got here is in [docs/GENESIS_FRONTEND_REDESIGN.md](docs/GENESIS_FRONTEND_REDESIGN.md):
the audit of the old frontend, the decisions, the verification and the bundle sizes.

## 1. Concept

Genesis turns a founder's idea into a running venture. The founder describes the idea in plain words.
Genesis searches the live web and builds six connected parts of a plan: market, competition, business
model, cash forecast, risk survey and a 90-day brief. Then it stays as the place where the business is
run: money, documents, live alerts, goals, experts and an activity log. Nova, the AI co-founder, works
across all of it by text or voice, and changes nothing until the founder says yes.

The frontend carries that in four ideas.

1. **Where ideas become enterprises.** This is the brand line and the page title. On the landing page the
   idea is a sprout putting out its first leaves, printed live in two inks (section 9).
2. **Printed in two inks.** Genesis looks like a risograph print: riso blue and riso orange, with a lime
   highlighter, on cream paper. Surfaces are flat stock with a fine paper grain over the whole window;
   type is a heavy grotesque with the odd word in a serif italic; shadows are hard print offsets, never
   blurs. The look comes from the Presswork reference (`presswork-—-risograph-studio-&-shop/`).
3. **An editorial workspace.** Inside the workspace, pages read like an investor memo: a bold title, a
   verdict, a few large figures, hairline rules and a clear next step. The workspace opens on a library
   of books bound in the four inks.
4. **Honest, and open to everyone.** Every claim on the landing page describes something the app does
   today; it shows no counters or invented figures. Text meets WCAG AA in both themes, every animation
   has a still state, and the landing page works without WebGL.

Two registers share one set of tokens:

| | Landing page (`/`) | Workspace (`/venture/<page>`) |
|---|---|---|
| Mood | A print shop's proof sheet: crop marks, registration marks, a colour slug, misregistered type | Calm and editorial: an investor memo on cream paper |
| Type | Huge Bricolage Grotesque (800) with Fraunces italic accents; Space Mono labels in capitals | Bricolage throughout; display weight for titles |
| Surfaces | Paper cards with 2 px ink rules and coloured print offsets; a blue runway section, a lime closing band, an ink footer | Paper cards with hairline rules; the library's cloth-bound books |
| Motion | The live riso print (loupe, print pass, ink drift), a marquee, scroll reveals, layers that drift apart on hover | Short and functional: popovers, dialogs, toasts; one set piece, the library shelf and its opening book |

## 2. Colour

### Palette

The riso palette, the same in both themes (`palette` in `tokens.ts`):

| Name | Hex | In the brand |
|---|---|---|
| Cream | `#EFE6D6` | The paper: the light canvas, the hero's stock |
| Paper | `#F7F1E6` | Lighter stock: cards and surfaces in the light theme; text on ink |
| Coal | `#1A1A22` | Ink: text in the light theme, dialog overlays, the footer |
| Blue | `#2B2F8F` | Ink A: primary actions and links in the light theme, the first print pass |
| Orange | `#FF5A36` | Ink B: the second pass, print offsets, misregistration. A fill only: ink text on it, never orange text |
| Lime | `#B6FF2E` | Highlighter: text selection, hovers, stickers, the accent in the dark theme |

The pre-riso keys (porcelain, sandstone, amber, forest, charcoal, apricot, white) stay in `palette` only
for the old landing files in `src/components/opening` and `src/components/three`, which nothing renders.

Components use the palette by name (`bg-coal/50`, `palette.blue`) only for art-directed surfaces: the
library's books, the landing page and dialog overlays. Everything else uses roles.

### Roles

A role names the job a colour does. The class stays the same and the colour changes with the theme.

| Role (class) | Light | Dark | Use |
|---|---|---|---|
| `canvas` | `#EFE6D6` | `#15151B` | Page background, inputs, full-screen layers |
| `surface` | `#F7F1E6` | `#1E1E27` | Cards, panels, menus, dialogs |
| `sand` | `#E3D8C4` | `#33333F` | Loading skeletons |
| `ink` | `#1A1A22` | `#F7F1E6` | Headings and primary text; hairlines at low opacity |
| `body` | `#33333D` | `#E3DBCC` | Paragraphs |
| `muted` | `#4F4E58` | `#B9B2A5` | Labels and secondary text |
| `faint` | `#615F69` | `#A39D91` | Tertiary text, idle icons, placeholders |
| `brand` | `#2B2F8F` (blue) | `#FF6A47` (orange) | Primary actions, links, the focus ring, selected states |
| `brand-hover` | `#21246F` | `#FF8466` | Hover on brand fills |
| `on-brand` | `#F7F1E6` | `#15151B` | Text and icons on brand fills |
| `accent` | `#D63C17` | `#B6FF2E` | Large type, icons, rules, the current item's marker |
| `mark` | `#B6FF2E` | `#3B3F9F` | Text selection |
| `positive` | `#1F6B3A` | `#7CCB93` | Good outcomes: "Promising", saved, finished steps |
| `negative` | `#B42318` | `#FF8A80` | Errors, destructive actions, unread counts |
| `caution` | `#8A5A00` | `#E8B54A` | Warnings: "Requires refinement", not saved |
| `severity-medium` | `#E8897A` | `#9A3A2F` | Medium risk |
| `severity-high` | `#C9402F` | `#D4584C` | High risk |
| `severity-critical` | `#951C15` | `#FB958C` | Critical risk |

The three severities are one red, stepped from light to dark: an ordinal ramp, checked for contrast.

Rules:

- `ink`, `body`, `muted`, `faint`, `brand` and the three status colours reach 4.5:1 (WCAG AA) on canvas and
  on surface, in both themes.
- `accent` in the light theme reaches 3.7:1. Use it for large type, icons, rules and markers, never for
  small text.
- Pure orange (`#FF5A36`) is 2.5:1 on cream: fills and print offsets only, with ink on top (5.6:1).
- Opacity modifiers work on every role: `bg-brand/10`, `border-ink/15`. A status colour over its own `/10`
  tint makes a badge or an alert (`bg-caution/10 text-caution`).
- Hairlines are ink at low opacity: `border-ink/10` around cards, bars and menus; `border-ink/35` on
  inputs.
- Theme with roles rather than variants. The `light:` variant in `tailwind.config.js` is unused.

## 3. Typography

| Face | Class | Role | Loaded |
|---|---|---|---|
| Bricolage Grotesque | `font-display` | Titles, venture names, section titles, verdicts, figures, the wordmark | 400–800, optical sizes 12–96 |
| Bricolage Grotesque | `font-sans` (the default) | Everything read or pressed: body, labels, buttons | The same file |
| Fraunces | `font-serif` | An accented word in a headline: any `<em>` inside `h1`–`h3` or `.font-display` | Italic 400–700 |
| Space Mono | `font-mono` | Labels in capitals (`.riso-label`), figures in tables, step numbers, the build timer | 400, 700 |

The faces load from Google Fonts in `index.html` with `display=swap`. The fallbacks are the system UI
font, Georgia and the system monospace.

- `.font-display` sets weight 750 and tracking −0.025em, after the utilities, so a weight class does not
  thin a title. A `p.font-display` (a standfirst or lede) is set at 500.
- `.mis` gives display type a 2 px orange misregistration (blue in the dark theme).
- `.riso-label` sets Space Mono at 0.68 rem, in capitals, tracked 0.1em: form labels and small eyebrows.
- `.font-mono` uses tabular figures, so numbers line up in columns.
- Headings default to weight 600. Sentence case everywhere except `.riso-label` and the landing page's
  chips.

### Scale

| Use | Classes |
|---|---|
| Overview and 90-day brief title | `font-display text-4xl sm:text-5xl tracking-tight leading-[1.1]` |
| Workspace page title | `font-display text-3xl sm:text-4xl tracking-tight text-ink` |
| Section title in a card | `font-display text-xl text-ink`; `text-2xl` for "Next step" |
| Standfirst | `p.font-display text-lg sm:text-xl text-body leading-relaxed` |
| Pull quote | `font-display text-xl sm:text-2xl text-ink`, on a `border-l-2 border-brand pl-5` rule |
| Body | `text-base leading-relaxed text-body`, at most 58–68 characters a line |
| Figure | `text-2xl` or `text-3xl`, `font-semibold tracking-tight text-ink` |
| Label | `text-sm text-muted`; form labels `riso-label text-muted` |
| Meta and fine print | `text-xs text-muted` or `text-faint` |

The landing page sets its own scale in `presswork.css` (section 9).

The read-only shared brief (`.venture-brief` in `index.css`) is set as an investor memo: display headings
(2.75 rem, and 1.75 rem under a hairline), 16 px body at 1.7 line height, a 68-character measure and
tabular figures in tables.

## 4. Shape, paper and depth

### Corners

`tailwind.config.js` rounds Tailwind's corners to the riso cards' 12, 20 and 24 px.

| Class | Radius | Used for |
|---|---|---|
| `rounded-md` | 6 px | Badges |
| `rounded-lg` | 10 px | Workspace buttons, icon buttons, navigation items, menu rows |
| `rounded-xl` | 12 px | Cards, popovers, inputs, toasts |
| `rounded-2xl` | 20 px | `GlassPanel`, Nova's panel and its chat bubbles, smaller dialogs |
| `rounded-3xl` | 24 px | Dialogs from `sm` up; the top corners of bottom sheets on phones (`rounded-t-3xl`) |
| `rounded-full` | Pill | Main calls to action, chips, avatars, counts |

### Paper

Every surface is flat, opaque stock: no transparency and no blur.

- `body::after` lays a fine paper grain (an SVG noise tile at 28 % opacity, 10 % and screened in the dark
  theme) over the whole window, above everything and blind to the pointer. Print hides it.
- Top bars use `.glass-bar` (the name stayed): a solid strip of `canvas` under a hairline.
- `GlassPanel` (the name stayed) is a printed card: `bg-surface`, 20 px corners and a 1.5 px ink rule
  (`border-ink/80`). A clickable one lifts on a hard 4 px ink offset.
- `PrimaryButton` is a blue pill with a 2 px ink rule on an orange offset (`.riso-press`): the offset
  closes up on hover and disappears when pressed, like a plate hitting paper. In the dark theme it is an
  orange pill on a blue offset.

### Depth

Shadows are hard print offsets, not blurs. `tailwind.config.js` redefines the shadow scale, so every
existing `shadow-*` class became an offset:

| Class | Offset | Used for |
|---|---|---|
| `shadow-sm`, `shadow` | 2–3 px | Resting cards, the current navigation item |
| `shadow-md`, `shadow-lg` | 4–6 px | Nova's launcher and panel; menus, popovers, toasts |
| `shadow-xl`, `shadow-2xl` | 8–12 px | Dialogs |

All are coal at 14–18 %. A colour modifier (`shadow-ink/10`, `shadow-brand/30`) recolours the offset.
`.riso-press` uses its own coloured offset.

### Layers

| Layer | z-index |
|---|---|
| Page content (`main`) | 10 |
| Workspace top bar | 30 |
| Nova's launcher | 40 |
| Public top bar, dialogs, sheets, Nova's panel, the build screen | 50 |
| Toasts | 70 |
| The landing page's nav | 100 (inside `main`) |
| Skip link | 100 |
| Paper grain | 250 |

## 5. Icons and marks

- Icons are lucide-react line icons: 14 px in badges, 16 px in buttons and lists, 18 px in the top bars
  and on the landing page, 20 px on menu buttons.
- Icons are decorative (`aria-hidden="true"`). An icon-only button carries an `aria-label`, and on touch
  screens it grows to 44 × 44 px.
- The current item's icon is `text-accent`; idle icons are `text-faint`.
- Each workspace page has one icon (`ICONS` in `src/components/common/VentureModuleNav.tsx`), used in the
  library's book covers, on the landing page and in the workspace preview:

| Group | Pages and icons |
|---|---|
| (none) | Overview `LayoutDashboard` |
| Understand | Blueprint & validation `Compass`, Market & locations `TrendingUp`, Peers & competition `Network` |
| Plan | Model & marketing `Layers`, Cash forecast & loans `Wallet`, Risk survey `ShieldAlert` |
| Launch | Resources & launch kit `FolderCheck`, 90-day brief `FileText` |
| Run | Operating OS & experts `Gauge`, Money desk `IndianRupee`, Documents `FolderLock`, Live alerts `Activity`, Activity log `ScrollText` |

The marks:

- **The Genesis mark** (`GenesisMark` in `src/components/common/GenesisMark.tsx`): a 32-unit SVG drawn in
  `currentColor`, normally `text-accent`. An outer ring (radius 14.75, 30 % opacity), an inner ring
  (radius 9.75, 60 % opacity) and a solid core (radius 5.25).
- **The logo** (`GenesisLogo`): the mark beside the word "Genesis" in display type. It is the home
  button; on hover the mark turns 90°.
- **The favicon**: the core and the inner ring in riso orange on a riso blue square with rounded corners.
- **Nova's mark**: an "N" in display type on a `brand` circle.
- **The build screen** draws the core warming up: an accent dot pulsing inside two rings that turn in
  opposite directions, over a blurred glow.
- **The sprout** is the landing page's picture, printed live in two inks (section 9).

## 6. Motion

Each library has one job.

| Library | Job |
|---|---|
| Motion (`motion/react`) | The interface: screen changes, dialogs, menus, popovers, toasts, the navigation marker |
| WebGL2, hand-written (`landing/risoShader.ts`) | The landing page's live riso print |
| anime.js (its `animation` and `svg` modules, loaded on demand) | The logo drawing itself in, where `drawIn` is set |

GSAP, Lenis and three.js are still installed for the pre-riso landing files in `src/components/opening` and
`src/components/three`, which nothing renders; nothing the app shows loads them.
| CSS | Colour changes on hover, skeleton pulses, spinners |

### Timing

| Token (`motion` in `tokens.ts`) | Value | For |
|---|---|---|
| `duration.fast` | 150 ms | Menus and popovers |
| `duration.base` | 240 ms | Overlays, swapped content, the public top bar's menu |
| `duration.slow` | 480 ms | Dialogs, screen changes, the library's shelf tab marker |
| `duration.scene` | 1.1 s | Long set pieces (the pre-riso landing headline) |
| `ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | Everything: a quick start and a long settle. Tailwind's `ease-out` class uses it |
| `gsapEase` | `power3.out` | GSAP tweens |

Ready-made Motion props (`transitions` in `tokens.ts`):

- `popover`: menus and popovers drop 6 px from their button, scaling up from 0.98.
- `overlay`: the dimmed page behind a dialog fades in.
- `rise`: dialog panels and new content rise 14 px into place.

### In the interface

- A new screen fades in over 480 ms. Only its opacity animates: a transform on that wrapper would trap the
  landing page's fixed nav.
- **The library shelf** (`src/components/library/VentureLibrary.tsx`, styles `.library-*` in `index.css`).
  One requestAnimationFrame loop springs the shelf toward its target book (stiffness 5.2, 18 while dragged)
  and writes transforms straight to the DOM. The front book turns 90° to show its cover, lifts and leans
  up to 9° toward the pointer; neighbours part around it; hovered spines lift. Caption lines slide out of a
  mask in the direction of travel (650 ms). Opening a book grows its cover to the full screen (clip-path
  and a 4.5° turn, 900 ms), shows the chapter, then fades to the canvas before the page fades in.
- Toasts enter like popovers and leave at once, so focus never rests on a button that is disappearing.
- The landing page's nav links take a lime fill on hover, and their words print-hit (a quick misregistration).
- `.rise-in` in `index.css` (an 8 px rise over 480 ms) serves simple elements without Motion.

### On the landing page

- **The live print.** The hero's riso stage runs one `requestAnimationFrame` loop (section 9): the
  sprout sways, the loupe wanders over it or follows the pointer, and every 6–8 s a roller sweeps across
  and re-inks the sheet. It pauses when the hero is off screen or the tab is hidden.
- **The headline's words** rise from behind a mask, and bleed ink (an SVG turbulence filter) on hover.
- **Reveals.** Section heads and cards fade up 24 px the first time they cross into view
  (`useReveal`, IntersectionObserver); the Nova figures count up once.
- **Layers drift.** On hover, a card's second ink (`.lb`) slides a few pixels off register.
- **The marquee** scrolls its line of facts continuously.

### Reduced motion

`<MotionConfig reducedMotion="user">` wraps the app, and `index.css` cuts every CSS animation and
transition to nothing for visitors who prefer reduced motion. On the landing page the print is drawn
still (no sway, no roller, no wandering loupe), nothing waits to be revealed and figures show their
final value.

## 7. Layout

### Screens and shells

| Address | Screen | Shell |
|---|---|---|
| `/` | The landing page | Public top bar |
| `/start` | The intake: describe your idea | Public top bar |
| (none) | The build screen, while the plan is written | Full screen |
| `/venture/library?v=<id>` | The library: the venture's pages as books on a shelf | Its own: logo, venture switcher, shelf tabs |
| `/venture/<page>?v=<id>` | A workspace page | Workspace top bar |
| `/share/<token>` | A read-only shared brief | None |

- **Public top bar** (`FloatingNavBar`): fixed, 64 px tall, `.glass-bar`, its content up to
  `max-w-[88rem]`. It holds the logo and, on the right, the theme, notifications and account controls
  (`HeaderActions`), the stage's name and a home button. It shows on the intake and the build screen; the
  landing page has its own nav (section 9).
- **Library** (`VentureLibrary`): the workspace's home, where a finished build, "Continue with…" and a
  venture switch all land. Full screen, no scrolling: the logo and account controls, the venture switcher
  (the venture's name in display type, with "New venture"), the shelf tabs (All, Understand, Plan,
  Launch, Run), the 3D shelf of 14 books, a caption and the save status. Each group is bound in one
  riso colour: front matter Paper with blue ink, Understand Blue, Plan Orange, Launch Lime, Run Coal.
  A cover carries the page's number, group, name, icon, one figure from the founder's own venture (verdict,
  market size, peers, revenue streams, capital, risks, unread alerts) and the venture's name. Documents
  and Activity log say "Sign in to read" to signed-out visitors. Drag, scroll, arrow keys, the shelf tabs or
  the side arrows browse; a click on the cover, the round open button or Enter opens it. Screen readers get
  a plain list of the 14 books.
- **Workspace page** (`WorkspaceTopBar`): full width, no sidebar. The sticky top bar shows
  `Library / Venture / Page` (the Library button goes back to the shelf), the save status, version
  history and the account controls.
- **Nova**: its launcher sits at the bottom right of every workspace page.

### A workspace page

Most pages follow one template:

```tsx
<div className="w-full pt-8 pb-16 px-4 sm:px-6">
  <div className="max-w-6xl mx-auto space-y-8">
    <header className="space-y-2 max-w-2xl">
      <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">Money desk</h1>
      <p className="text-body leading-relaxed">What the page does for the founder, in a sentence or two.</p>
    </header>
    {/* Figures: grid grid-cols-2 lg:grid-cols-4 gap-4 */}
    {/* The work and a side column: grid lg:grid-cols-[minmax(0,1fr)_360px] gap-6 */}
  </div>
</div>
```

The overview is the model for editorial pages (`max-w-5xl`, `space-y-12`). From the top:

1. A masthead: the venture's name, a serif standfirst, and a column of facts (stage, sector, location,
   horizon, last updated).
2. The bottom line between two rules: the verdict, the key strength and the key constraint, divided by
   hairlines.
3. One card of four key figures, divided by hairlines.
4. The next step as a pull quote on a brand rule, the actions after it as a numbered list, and two
   buttons.
5. The evidence: simple charts in cards, and the risk survey as one stacked bar.

### The landing page

The landing page is its own shell: a floating pill nav, then full-width sections in a 1200 px container
(`.pw-container`). The hero fills the window (`100dvh`). Below 860 px the nav's links fold into a menu;
below 700 px the hero's card fills the width and the print moves beneath it.

### Responsive behaviour

Tailwind's default breakpoints. What changes:

| Width | Change |
|---|---|
| Under 640 px | Inputs are 16 px, so iOS does not zoom. Task dialogs become bottom sheets, and account dialogs fill the screen |
| From 640 px (`sm`) | The library's side arrows appear (phones swipe) |
| From 861 px | The landing page's section links appear in its nav (below, in its menu) |

On touch screens (`pointer: coarse`), icon-only buttons get a 44 px target, and a tap puts down the landing page's loupe.

### Spacing

Tailwind's 4 px scale. Recurring values:

- card padding `p-6 sm:p-7`;
- `GlassPanel` padding `p-4`, `p-6` or `p-8 lg:p-10`;
- page sections `space-y-8`, or `space-y-12` on the overview;
- grid gaps from `gap-4` to `gap-6`.

Structure inside a card comes from hairlines (`border-t border-ink/15 pt-4`, `divide-x divide-ink/10`)
and labels, not from boxes inside boxes.

## 8. Components

### Buttons

| Variant | Look | Used for |
|---|---|---|
| Primary | `bg-brand text-on-brand hover:bg-brand-hover`. A pill on the public pages and in dialogs; `rounded-lg` or `rounded-xl` with `text-sm font-semibold` on workspace pages | The main action |
| `PrimaryButton` | A full-width primary pill at least 44 px tall, with a 2 px ink rule on a coloured offset (`.riso-press`) and a trailing arrow. While loading: a spinner, "Working…" for screen readers, and `aria-busy` | Submitting dialogs and forms |
| Secondary | `text-ink border border-ink/15 hover:bg-ink/5` | The alternative beside a primary |
| Quiet | `text-muted hover:text-ink hover:bg-ink/5`; icon-only as `p-2 rounded-lg` | Toolbars, close buttons, menu rows |
| Text | `text-sm font-semibold text-brand hover:underline underline-offset-4` | Links to another page ("Open the risk survey") |
| Destructive | `text-negative bg-negative/10 hover:bg-negative/15` | Signing out, deleting |
| Landing | `.btn` in `presswork.css`: a pill with a 2 px ink rule on a hard offset. `.solid` is blue on an orange offset, `.ghost` is bare until hovered, `.small` for the nav | The landing page |
| Toggle chip | `.chip.role` with `aria-pressed`. Chosen: ink with lime text | Nova's roles on the landing page |

States: hover darkens or tints the fill, keyboard focus shows the ring, and disabled buttons are
`opacity-50`.

### Text fields

`TextField` (`src/components/ui/TextField.tsx`):

- A label above, `riso-label text-muted` (Space Mono capitals), always linked to its input.
- The input: `bg-canvas border-[1.5px] border-ink/35 rounded-xl px-4 py-2.5 text-base sm:text-sm`, with an optional
  16 px icon on the left in `text-faint`.
- Focus turns the border `brand`.
- Invalid: a `border-negative/60` border, `aria-invalid`, and the error below in `text-xs text-negative`,
  linked with `aria-describedby`. Hints sit below in `text-xs text-muted`.
- The `code` variant, for one-time codes: large centred digits spaced `0.4em` apart, and a `brand` border.

The Money desk uses the same look as plain classes (`inputClass` and `labelClass` in
`src/components/money/shared.ts`).

### Cards and panels

| Pattern | Look | Used for |
|---|---|---|
| `GlassPanel` (`src/components/ui/GlassPanel.tsx`) | `rounded-2xl bg-surface border-[1.5px] border-ink/80`. Padding `none`, `small`, `medium` (the default) or `large`. `hoverEffect` lifts it on a 4 px ink offset, with a pointer | Any container |
| Workspace card | `rounded-xl bg-surface border border-ink/10 p-6 sm:p-7` | Sections and charts on the overview |
| Landing card | `.card`, `.p-card` in `presswork.css`: paper, 2 px ink rule, 20–24 px corners, a coloured offset that grows on hover | The landing page's steps and plan |

### Menus and popovers

- They look like `rounded-xl bg-surface border border-ink/10 shadow-xl shadow-ink/10 p-1.5`. Rows are
  `px-2.5 py-2 rounded-lg hover:bg-ink/5`; the current row is `bg-brand/10` with a check.
- They enter with the `popover` preset.
- `useDialog` (`src/hooks/useDialog.ts`) moves focus in, closes them on Escape and returns focus. Menus do
  not trap Tab, and a click outside closes them.
- Examples: the account menu, notifications, the venture switcher, version history.

### Dialogs

- **Account dialogs** (sign in, account settings): the page dims to `bg-canvas/85 backdrop-blur-md`. On
  phones the dialog fills the screen; from `sm` it is a centred card with `sm:rounded-3xl`.
- **Task dialogs** (booking an expert, checkout, sharing): the page dims to
  `bg-coal/50 backdrop-blur-sm`. On phones the dialog is a bottom sheet (`rounded-t-3xl`, padded for
  the safe area); from `sm` it is a centred card, `sm:max-w-md`.
- Every dialog has `role="dialog"`, `aria-modal="true"` and a label from its title, and traps focus with
  `useDialog`. The account and task dialogs rise (`rise`) over a fading overlay (`overlay`).

### Toasts

- Top centre, up to 420 px wide, above everything else.
- A paper card with a 2 px coloured left edge and an icon: errors in `negative` (`AlertCircle`), success
  in `positive` (`CheckCircle2`), information in `brand` (`Info`). An optional action pill and a close
  button.
- They are read out through two live regions: polite for success and information, assertive for errors.
- Raise them through `src/services/toast.ts`, for example `toast.success('Sale of ₹500 logged.')`.

### Badges and counts

- A badge: `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium`, in a status
  colour over its `/10` tint, with a 14 px icon.
- The save status says where the venture is stored right now: "Saving…", "Saved", "Saved on this device
  only", "Last save failed · will retry on your next change", or "Not saved · Sign in to keep it" (a
  button that opens sign-in).
- Counts are pills, `rounded-full bg-negative text-on-brand text-xs`, capped at "9+".

### Navigation items

The library's shelf tabs are a `rounded-full` paper strip (`bg-surface`, hairline) of
`rounded-full px-3.5 py-1.5 text-sm font-medium` buttons. The current shelf takes a `bg-brand` pill
that slides between tabs (`layoutId`, 480 ms) and `aria-pressed`.

### Figures and charts

There is no chart library. Charts are plain HTML, sized in code.

- A figure: the label in `text-sm text-muted`, the value in `text-3xl font-semibold tracking-tight
  text-ink`, a note in `text-sm text-muted`.
- `barLengths` (`src/services/amount.ts`) sizes the bars. Revenue is `bg-brand` on a `bg-brand/10` track,
  and cost is `bg-ink/40` on `bg-ink/5`. Columns are `w-6 rounded-t bg-brand`, with their value above.
- The risk mix is one 8 px bar in the severity colours, with `role="img"` and the counts as its label.
- Every chart's drawing is `aria-hidden`, and its numbers are also in a screen-reader table or label.

### Loading, empty and error states

- **Loading a page:** skeleton blocks in `bg-sand/30` to `bg-sand/40` with `animate-pulse`, in the shape of
  the page, announced as "Loading…".
- **Building a venture:** the full-screen build screen shows the warming core and a serif title. Below
  them are the steps in order: done in `positive` with a check, the current one with a spinner, the next
  in `faint`. A mono timer adds "usually 30 seconds to 2 minutes", and Cancel sits beneath it.
- **Working in a button:** a spinner replaces the label.
- **Empty:** one plain sentence that names the next step: "Nothing logged yet. Log your first sale above,
  or tell Nova."
- **Errors:** under the field for bad input, and a toast for a failed action. An `ErrorBoundary` keeps a
  failed part from taking the page with it.

### Nova

- **Launcher:** a pill at the bottom right, `bg-surface border border-ink/15 shadow-lg`, with Nova's mark.
- **Panel:** 440 × 600 px above the launcher from `sm` up, full screen on phones;
  `rounded-2xl bg-surface border border-ink/10`.
- **Messages:** the founder's in `bg-brand text-on-brand` bubbles (`rounded-2xl rounded-br-md`, at most 85 %
  wide). Nova's replies render Markdown (`ChatMessageRenderer`, styled by `.chat-markdown-content`).
- **Input:** "Ask Nova, or say where to go", typed or spoken.
- Nova proposes changes and makes them only after the founder confirms.

### The intake

`/start` (`ConversationalIntake`) asks for the idea as a conversation, under a serif title, with no
checkboxes or forms.

## 9. The landing page

`src/components/landing/`, after the Presswork reference: a risograph print shop's page, filled with
Genesis. It is always printed on cream paper, whatever the app's theme. Its styles are scoped under `.pw`
in `presswork.css` (generated from the reference by prefixing every selector), so nothing leaks into the
app. The words are in `content.ts`, and the product lines come from `opening/landingContent.ts`.

### The sections

| # | Section | Headline | Content |
|---|---|---|---|
| — | Nav | Genesis (misregistered) | How it works, The plan, Nova, FAQ; "Sign in" or "Your ventures"; "Build your venture" |
| 1 | `#top` | Every great company starts somewhere. *Start yours here.* | The live print; "Build your venture" (sign-up first for new visitors, then the intake); "See how it works", or "Continue with {venture}" for returning founders; a bar with "14 pages in every workspace" and the ink-drift slider; the "Built from one conversation" sticker |
| — | Marquee | — | Live web research, the 12–24 month forecast, eleven risk areas, 90 days, Nova's languages, Startup India and DPIIT, one conversation |
| 2 | `#how` | Three steps, *one conversation,* a real venture. | Describe your idea, Genesis builds the plan, Run it with Nova: three cards with two-ink drawings |
| 3 | `#plan` | Six parts, *one* connected plan. | The six parts of the plan as sample pages, each with its own two-ink drawing and a 4× halftone loupe; an ink picker re-inks them all |
| 4 | `#runway` | How many *months* can you keep going? | A runway check on four numbers (bank, spend, revenue, growth), worked out month by month in the browser and never saved; "Build my full forecast" |
| 5 | `#nova` | You don’t have to *build alone.* | Nova, its seven roles as chips, the line for the chosen one; 14 / 11 / 90 / 24 counting up; a halftone sphere, a pull quote and taped house rules |
| 6 | `#faq` | Questions founders *ask first.* | Six answers, one open at a time (`<details name="faq">`) |
| 7 | `#start` | The world doesn’t need another idea. It needs *your execution.* | The last call to action on a lime band |
| — | Footer | GENESIS, huge | Links, "Build your venture", "Sign in" |

### The live print

`PressHero.tsx` and `risoShader.ts` (WebGL2, ported from the reference). The picture is a sprout drawn on
a 1280 × 720 canvas (`sprout.ts`): greyscale, dark ink on white, its stem leaving the bottom edge at
x = 0.69, where the shader carries it on down the page. Nothing is downloaded.

- The shader reads ink cover from the picture's red channel and prints it twice on procedural paper:
  blue as a halftone, orange as a 75° screen a hair off register. The inks multiply like translucent soy
  ink, with mottle and pinholes.
- A loupe follows the pointer (or wanders over the sprout) and cycles four screens: coarse dot, line
  screen, stochastic grain, off-register dots. Moving fast makes the print rougher.
- Every 6–8 s a diagonal roller sweeps across, re-inks the sheet and leaves a speckle of ink; the "Pass
  n · re-inked" tag counts the passes.
- Misregistration is a spring: drag the print, or set the "Ink drift" slider, to pull the orange pass
  away; let go and it settles back. Scrolling away turns the sheet slightly and splits the plates.
- The sprout sways gently and is redrawn at most 30 times a second. The pixel ratio is capped at 2 and
  steps down by 0.5 when frames run slow.
- Without WebGL2 the sprout is printed once, flat, on a 2D canvas, and the slider is disabled.
- The canvas is `aria-hidden`: everything it shows is also said in words.

## 10. Voice and copy

- **Plain and specific.** Say what happens, in the founder's words: "Describe your idea in plain words.
  Genesis searches the live web, builds your market, money and 90-day plan, then stays to help you run the
  business."
- **True.** Every line on the landing page describes something the app does today (`landingContent.ts`).
  When a feature changes, change its line.
- **One name for each thing.** Page names come from `MODULE_LABELS` in `src/data/ventureModules.ts`. They
  read the same on the library's books, on the landing page and in the tab title.
- **Sentence case** everywhere, buttons included.
- **Buttons say what happens:** "Build your venture", "Open the risk survey", "Read the 90-day brief",
  "Restore".
- **A status says what happened and what comes next:** "Last save failed · will retry on your next
  change".
- **Consent and privacy are stated, not implied:** "Your ventures stay private unless you share a link."
  Nova "changes nothing until you say yes".
- **Written for Indian founders:** rupees, Indian date formats, Startup India, DPIIT and Razorpay, and
  voice in English and ten Indian languages.
- **Typographic punctuation:** curly quotes and apostrophes (’), en dashes in ranges ("12–24 month"), a
  true ellipsis ("Saving…"), and a middle dot between a name and its context in titles and statuses.
- **Tab titles:** "Page · Venture · Genesis". On the landing page: "Genesis · Where ideas become
  enterprises".

## 11. Accessibility

- Text meets WCAG AA (4.5:1) on canvas and surface in both themes. The landing page's hero copy sits on a
  paper card over the print, never on the print itself.
- Keyboard focus shows a 2 px `brand` ring, 2 px out (a 3 px orange outline on the landing page). Mouse
  clicks do not show it.
- "Skip to content" is the first thing Tab reaches.
- Each screen has one `h1`. The landing page's sections are labelled by their headings. The plan is an
  ordered list of three steps; the ink picker is a radio group that arrow keys move through. Nova's roles
  are toggle buttons, and the chosen role's description is announced.
- Dialogs trap focus and give it back. Menus and dialogs close on Escape.
- Toasts and status changes are announced, errors assertively.
- Charts carry their numbers in text.
- Targets: icon-only buttons are 44 px on touch screens, and `PrimaryButton` is at least 44 px tall.
- Inputs are 16 px on phones, so iOS does not zoom.
- The app respects each visitor's settings: reduced motion and the chosen theme (the landing page is
  always printed light).

## 12. Themes and print

- Light is the default. The visitor's choice is saved as `genesis_theme` in `localStorage`. A script in
  `index.html` applies it before the first paint, so the page never flashes the wrong theme. The sun and
  moon button in the top bar switches it.
- `tailwind.config.js` writes each theme's roles as CSS variables on `:root, .light` and `.dark`, so the
  same classes serve both themes.
- When printed, pages come out on A4 portrait with 1.2 cm margins, in the light colours on white, with
  solid surfaces. Navigation, buttons and anything marked `print:hidden` or `data-print-hide="true"` are
  left out, and cards are kept whole across pages.

## 13. Rules of thumb

Do:

- Take colours, fonts and timings from `tokens.ts`, through role classes.
- Reach for `GlassPanel`, `TextField`, `PrimaryButton`, `useDialog` and the `transitions` presets before
  writing new versions.
- Put text over the landing page's print on a paper card.
- Give every icon-only button a label, every chart its numbers in text, and every animation a still state.
- Take page names from `MODULE_LABELS`.

Don't:

- Write hex values in components. The landing page and the library's books take theirs from `palette`.
- Use `accent`, or pure orange, for small text.
- Bring back glass or blur. Surfaces are paper; depth is a hard offset.
- Animate a transform on the screen wrapper.
- Put more than two inks and lime on one picture.
- Add decorative motion, counters, or claims the app cannot back. Capitals belong to Space Mono labels.

## 14. Where things live

| To change | Edit |
|---|---|
| A colour, font or timing | `src/design-system/tokens.ts` (Tailwind and the library follow) |
| Utility classes, corners, shadows, layers | `tailwind.config.js` |
| Paper grain, display type, `.riso-press`, focus, print, reduced motion, and the brief and chat typesetting | `src/index.css` |
| Fonts, the page title, the theme script | `index.html` |
| Shared components | `src/components/ui/` (`GlassPanel`, `PrimaryButton`, `TextField`) and `src/components/common/` |
| Page names and groups | `src/data/ventureModules.ts`; their icons in `ICONS` (`VentureModuleNav.tsx`) |
| Landing copy | `src/components/landing/content.ts`; product lines in `src/components/opening/landingContent.ts` |
| The landing page's look | `src/components/landing/presswork.css` |
| The hero's print and its picture | `src/components/landing/risoShader.ts`, `sprout.ts` |
| The landing page's drawings | `src/components/landing/risoArt.tsx` |
| The mark, the logo and its draw-in | `src/components/common/GenesisMark.tsx` |

## 15. Known gaps

- `public/og-image.png` and `public/apple-touch-icon.png` still show the old brand.
- The pre-riso landing (`src/components/opening/FocusedOpeningScreen.tsx`, `LandingScene.tsx`,
  `CommandCenterPreview.tsx`, `smoothScroll.ts`, `src/components/three/`) still compiles but nothing renders
  it; delete it, and GSAP, Lenis and three.js with it, once the riso landing is settled.
- The emails the server sends (`server/genesisApi.ts`) still use an older purple scheme.
