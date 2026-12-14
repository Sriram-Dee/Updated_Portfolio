# Specification 04: Descent Choreography, Developer Stack Layers & Character Poses

> Status: Draft (Phase 1 — Awaiting Human Approval)  
> Scope: `client/src/descent/` and character assets in `client/public/images/character/` (`descent-agent` ownership)

---

## 1. Design Note

V3 reimagines the portfolio scroll as a continuous descent through a **developer stack**: Sriram's likeness character starts seated at a swivel chair inside the Hero (`browser` layer), steps cleanly out of the chair (`chair-empty`), falls diagonally with wind-streak effects across `frontend`, `tooling & frameworks`, `API layer`, `database` (where the experience stops connect along a data path), and `cloud & deployment`, slams onto the large Footer `launchpad` (`landed.webp` superhero landing -> `idle.webp`), and leaps into the full-width `CharacterRunner` track on click.

All choreography is driven by **GSAP ScrollTrigger** inside `gsap.matchMedia()` and `gsap.context()`, animating **only `transform` and `opacity`** with **zero per-frame React state updates** (`useRef` + direct DOM / CSS variable writes). Full pinned scenes apply at tablet/desktop (`>= 768px`), mobile (`< 768px`) runs an unpinned lighter descent without horizontal overflow, and `prefers-reduced-motion: reduce` falls back to static poses with scroll animation disabled.

---

## 2. Numbered Requirements & Acceptance Criteria

### R1. Developer Stack Layers Mapped to Section IDs

Each section shell (`specs/03-app-shell.md`) hosts a corresponding architectural layer rendered **with CSS and inline SVG** (no raster background images) behind the character and foreground content (`aria-hidden="true"`, `pointer-events-none`), themed with active `themeV3` CSS variables (`--color-main`, `--color-secondary`, `--color-accent`, `--color-border`):

| Section ID | Stack Layer | CSS + SVG Visual Motif |
|---|---|---|
| `hero` | **Browser** | Browser window chrome frame, address bar indicator, subtle viewport grid behind the seated character |
| `about` | **Frontend** | Component DOM tree brackets, wireframe layout planes, UI state connectors |
| `skills` | **Tooling & Frameworks** | Modular package nodes, gear/pipeline SVG connectors, grid strata |
| `work` | **API Layer** | Request/response gateway arcs, route endpoint badges, JSON packet flow lines |
| `experience` | **Database** | Database cylinder/table strata; the experience timeline path renders as an SVG **data path** connecting enabled experience stops |
| `education`, `honors` | **Cloud & Deployment** | Atmospheric cloud layers, container/pod outlines, altitude deployment markers |
| `contact`, `footer` | **Launchpad** | Grounded landing pad geometry, gantry rails, rocket pad markings |

**Acceptance Criteria:**
- **AC-1.1:** WHEN inspecting the background layer markup for each section (`hero`, `about`, `skills`, `work`, `experience`, `education`, `honors`, `contact`/`footer`) THE SYSTEM SHALL render CSS and inline `<svg>` elements (`aria-hidden="true"`) with zero `<img>` raster background files.
- **AC-1.2:** WHEN switching between Light and Dark themes THE SYSTEM SHALL update layer strokes and fills dynamically via CSS variables without losing foreground text readability.

---

### R2. Character Pose Assets & Preloading Contract

1. Store transparent RGBA WebP assets in `client/public/images/character/`, with full-size descent/idle poses at **`1200x1600`** (`3:4` aspect ratio, plus `450x600` `seated-mobile.webp`) and 4 runner sprites (`runner-run-1.webp`, `runner-run-2.webp`, `runner-jump.webp`, `runner-duck.webp`):
   - `seated.webp` — Seated in chair; outstretched right fingertips sit at `CHARACTER_PHONE_ANCHOR` (`xPct: 10.5`, `yPct: 36.56`, pixel `(126, 585)` on `1200x1600`).
   - `chair-empty.webp` — Empty desk chair remaining in `#hero` once the character drops into the descent.
   - `fall-1.webp`..`fall-4.webp` — Descent frames cycled smoothly across section trajectories.
   - `landed.webp` — 3-point superhero landing pose on the large Footer launchpad.
   - `idle.webp` — Standing idle pose shown after superhero landing until launching `CharacterRunner`.
2. **Placeholder Art:** Until the human provides final illustrations, generate 7 clean transparent placeholder `1200x1600` WebP images matching the exact filenames, dimensions, and `seated.webp` right-hand anchor coordinates so all sizing, layout, and ScrollTrigger swaps can be built and tested.
3. **Image Attributes & Preloading:**
   - Preload **only** `seated.webp` in `client/index.html` (`<link rel="preload" as="image" type="image/webp" href="/images/character/seated.webp">`).
   - All character `<img>` tags specify explicit `width="1200" height="1600"`, `alt=""` (decorative; narrative content lives in section text), and `loading="lazy"` / `decoding="async"` for below-the-fold poses (`fall-1`..`fall-4`, `landed`).

**Acceptance Criteria:**
- **AC-2.1:** WHEN checking `client/public/images/character/` THE SYSTEM SHALL contain all 7 `.webp` files (`seated`, `chair-empty`, `fall-1`, `fall-2`, `fall-3`, `fall-4`, `landed`), each measuring `1200x1600` with explicit `width` and `height` attributes in DOM.
- **AC-2.2:** WHEN inspecting `<head>` in `client/index.html` THE SYSTEM SHALL contain a `<link rel="preload">` only for `/images/character/seated.webp` and NOT for the other 6 poses.

---

### R3. GSAP ScrollTrigger Choreography, Corner Dock & Responsive Rules

Create the descent controller in `client/src/descent/` (e.g., `DescentStage.jsx`, `StackLayer.jsx`, `useDescentChoreography.js`):
1. **Lifecycle & Zero React Re-renders:**
   - Register GSAP `ScrollTrigger` and `MotionPathPlugin` once.
   - Drive the descent path cleanly via GSAP `MotionPathPlugin` curved waypoints (`hero` chair exit spline + continuous curved body trajectory across active sections `#about` through `#contact` -> frame-synced `#footer` touchdown pad) inside `gsap.matchMedia()`, while maintaining per-section `ScrollTrigger` observers for pose crossfades (`fall-1..4`), chimes, `will-change` toggling, and `#experience` SVG data-path drawing, reverted via `mm.revert()` on unmount.
   - **Zero per-frame `setState`:** Pose switching (`seated` -> `fall-1`..`fall-4` -> `landed` -> `idle`), padded edge trajectories, SVG `strokeDashoffset` data-path drawing, and parallax offsets update via refs (`imgRef`, `stageRef`, `pathRef`) using only `transform` (`translate3d`, `scale`, `rotate`) and `opacity`.
   - Apply `will-change: transform, opacity` only while a scene is active (`onEnter` / `onEnterBack`) and clear it when idle (`onLeave` / `onLeaveBack`).
2. **Tablet & Desktop (`(min-width: 768px) and (prefers-reduced-motion: no-preference)`):**
   - Pinned `#hero` (`pinSpacing: false`) smoothly steps Sriram off the swivel chair onto a curved `MotionPath` spline leaving `chair-empty.webp` visible, then weaves along curved left/right viewport-edge waypoints (`safeEdgeX` with padded breathing room) across `#about`..`#contact`.
   - **Experience Data Path (`#experience`):** ScrollTrigger scrubs the SVG data-path stroke connecting enabled experience stops (`strokeDashoffset` + node reveal via `opacity`/`scale`).
   - **Launchpad Landing (`#contact` / `#footer`):** Character transitions to `[data-footer-landing-pad="true"]` for 3-point Superhero Landing (`landed.webp` + shockwave) -> `idle.webp`.
3. **Mobile (`(max-width: 767px) and (prefers-reduced-motion: no-preference)`):**
   - **No pinned sections** (`pin: false`) to preserve native touch scroll responsiveness.
   - Render a compact character (`w-28`) weaving smoothly along `MotionPath` waypoints to the padded outer screen edges (`safeEdgeX = vw / 2 - scaledHalfW - edgePadding`, keeping >= `14px` margin away from viewport edges) with simplified background layers and zero horizontal overflow (`360px` and `390px` viewports).
4. **Reduced Motion (`(prefers-reduced-motion: reduce)`):**
   - Skip all GSAP scroll animations, scrubbing, and pinning.
   - Render static poses (`seated.webp` in `#hero`, `landed.webp` in `#contact`/`#footer`) and full static SVG layers/data path with all content immediately readable.

**Acceptance Criteria:**
- **AC-3.1:** WHEN scrolling on desktop (`>= 768px`) with motion enabled THE SYSTEM SHALL execute one ScrollTrigger timeline per visible section using only `transform` and `opacity`, dock the character in the corner during `#skills`, `#work`, and `#honors`, scrub the `#experience` data path, and land at `#contact`/`#footer` with zero React state updates per scroll frame.
- **AC-3.2:** WHEN viewing on mobile (`360px` or `390px` width) THE SYSTEM SHALL disable ScrollTrigger pinning (`pin: false`), render the smaller character with reduced background layers, and produce zero horizontal scroll.
- **AC-3.3:** WHEN `prefers-reduced-motion: reduce` is active THE SYSTEM SHALL skip scroll-driven animations and display static `seated` and `landed` poses.
- **AC-3.4:** WHEN navigating away from `/` (e.g., to `/projects` or `/admin`) THE SYSTEM SHALL revert all `gsap.matchMedia()` / `ScrollTrigger` instances on unmount with zero leaked triggers.

---

### R4. Phone Attachment Anchor Contract (`seated` Pose)

To coordinate with `interaction-agent` (`specs/06-interactions.md`) for the phone-on-charger-cable hanging from the character's hand:
1. Export a shared anchor contract constant in `client/src/descent/characterContract.js`:
   - `CHARACTER_ASPECT_RATIO = 3 / 4` (`1200x1600`)
   - `CHARACTER_PHONE_ANCHOR = { xPct: 10.5, yPct: 36.56, xPx: 126, yPx: 585 }` (normalized percentage coordinates from the top-left of `seated.webp` matching Sriram's outstretched right fingertips).
2. Render a positioned anchor container (`data-phone-anchor="true"`, `style={{ left: "10.5%", top: "36.56%" }}`) inside the `#hero` character wrapper (whose dimensions match the rendered `seated.webp` image box via `aspect-[3/4]`) so the interactive phone cable mounts cleanly at every responsive breakpoint.
3. Expose a `seatedVisible` / `onLeaveDesk` signal (ref/callback or Intersection/ScrollTrigger boundary) so the hanging phone smoothly hides or fades (`opacity`) when the character detaches from the desk into `fall-1`, and reappears when scrolling back to `seated` in `#hero` (or remains visible statically under `prefers-reduced-motion: reduce`).

**Acceptance Criteria:**
- **AC-4.1:** WHEN `#hero` renders `seated.webp` at any supported viewport width (`360px` to `1440px`) THE SYSTEM SHALL position `[data-phone-anchor="true"]` at `(72%, 54%)` of the `seated.webp` image box so the phone cable attaches directly to the character's right hand.
- **AC-4.2:** WHEN the character leaves the desk during scroll descent THE SYSTEM SHALL fade out the hero phone attachment alongside `seated.webp` while `chair-empty.webp` stays at the desk, and restore it when returning to the top of `#hero`.

---

## 3. Task List

| Task ID | Summary | Owner | Dependencies |
|---|---|---|---|
| `DS-01` | Generate 7 placeholder `1200x1600` transparent WebP character poses in `client/public/images/character/` matching `(72%, 54%)` hand anchor + export `characterContract.js` | `descent-agent` | Spec approval |
| `DS-02` | Build CSS + inline SVG `StackLayer` components for all 7 developer stack layers (`browser` through `launchpad`) themed via CSS tokens | `descent-agent` | `TH-03`, `SH-04` |
| `DS-03` | Build `DescentStage` and `useDescentChoreography` (GSAP `matchMedia` + `ScrollTrigger` per-section timelines, corner dock, experience data path, mobile & reduced-motion modes, `seated.webp` preload) | `descent-agent` | `DS-01`, `DS-02`, `SH-04` |
| `DS-04` | Mount `[data-phone-anchor="true"]` and desk detach visibility hook in `#hero` for `interaction-agent` integration + unit/E2E verification | `descent-agent` | `DS-03` |

---

## 4. Open Questions for Human Approval

1. **Final Character Art Anchor:** Placeholder art will place the right hand at `(72%, 54%)` (`864px, 864px` on `1200x1600`). When final transparent WebP illustrations are supplied, should the art match `(72%, 54%)`, or will the human supply updated anchor coordinates for `characterContract.js`?
2. **Corner Dock Side:** Confirm whether the corner-docked character during long sections (`skills`, `work`, `honors`) should sit in the **bottom-right** corner (standard safe zone on wide screens) or alternate left/right.
