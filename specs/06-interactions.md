# Specification: Interactive Mechanics (`specs/06-interactions.md`)

> **Owner:** `interaction-agent` (`client/src/interactions/`)
> **Dependencies:** `specs/00-audit.md`, `specs/02-theme.md`, `specs/04-descent.md`, `specs/05-sections.md`, `specs/07-quality.md`
> **Scope:** Physics-driven Phone on Charger Cable (`Hero` character hand attachment) and plain HTML `<canvas>` Flappy Rocket game (`Footer` launchpad slot).

---

## 1. Numbered Requirements & Acceptance Criteria

### R-IN-01: Phone on Charger Cable — Visual Structure & Anchor
A hanging phone on a flexible charger cable shall be drawn entirely in SVG and CSS inside `client/src/interactions/`, anchored to the seated character's right hand coordinate in `#hero`.

- **AC-IN-01.1:** WHEN `PhoneOnCable` renders THE SYSTEM SHALL draw the phone body, screen, port, and dynamic charger cable curve using inline SVG and CSS only (zero raster images or third-party physics libraries).
- **AC-IN-01.2:** WHEN the phone screen renders THE SYSTEM SHALL display either the owner's initials (computed via `getInitials(profile.name)`) or `</>` styled with theme CSS variables (`--color-accent`, `--color-main`, `--color-secondary`).
- **AC-IN-01.3:** WHEN the phone position updates during physics simulation THE SYSTEM SHALL recalculate the SVG cable path (`<path d="M ... Q ...">` or cubic Bezier) between the stationary hand anchor and the moving phone top port.

---

### R-IN-02: Phone on Charger Cable — Spring Physics & Loop Lifecycle
The phone motion shall run on a `requestAnimationFrame` spring-pendulum/Verlet solver using mutable refs so frame updates never trigger React re-renders and pause automatically when idle, off-screen, or hidden.

- **AC-IN-02.1:** WHEN the phone is dragged and released (or nudged via keyboard) THE SYSTEM SHALL simulate spring stiffness, damping, and gravity via `requestAnimationFrame` mutating DOM/SVG `transform` (`translate3d` / `rotate`) and `<path>` `d` attributes through refs, with zero React `setState` calls per frame.
- **AC-IN-02.2:** WHEN the phone displacement and velocity settle below the idle epsilon threshold THE SYSTEM SHALL cancel the active `requestAnimationFrame` loop until the next user interaction.
- **AC-IN-02.3:** WHEN the `#hero` / phone container leaves the viewport (`IntersectionObserver`) OR `document.hidden` becomes `true` (`visibilitychange`) THE SYSTEM SHALL cancel the `requestAnimationFrame` loop immediately and clean up listeners on unmount.
- **AC-IN-02.4:** WHEN `prefers-reduced-motion: reduce` is active THE SYSTEM SHALL render the phone and cable in a static resting pose and SHALL NOT run `requestAnimationFrame` oscillation loops.

---

### R-IN-03: Phone on Charger Cable — Mouse, Touch & Keyboard Input Safety
Dragging the phone shall work smoothly on desktop and touch devices without ever hijacking normal vertical page scrolling, and shall support full keyboard interaction.

- **AC-IN-03.1:** WHEN a desktop pointer (`pointerType === "mouse"`) presses down on the phone hit target (`>= 44x44` px) and moves THE SYSTEM SHALL drag the phone to follow the pointer (clamped within safe cable reach) until `pointerup` or `pointercancel`, then spring back smoothly.
- **AC-IN-03.2:** WHEN a touch interaction (`pointerType === "touch"` or `touchstart`) starts directly on the phone hit target (`touch-action: none` scoped strictly to the hit target element) THE SYSTEM SHALL drag the phone without scrolling the page during that gesture.
- **AC-IN-03.3:** WHEN a touch interaction starts anywhere outside the phone hit target THE SYSTEM SHALL NOT call `preventDefault()` or capture the gesture, allowing normal vertical page scrolling.
- **AC-IN-03.4:** WHEN a keyboard user focuses the phone interactive element (`<button>` or focusable control with visible focus ring and descriptive `aria-label`) and presses `ArrowLeft`, `ArrowRight`, `ArrowUp`, `ArrowDown`, `Enter`, or `Space` THE SYSTEM SHALL apply a directional or swing impulse to the phone (or announce static status under `prefers-reduced-motion`).

---

### R-IN-04: Flappy Rocket — Plain Canvas Engine & Lazy Loading
Flappy Rocket shall be implemented in `client/src/interactions/` using a plain HTML `<canvas>` (~150 lines for the core game loop/renderer, zero game libraries) and lazy-loaded into the Footer launchpad slot.

- **AC-IN-04.1:** WHEN the initial `/` bundle builds THE SYSTEM SHALL emit `FlappyRocket` in a separate lazy-loaded chunk (`React.lazy`) excluded from the initial `< 200 KB` gzip JavaScript budget.
- **AC-IN-04.2:** WHEN `FlappyRocket` mounts in `#footer` / `<footer>` THE SYSTEM SHALL render a crisp, theme-styled `<canvas>` scaled for `devicePixelRatio` with zero horizontal overflow at `360px` through `1440px` widths and zero third-party game engine dependencies.

---

### R-IN-05: Flappy Rocket — Gameplay, Scoring & Local Persistence
Visitors shall pilot the rocket through gap obstacles using tap, click, or keyboard controls, scoring `+1` per gap passed with their best score persisted locally.

- **AC-IN-05.1:** WHEN the game is in `idle` or `gameover` state THE SYSTEM SHALL display a visible `"Start"` (or `"Restart"`) button with at least a `44x44` px touch target; activating it starts a fresh run with score `0`.
- **AC-IN-05.2:** WHEN the game is in `playing` state and the visitor taps/clicks the canvas or presses `Space` or `ArrowUp` THE SYSTEM SHALL apply upward thrust to the rocket while preventing default page scroll only for those active game keypresses while focused.
- **AC-IN-05.3:** WHEN the rocket passes the horizontal midpoint of an obstacle gap without colliding THE SYSTEM SHALL increment the current score by `1` and, if the score exceeds the stored best score, update `localStorage` under a dedicated key (e.g., `portfolio_v3_flappy_best`) guarded by `try/catch`.
- **AC-IN-05.4:** WHEN the rocket collides with an obstacle or canvas ceiling/floor THE SYSTEM SHALL transition to `gameover`, display final and best scores, and provide the `"Restart"` button without calling any server leaderboard endpoint.

---

### R-IN-06: Flappy Rocket — Lifecycle Pause, Accessibility & Reduced Motion
The game loop shall respect viewport visibility, tab visibility, screen readers, and `prefers-reduced-motion`.

- **AC-IN-06.1:** WHEN the canvas exits the viewport (`IntersectionObserver`) OR `document.hidden` becomes `true` while playing THE SYSTEM SHALL pause the `requestAnimationFrame` loop and game simulation automatically, resuming cleanly (or offering a resume prompt) without a physics `dt` spike.
- **AC-IN-06.2:** WHEN `FlappyRocket` renders THE SYSTEM SHALL include a visible text description of the game and controls for screen readers (`aria-describedby` / visible instructions) and an `aria-live="polite"` region announcing state changes (`idle`, `playing`, `paused`, `gameover`) and score updates.
- **AC-IN-06.3:** WHEN `prefers-reduced-motion: reduce` is active THE SYSTEM SHALL require manual start, disable decorative screen shake, particle bursts, and background parallax streaks, and keep physics/obstacles cleanly playable.

---

## 2. Design Note

1. **Phone-on-Cable Physics Architecture (`client/src/interactions/PhoneOnCable.jsx` + `springPhysics.js`):**
   - Model the phone center as a damped spring anchored at `(0, restLength)` relative to the character's right hand `(anchorX, anchorY)`.
   - State inside `useRef`: `{ x, y, vx, vy, angle, isDragging, dragOffsetX, dragOffsetY }`.
   - Use `PointerEvent` (`setPointerCapture`) on the phone `<button>`/`<g>` hit target (`min 44x44` px) with `touch-action: none` applied *strictly* to the phone hit-target element. All parent wrappers keep default `touch-action: auto` so vertical page scrolling on mobile is unaffected outside the phone.
   - Clamp `dt = Math.min((now - lastTime) / 1000, 0.032)` so tab switches never cause spring explosions.
2. **Hero Attachment Integration:**
   - `Hero.jsx` (`content-agent`) + `descent-agent` provide the seated character container coordinates/slot (`seated` pose in `Hero`). When the character transitions out of the `seated` pose on scroll (above tablet width), `PhoneOnCable` fades/unmounts with the seated desk layer cleanly.
3. **Flappy Rocket Canvas Architecture (`client/src/interactions/FlappyRocket.jsx` + `flappyEngine.js`):**
   - Keep core canvas update/render logic concise (~150 lines) with fixed logical dimensions (e.g., `360 x 240` or `480 x 280` CSS-responsive container, scaled by `Math.min(window.devicePixelRatio || 1, 2)`).
   - Read theme colors via `getComputedStyle(document.documentElement)` on start/theme change (using `--color-main`, `--color-secondary`, `--color-accent`, `--color-accent-secondary`, `--color-text-primary`) so the game matches Light/Dark and all 5 presets automatically.
   - Keep `React.lazy(() => import("../interactions/FlappyRocket"))` in `Footer.jsx` so zero canvas bytes enter the initial bundle.

---

## 3. Task List

| Task ID | Summary | Owner | Files Owned | Dependencies |
|---|---|---|---|---|
| `IN-01` | Implement spring-pendulum physics utility and `PhoneOnCable` SVG/CSS component with ref-based `rAF`, idle stop, visibility pause, reduced-motion mode, and scoped touch/mouse/keyboard handlers | `interaction-agent` | `client/src/interactions/PhoneOnCable.jsx`, `client/src/interactions/springPhysics.js` | `02-theme`, `04-descent` |
| `IN-02` | Integrate `PhoneOnCable` hand anchor & pose visibility contract with `Hero` / seated pose container | `interaction-agent` (coord w/ `content-agent` & `descent-agent`) | `client/src/interactions/PhoneOnCable.jsx` | `IN-01`, `SC-02`, `04-descent` |
| `IN-03` | Implement plain `<canvas>` Flappy Rocket engine (~150 lines) with gap obstacles, +1 scoring, `localStorage` best score, and theme CSS token colors | `interaction-agent` | `client/src/interactions/flappyEngine.js`, `client/src/interactions/FlappyRocket.jsx` | `02-theme` |
| `IN-04` | Wire `IntersectionObserver` + `visibilitychange` auto-pause, `aria-live="polite"` readout, visible Start/Restart controls, keyboard handling, and `prefers-reduced-motion` into `FlappyRocket` | `interaction-agent` | `client/src/interactions/FlappyRocket.jsx` | `IN-03` |
| `IN-05` | Export clean interaction entry points for lazy loading in `Footer` and `Hero` | `interaction-agent` | `client/src/interactions/index.js` | `IN-01`, `IN-03` |

---

## 4. Open Questions for Human Approval Gate

1. **Phone Screen Content Toggle:** `AGENTS.md` §5 states "The phone screen shows the owner's initials or a small `</>`." Should we default to `</>` (or owner's initials `"SR"`), or alternate/let `profile.name` initials show by default and `</>` on hover/focus? (Default proposal: show owner's initials from `getInitials(profile.name)` at rest and `</>` when actively dragged/focused, or vice-versa.)
2. **Phone-on-Cable Mobile Visibility:** On mobile viewports (`< 768px`), the descent uses a smaller character without pinned scenes (`AGENTS.md` §5). Should `PhoneOnCable` still appear attached to the smaller mobile seated character (with `>= 44x44` hit target), or only appear above mobile if the seated hand is too small? (Proposal: render on all viewports where the seated character is visible, enforcing a minimum `44x44` px invisible/padded hit target on mobile.)
3. **Flappy Rocket Auto-Pause Behavior:** When the visitor scrolls away from the Footer while playing and scrolls back, should the game stay in `paused` state with a `"Resume"` / `"Tap or press Space to resume"` prompt (avoiding sudden surprise deaths), or immediately resume motion? (Proposal: stay `paused` with a one-tap `"Resume"` overlay.)
