# Specification 08: Master Task Graph, Ownership, Waves & Approval Gate (`specs/08-tasks.md`)

> Status: Draft (Phase 1 — Awaiting Human Approval)  
> Scope: Master execution plan reconciling `specs/01-data-model.md` through `specs/07-quality.md` across all sub-agents in `AGENTS.md` §3.

---

## 1. Design Note

This specification reconciles all **45 implementation and verification tasks** defined across `specs/01-data-model.md` (`DM-01`..`DM-05`), `specs/02-theme.md` (`TH-01`..`TH-04`), `specs/03-app-shell.md` (`SH-01`..`SH-04`), `specs/04-descent.md` (`DS-01`..`DS-04`), `specs/05-sections.md` (`SC-01`..`SC-11`), `specs/06-interactions.md` (`IN-01`..`IN-05`), and `specs/07-quality.md` (`QA-01`..`QA-12`), plus Phase 3 final verification (`specs/09-verification.md` and Pull Request creation).

### Cross-Spec Reconciliations Applied
1. **Canonical Schema Path (`api/schema.js`):** `01-data-model.md` (`DM-01`) specifies `api/schema.js` while `07-quality.md` (`QA-02`) references `api/schemas.js`. Both map to the single canonical file `api/schema.js`.
2. **Disjoint File Ownership on Shared Files:**
   - **`api/index.js`:** `DM-02`, `DM-03`, `QA-01`, `QA-02`, `QA-03`, `QA-04` (server), and `QA-05` (server) all modify `api/index.js`. All belong to `data-agent` and are serialized sequentially inside Wave 2 Lane A so no parallel writes occur.
   - **`client/package.json`:** `SH-01` (`layout-agent`: remove `three`/`lenis`), `TH-02` (`theme-agent`: install `@fontsource/*`), and `QA-07` (`qa-agent`: install test runners) all update `client/package.json`. They are serialized in Wave 1A (`SH-01` -> `TH-02` -> `QA-07`).
   - **`client/index.html`:** `SH-01` (`layout-agent`: `noindex, nofollow` + SEO meta), `TH-04` (`theme-agent`: pre-paint script + font preloads), and `DS-03` (`descent-agent`: `seated.webp` preload) are serialized across Wave 1A -> Wave 2 -> Wave 3.
   - **`ProtectedRoute.jsx`:** Mentioned in `DM-05`, `SH-03`, and `QA-05`. Owned exclusively by `layout-agent` under `SH-03` (loading gate + `/login` redirect); `DM-05` (`data-agent`) is scoped strictly to `client/src/pages/Admin.jsx` and `client/src/pages/Login.jsx`.
   - **`QA-05` & `QA-06` Split:** `QA-05` server headers/CORS/`X-Robots-Tag`/`vercel.json`/`.gitignore` execute under `data-agent` in Wave 2 Lane A, while client `noindex` and `ProtectedRoute.jsx` execute under `layout-agent` (`SH-01`/`SH-03`). `QA-06` builds `scripts/check-bundle.mjs` under `layout-agent` in Wave 4 after `SH-01`, `TH-02`, and `SC-04` complete.
   - **`SC-10` Contact Dependency:** `05-sections.md` lists `QA-05` for `SC-10`; the functional backend dependency for `Contact.jsx` is `QA-03` (`POST /api/contact` hardening), while `QA-05` provides CORS/security headers. `SC-10` depends on `SC-01`, `SH-02`, and `QA-03`.
   - **Legacy `client/src/utils/skillIcons.jsx`:** `SC-04` replaces wildcard `react-icons/*` imports with `client/src/sections/shared/skillIcons.jsx`; `layout-agent` / `SH-04` removes any remaining unused imports of `client/src/utils/skillIcons.jsx` so tree-shaking succeeds.
   - **Branch Target Case:** `AGENTS.md` refers to `V2_portfolio`, while `specs/00-audit.md` confirms the actual git branch is `v2_portfolio`. All PRs target `v2_portfolio` from `V3`.

---

## 2. Numbered Requirements & Acceptance Criteria

### R1. Complete Task Traceability & Disjoint Ownership
Every task ID from `01-data-model.md` through `07-quality.md` shall map to exactly one primary owner agent from `AGENTS.md` §3, an explicit non-overlapping file scope per parallel wave, and explicit upstream dependencies.

- **AC-R1.1:** WHEN Phase 2 begins THE SYSTEM SHALL track all 45 task IDs (`DM-01`..`DM-05`, `TH-01`..`TH-04`, `SH-01`..`SH-04`, `DS-01`..`DS-04`, `SC-01`..`SC-11`, `IN-01`..`IN-05`, `QA-01`..`QA-12`) with zero omitted IDs and zero unowned files.
- **AC-R1.2:** WHEN two tasks are scheduled in parallel within the same wave THE SYSTEM SHALL guarantee disjoint file ownership between their active lanes.

### R2. Strict TDD Execution & Commit Discipline
Every implementation task in Phase 2 shall follow Test-Driven Development (`AGENTS.md` §4) and atomic commit formatting (`AGENTS.md` §2.8):
1. Read `AGENTS.md` and the governing spec before coding.
2. Write failing test(s) covering the task's acceptance criteria (`WHEN ... THE SYSTEM SHALL ...`).
3. Implement the minimal clean solution within owned files.
4. Run task tests, ESLint (`cd client && npm run lint`), and build/type checks until all pass with zero skipped or weakened assertions.
5. Commit with format `type(scope): summary (task-id)` (e.g., `feat(schema): add strict V3 Zod schema (DM-01)`).

- **AC-R2.1:** WHEN any implementation task completes in Phase 2 THE SYSTEM SHALL produce one atomic commit on branch `V3` matching `^(feat|fix|chore|refactor|style|test|docs|security)\([a-z0-9-]+\): .+ \([A-Z]{2}-\d{2}\)$` with passing tests and lint.

### R3. Mandatory Reviewer Gates & Phase 3 Verification
No branch work may proceed to PR creation until both read-only reviewer gates (`security-reviewer` via `QA-11` and `perf-a11y-reviewer` via `QA-12`) pass without blocking issues and `specs/09-verification.md` is authored.

- **AC-R3.1:** WHEN `QA-11` or `QA-12` identifies a failing security, bundle-budget, Lighthouse, or critical `axe-core` check THE SYSTEM SHALL block PR creation until the responsible implementation agent resolves the finding and the reviewer re-verifies pass status.
- **AC-R3.2:** WHEN Phase 3 completes THE SYSTEM SHALL record all command outputs, metrics, known limitations, and launch instructions in `specs/09-verification.md` and open a non-merged Pull Request from `V3` into `v2_portfolio`.

---

## 3. Master Task Registry (All 45 Tasks)

| Task ID | Spec | Owner Agent | File Ownership Scope | Dependencies | Commit Example (`type(scope): summary (task-id)`) |
|---|---|---|---|---|---|
| `SH-01` | `03` | `layout-agent` | `client/package.json`, `client/index.html` (`noindex` + SEO meta), `vercel.json` (`X-Robots-Tag`) | Human Approval Gate | `chore(shell): drop three/lenis and add preview noindex (SH-01)` |
| `TH-02` | `02` | `theme-agent` | `client/package.json` (`@fontsource/*`), `client/LICENSES/OFL-*.txt`, `client/public/fonts/` (if Option A) | `SH-01` | `feat(theme): self-host Archivo Black and Instrument Sans fonts (TH-02)` |
| `QA-07` | `07` | `qa-agent` | `package.json`, `client/package.json`, `server/package.json`, `client/vitest.config.*`, `server/jest.config.*`, `tests/e2e/playwright.config.*` | `TH-02` | `chore(test): bootstrap Vitest, Jest, Supertest, and Playwright (QA-07)` |
| `DS-01` | `04` | `descent-agent` | `client/public/images/character/*.webp`, `client/src/descent/characterContract.js` | Human Approval Gate | `feat(descent): add 7 character WebPs and hand anchor contract (DS-01)` |
| `TH-01` | `02` | `theme-agent` | `client/src/theme/presets.js`, `client/src/theme/contrast.js`, `client/src/theme/tokens.js` | `QA-07` | `feat(theme): add 60/30/10 presets, tokens, and WCAG AA helpers (TH-01)` |
| `DM-01` | `01` | `data-agent` | `api/schema.js` | `QA-07` | `feat(schema): create strict V3 Zod schema (DM-01)` |
| `DM-04` | `01` | `data-agent` | `server/migrate-v3.js`, `package.json` (`migrate:v3` script) | `DM-01` | `feat(migration): add idempotent V2-to-V3 migration CLI (DM-04)` |
| `QA-01` | `07` | `data-agent` | `api/index.js` (auth/rate-limit/cookie), `server/generate-hash.js`, `package.json` (`generate-hash`), `.env.example` | `DM-01`, `QA-07` | `security(auth): harden JWT, bcrypt fail-closed, and login rate limit (QA-01)` |
| `DM-02` | `01` | `data-agent` | `api/index.js` (`getDefaultData`, `GET/POST /api/portfolio`) | `DM-01`, `QA-01` | `feat(api): enforce V3 defaults, Zod validation, and cache headers (DM-02)` |
| `QA-02` | `07` | `data-agent` | `api/index.js` (`2mb` body limit, strict unknown-field & safe error middleware), `api/schema.js` | `DM-02` | `security(api): enforce 2mb limit and sanitized error responses (QA-02)` |
| `DM-03` | `01` | `data-agent` | `api/index.js` (`/api/login`, `/api/upload`, `/api/contact`, `EMAIL_APP_PASSWORD \|\| EMAIL_PASS`), `.env.example` | `QA-02` | `feat(api): update contact env fallback and upload/login endpoints (DM-03)` |
| `QA-03` | `07` | `data-agent` | `api/index.js` (`/api/contact` Zod lengths, rate limit, honeypot, HTML escape, CR/LF strip) | `DM-03` | `security(contact): add honeypot, rate limit, and injection escaping (QA-03)` |
| `QA-04` | `07` | `data-agent` | `api/index.js` (`/api/upload` MIME/5MB/SVG block/temp cleanup) + `client/src/pages/Admin.jsx` (`onFileSelect`/abort on fail) | `QA-01`, `DM-03` | `security(upload): enforce image allowlist, 5MB limit, and cleanup (QA-04)` |
| `QA-05` | `07` | `data-agent` + `layout-agent` | `data-agent`: `api/index.js` (`helmet`, CORS allowlist, `X-Robots-Tag`), `vercel.json`, `.gitignore`; `layout-agent`: `client/index.html`, `ProtectedRoute.jsx` | `QA-04`, `SH-01` | `security(headers): add helmet CSP, CORS allowlist, and gitignore rules (QA-05)` |
| `TH-03` | `02` | `theme-agent` | `client/src/index.css` (`@theme`, `:root`, `[data-theme="dark"]`, utilities) | `TH-01`, `TH-02` | `feat(theme): refactor CSS variables to hex 60/30/10 tokens (TH-03)` |
| `TH-04` | `02` | `theme-agent` | `client/index.html` (pre-paint script + font preloads), `client/src/theme/ThemeProvider.jsx` | `TH-01`, `TH-03`, `SH-01` | `feat(theme): add pre-paint script and ThemeProvider caching (TH-04)` |
| `SC-01` | `05` | `content-agent` | `client/src/sections/shared/urlUtils.js`, `safeText.jsx`, `optimizeImage.js`, `experienceDates.js` | `DM-01`, `TH-01` | `feat(sections): add shared URL, safe text, image, and date helpers (SC-01)` |
| `IN-03` | `06` | `interaction-agent` | `client/src/interactions/flappyEngine.js`, `client/src/interactions/FlappyRocket.jsx` | `TH-03`, `QA-07` | `feat(game): implement plain canvas Flappy Rocket engine (IN-03)` |
| `IN-04` | `06` | `interaction-agent` | `client/src/interactions/FlappyRocket.jsx` (pause, `aria-live`, keyboard, reduced motion) | `IN-03` | `feat(game): add visibility pause, keyboard, and a11y controls (IN-04)` |
| `IN-01` | `06` | `interaction-agent` | `client/src/interactions/springPhysics.js`, `client/src/interactions/PhoneOnCable.jsx` | `TH-03`, `DS-01` | `feat(phone): build spring physics PhoneOnCable SVG component (IN-01)` |
| `IN-05` | `06` | `interaction-agent` | `client/src/interactions/index.js` | `IN-01`, `IN-03`, `IN-04` | `chore(interactions): export lazy entry points for Hero and Footer (IN-05)` |
| `SH-02` | `03` | `layout-agent` | `client/src/app/PortfolioContext.jsx` | `DM-01`, `TH-04` | `feat(shell): add single-fetch SWR PortfolioContext and states (SH-02)` |
| `SH-03` | `03` | `layout-agent` | `client/src/App.jsx`, `client/src/app/router.jsx`, `client/src/components/ProtectedRoute.jsx` | `SH-01`, `SH-02` | `feat(router): add code-split routes and ProtectedRoute gate (SH-03)` |
| `SH-04` | `03` | `layout-agent` | `client/src/app/PortfolioShell.jsx`, `client/src/components/portfolio/Navbar.jsx` (or `client/src/app/Navbar.jsx`) | `SH-03` | `feat(shell): add ordered section shells, skip link, and landmarks (SH-04)` |
| `DM-05` | `01` | `data-agent` | `client/src/pages/Admin.jsx`, `client/src/pages/Login.jsx` | `DM-02`, `DM-03`, `QA-04`, `TH-01`, `SH-03` | `feat(admin): add V3 forms, theme studio, drag-sort, and cookie login (DM-05)` |
| `DS-02` | `04` | `descent-agent` | `client/src/descent/StackLayer.jsx`, `client/src/descent/layers/*.jsx` | `TH-03`, `SH-04` | `feat(descent): build CSS/SVG developer stack background layers (DS-02)` |
| `DS-03` | `04` | `descent-agent` | `client/src/descent/DescentStage.jsx`, `client/src/descent/useDescentChoreography.js`, `client/index.html` (`seated.webp` preload) | `DS-01`, `DS-02`, `SH-04`, `TH-04` | `feat(descent): implement GSAP ScrollTrigger choreography and dock (DS-03)` |
| `DS-04` | `04` | `descent-agent` | `client/src/descent/DescentStage.jsx` (`[data-phone-anchor="true"]` + detach visibility signal) | `DS-03` | `feat(descent): expose hero phone anchor and detach visibility hook (DS-04)` |
| `SC-03` | `05` | `content-agent` | `client/src/sections/About.jsx` | `SC-01`, `DM-01`, `SH-04` | `feat(sections): add About section with dynamic N+ years badge (SC-03)` |
| `SC-04` | `05` | `content-agent` | `client/src/sections/Skills.jsx`, `client/src/sections/shared/skillIcons.jsx` | `SC-01`, `DM-01`, `SH-04` | `feat(sections): add Skills chips with tree-shaken icons (SC-04)` |
| `SC-05` | `05` | `content-agent` | `client/src/sections/Projects.jsx` | `SC-01`, `DM-01`, `SH-04` | `feat(sections): add Projects postcards with <=3 featured rule (SC-05)` |
| `SC-06` | `05` | `content-agent` | `client/src/sections/ProjectOverlay.jsx` | `SC-05`, `SH-03` | `feat(projects): add lazy URL-synced ProjectOverlay with focus trap (SC-06)` |
| `SC-07` | `05` | `content-agent` | `client/src/sections/ProjectsGrid.jsx` | `SC-05`, `SC-06`, `SH-03` | `feat(projects): add lazy /projects grid with filters and paging (SC-07)` |
| `SC-09` | `05` | `content-agent` | `client/src/sections/Education.jsx`, `client/src/sections/Honors.jsx` | `SC-01`, `DM-01`, `SH-04` | `feat(sections): add Education and Honors sections with lightbox (SC-09)` |
| `SC-10` | `05` | `content-agent` | `client/src/sections/Contact.jsx` | `SC-01`, `QA-03`, `SH-04` | `feat(sections): add Contact form with honeypot and tel privacy (SC-10)` |
| `SC-11` | `05` | `content-agent` | `client/src/sections/Footer.jsx` | `SC-01`, `TH-04`, `IN-05`, `SH-04` | `feat(sections): add Footer with live sites, toggle, and rocket game (SC-11)` |
| `SC-02` | `05` | `content-agent` | `client/src/sections/Hero.jsx` | `SC-01`, `SH-04`, `DS-04`, `IN-01`, `IN-05` | `feat(sections): implement Hero with Archivo Black, tagline, and slot (SC-02)` |
| `SC-08` | `05` | `content-agent` | `client/src/sections/Experience.jsx` | `SC-01`, `DS-03`, `SH-04` | `feat(sections): implement Experience section on GSAP data path (SC-08)` |
| `IN-02` | `06` | `interaction-agent` | `client/src/interactions/PhoneOnCable.jsx` (Hero anchor & detach integration) | `IN-01`, `SC-02`, `DS-04` | `feat(phone): integrate PhoneOnCable with Hero seated hand anchor (IN-02)` |
| `QA-06` | `07` | `layout-agent` | `scripts/check-bundle.mjs`, `package.json` (`check:bundle` script) | `TH-02`, `SH-01`, `SC-04`, `SC-11`, `SC-02` | `chore(perf): add <200KB gzip initial bundle check script (QA-06)` |
| `QA-08` | `07` | `qa-agent` | `tests/server/*.test.js` | `DM-04`, `QA-05`, `QA-07` | `test(server): add Jest and Supertest suite for API and migration (QA-08)` |
| `QA-09` | `07` | `qa-agent` | `client/src/__tests__/*.test.jsx` | `DM-05`, `SC-02`..`SC-11`, `IN-02`, `QA-07` | `test(client): add Vitest and RTL suite for theme, sections, and game (QA-09)` |
| `QA-10` | `07` | `qa-agent` | `tests/e2e/*.spec.js` | `SC-02`..`SC-11`, `DS-04`, `IN-02`, `QA-07` | `test(e2e): add Playwright responsive and axe-core suite (QA-10)` |
| `QA-11` | `07` | `security-reviewer` | Read-only audit -> `specs/09-verification.md` (Security section) | `QA-01`..`QA-08`, `DM-05` | `docs(qa): record security review gate results (QA-11)` |
| `QA-12` | `07` | `perf-a11y-reviewer` | Read-only audit -> `specs/09-verification.md` (Perf & A11y section) | `QA-06`, `QA-09`, `QA-10` | `docs(qa): record Lighthouse, bundle, and axe-core gate results (QA-12)` |

---

## 4. Master Execution Waves (Parallel vs Sequential)

### Wave Dependency Graph

```mermaid
flowchart TD
    GATE["Human Approval Gate (Phase 1 -> Phase 2)"] --> SH01["W1A: SH-01 (layout-agent)"]
    GATE --> DS01["W1B: DS-01 (descent-agent)"]
    SH01 --> TH02["W1A: TH-02 (theme-agent)"]
    TH02 --> QA07["W1A: QA-07 (qa-agent)"]

    QA07 --> TH01["W1B: TH-01 (theme-agent)"]
    QA07 --> DM01["W1B: DM-01 (data-agent)"]
    DM01 --> DM04["W1B: DM-04 (data-agent)"]

    DM01 --> BE["W2 Lane A (data-agent seq): QA-01 -> DM-02 -> QA-02 -> DM-03 -> QA-03 -> QA-04(srv) -> QA-05(srv)"]
    TH01 --> TH03["W2 Lane B: TH-03 -> TH-04 (theme-agent)"]
    TH02 --> TH03
    SH01 --> TH04
    DM01 --> SC01["W2 Lane C: SC-01 (content-agent)"]
    TH01 --> SC01
    TH03 --> INP["W2 Lane D: IN-03 -> IN-04 & IN-01 -> IN-05 (interaction-agent)"]
    DS01 --> INP

    TH04 --> SH02["W3 Lane 1: SH-02 -> SH-03 -> SH-04 (layout-agent)"]
    BE --> DM05["W3 Lane 2: DM-05 + QA-04(cli) (data-agent)"]
    SH03 --> DM05
    SH04 --> DS23["W3 Lane 3: DS-02 -> DS-03 -> DS-04 (descent-agent)"]
    TH04 --> DS23
    SH04 --> SEC["W3 Lane 4: SC-03, SC-04, SC-05->SC-06->SC-07, SC-09, SC-10, SC-11 (content-agent)"]
    SC01 --> SEC
    INP --> SEC

    DS23 --> SC02["W4: SC-02 Hero & SC-08 Experience (content-agent)"]
    INP --> SC02
    SC02 --> IN02["W4: IN-02 Phone-Hero integration (interaction-agent)"]
    DS23 --> IN02
    SEC --> QA06["W4: QA-06 Bundle Check (layout-agent)"]
    SC02 --> QA06

    QA06 --> QA["W5: QA-08 (srv), QA-09 (cli), QA-10 (e2e) (qa-agent)"]
    DM05 --> QA
    IN02 --> QA
    QA --> REV["W5 Gates: QA-11 (security-reviewer) & QA-12 (perf-a11y-reviewer)"]
    REV --> P3["Phase 3: specs/09-verification.md + PR (V3 -> v2_portfolio, no merge)"]
```

### Detailed Wave Schedule

- **Wave 1 — Foundation, Tooling & Contracts**
  - **1A (Sequential on `client/package.json`):** `SH-01` (`layout-agent`) -> `TH-02` (`theme-agent`) -> `QA-07` (`qa-agent`).
  - **1B (Parallel across disjoint folders):**
    - `DS-01` (`descent-agent`: `client/public/images/character/`, `client/src/descent/characterContract.js`) — runs immediately in parallel with `1A`.
    - `TH-01` (`theme-agent`: `client/src/theme/`) — starts after `QA-07` installs Vitest.
    - `DM-01` -> `DM-04` (`data-agent`: `api/schema.js`, `server/migrate-v3.js`) — starts after `QA-07` installs Jest.

- **Wave 2 — Backend Hardening, Theme Engine, Shared Section Utils & Interactions** *(4 Parallel Disjoint Lanes)*
  - **Lane A (`data-agent`, sequential on `api/index.js`):** `QA-01` -> `DM-02` -> `QA-02` -> `DM-03` -> `QA-03` -> `QA-04` (server upload) -> `QA-05` (server `helmet`, CORS, `X-Robots-Tag`, `vercel.json`, `.gitignore`).
  - **Lane B (`theme-agent`, sequential on `client/src/index.css` & `client/index.html`):** `TH-03` -> `TH-04`.
  - **Lane C (`content-agent`):** `SC-01` (`client/src/sections/shared/*`).
  - **Lane D (`interaction-agent`, starts once `TH-03` finishes):** `IN-03` -> `IN-04` (`FlappyRocket`) and `IN-01` (`PhoneOnCable`) -> `IN-05` (`interactions/index.js`).

- **Wave 3 — App Shell, Admin Panel, Descent Choreography & Core Sections** *(4 Parallel Disjoint Lanes)*
  - **Lane 1 (`layout-agent`, sequential):** `SH-02` (`PortfolioContext.jsx`) -> `SH-03` (`App.jsx`, `router.jsx`, `ProtectedRoute.jsx`) -> `SH-04` (`PortfolioShell.jsx`, `Navbar.jsx`).
  - **Lane 2 (`data-agent`, after Wave 2 Lane A + `SH-03`):** `DM-05` + `QA-04` client (`Admin.jsx`, `Login.jsx`).
  - **Lane 3 (`descent-agent`, after `TH-04` & `SH-04`):** `DS-02` (`StackLayer`) -> `DS-03` (`DescentStage`, `useDescentChoreography`, `seated.webp` preload in `client/index.html`) -> `DS-04` (`[data-phone-anchor="true"]`).
  - **Lane 4 (`content-agent`, after `SC-01`, `SH-04`, `TH-04`, `IN-05`, `QA-03`):** Parallel within `client/src/sections/` (each owns separate file):
    - `SC-03` (`About.jsx`)
    - `SC-04` (`Skills.jsx`, `shared/skillIcons.jsx`)
    - `SC-05` (`Projects.jsx`) -> `SC-06` (`ProjectOverlay.jsx`) -> `SC-07` (`ProjectsGrid.jsx`)
    - `SC-09` (`Education.jsx`, `Honors.jsx`)
    - `SC-10` (`Contact.jsx`)
    - `SC-11` (`Footer.jsx`)

- **Wave 4 — Descent-Coupled Sections, Phone Integration & Bundle Gate**
  - **Parallel:** `SC-02` (`content-agent`: `Hero.jsx`, after `DS-04` & `IN-05`) and `SC-08` (`content-agent`: `Experience.jsx`, after `DS-03`).
  - **Sequential after `SC-02`:** `IN-02` (`interaction-agent`: wire `PhoneOnCable` hand anchor & detach visibility in `Hero`).
  - **Sequential after `SC-02` & `SC-11`:** `QA-06` (`layout-agent`: create `scripts/check-bundle.mjs` and verify `< 200 KB` gzip initial JS).

- **Wave 5 — Full QA Suites & Read-Only Reviewer Checkpoints**
  - **Parallel Test Suites (`qa-agent`, disjoint test directories):** `QA-08` (`tests/server/*.test.js`), `QA-09` (`client/src/__tests__/*.test.jsx`), `QA-10` (`tests/e2e/*.spec.js`).
  - **Reviewer Checkpoints (Read-Only, Blocking):**
    - `QA-11` (`security-reviewer`): Audits `AGENTS.md` §8 checklist, `npm audit --audit-level=high` (root, `client/`, `server/`), secret scan across `V3` git history/tree, and `QA-08` results.
    - `QA-12` (`perf-a11y-reviewer`): Audits `QA-06` bundle budget (`< 200 KB` gzip), Lighthouse mobile `/` (`Performance >= 90`, `Accessibility >= 95`, `LCP < 2.5s`, `CLS < 0.1`, `INP < 200ms`), `0` critical `@axe-core/playwright` violations, and `360..1440` responsive checks.

- **Phase 3 — Final Verification & Pull Request (`orchestrator` + reviewers)**
  1. Run final verification across root, `client/`, and `server/`: `npm run lint`, type checks (if any), Vitest, Jest/Supertest, Playwright, `npm run build`, `npm run check:bundle`, `npm audit`, and secret scan.
  2. Verify Vercel `V3` preview deployment renders all 9 sections with current owner data and active `noindex, nofollow` (`<meta>` + `X-Robots-Tag`).
  3. Author `specs/09-verification.md` containing full results, known limitations (e.g., serverless in-memory rate-limit cold starts, placeholder character art if not yet replaced), and exact launch runbook (remove `noindex`, switch domain, back up production data, run `migrate:v3`).
  4. Open a Pull Request from `V3` into `v2_portfolio` with a complete summary — **do NOT merge**.

---

## 5. Cross-Spec Alignment & Open Questions for Human Approval

Before transitioning from Phase 1 to Phase 2, the human must review and approve the following consolidated decisions and ambiguities across `specs/00-audit.md` through `specs/08-tasks.md`:

1. **`httpOnly` Cookie Admin Auth (`01-data-model.md` Q1, `07-quality.md` Q1):**
   - Current V2 stores a 7-day JWT in `localStorage`.
   - **Proposal:** Migrate `POST /api/login` to issue a short-lived (`2h`) JWT inside an `httpOnly`, `SameSite=Lax`, `Secure` (in production) cookie, add `POST /api/logout`, enable Axios `withCredentials: true`, and enforce `CORS_ALLOWED_ORIGINS` + Origin/Referer checks. Approve cookie auth?
2. **`profile.phone` Privacy vs Mobile `tel:` Link (`01-data-model.md` Q2, `05-sections.md` Q3, `07-quality.md` Q2):**
   - `AGENTS.md` §5 says "Show the phone only as a tap-to-call link on mobile, and do not print the number in the page text", whereas `00-audit.md` flags `GET /api/portfolio` publicly exposing `profile.phone` (`+91 8667286277`).
   - **Options:** (A) Strip `profile.phone` from unauthenticated `GET /api/portfolio` and either use a server-side `GET /api/contact/call` redirect (`302 tel:...`) or omit `tel:` on public reads; OR (B) keep `profile.phone` in `GET /api/portfolio` solely to populate `<a href="tel:...">Call me</a>` on mobile while never rendering digits in visible DOM text. Which option do you approve?
3. **Light-Mode WCAG AA Accent Adjustments (`02-theme.md` Q1):**
   - All 5 dark presets pass WCAG AA as-is. In light mode, the original `AGENTS.md` accents fail `4.5:1` for normal text on `secondary` or `#FFFFFF` button ink.
   - **Proposal:** Approve the darkened AA-compliant light accents recorded in `specs/02-theme.md` R2 (`#0E708A` Midnight Cyan, `#B83D0E` Ember, `#046C4E` Forest Mint, `#6D28D9` Violet Dusk, `#3F6212` Slate Lime)?
4. **`Claude Code in Action` `http://` Link (`01-data-model.md` Q3, `05-sections.md` Q1):**
   - `server/data.json` has `achievements[3].link = "http://verify.skilljar.com/c/k7y6p5tyd9gr"` (`http://` instead of `https:`), while `AGENTS.md` §8 requires `https:` only for external links.
   - **Options:** (A) Migration preserves it and flags it (hiding the `"Verify"` button until edited in Admin); OR (B) Confirm upgrading it to `https://verify.skilljar.com/c/k7y6p5tyd9gr` during migration/data update. Which do you prefer?
5. **`frontend/` Directory: `.gitignore` vs Tracked (`07-quality.md` Q3):**
   - `00-audit.md` notes `client/vite.config.js` builds into `../frontend`, which is currently tracked in git, while `vercel.json` runs `buildCommand` on deploy.
   - **Proposal:** Add `frontend/` to `.gitignore` on `V3` (keeping `vercel.json` `"outputDirectory": "frontend"`) so build artifacts do not pollute commits. Approve?
6. **Root vs `server/package.json` Dependency Sync (`00-audit.md` §1.2 & §3.1):**
   - Root `package.json` has newer versions (`express ^5.2.1`, `dotenv ^17.2.4`, `nodemailer ^8.0.1`, plus unused `jwt-simple`), while `server/package.json` has older ranges (`express ^5.1.0`, `dotenv ^16.4.7`, `nodemailer ^7.0.3`, etc.).
   - **Proposal:** Synchronize shared backend dependency versions between root `package.json` and `server/package.json` and remove unused `jwt-simple` during `QA-01` / `QA-07`. Approve?
7. **`EMAIL_APP_PASSWORD` vs `EMAIL_PASS` (`01-data-model.md` R5, `07-quality.md` Q4):**
   - `api/index.js` reads `EMAIL_PASS` while `.env.example` documents `EMAIL_APP_PASSWORD`.
   - **Proposal:** Read `EMAIL_APP_PASSWORD || EMAIL_PASS` in `api/index.js` and document `EMAIL_APP_PASSWORD` (with fallback note for `EMAIL_PASS`) in `.env.example` so existing deployments never break. Approve?
8. **Known Data Issues in `server/data.json` (`00-audit.md` §4, `01-data-model.md` Q4 & Q5):**
   - `HappiQuick` (`projects[5].images[0]`): broken `blob:` URL (suppressed safely on frontend by `SC-01`; needs re-upload via Admin after migration).
   - `Draco Fitness` (`projects[0].github`): points to `kadora-fitness-app` while `demoUrl`/pinned repo is `draco-fitness-app` — confirm whether to update to `https://github.com/Sriram-Dee/draco-fitness-app` or leave flagged.
   - `projects[5..7]` (`HappiQuick`, `Happiffie`, `RAG System`) contain future-dated periods (`August 2026`, `September 2026`) — confirm intentional.
   - Root `languages` & `professional_skills`: after migrating into `about`, confirm whether to archive the old root keys under `_archive` or keep them mirrored.
9. **Typography Preload & Asset/Interaction Details (`02-theme.md` Q2, `03-app-shell.md` Q1–Q2, `04-descent.md` Q1–Q2, `05-sections.md` Q2 & Q4, `06-interactions.md` Q1–Q3):**
   - Fontsource WOFF2 preload: copy the 2 Latin WOFF2 files to `client/public/fonts/` for static `<link rel="preload">` vs Vite build plugin injection.
   - `skillIcons.jsx`: approve replacing wildcard `react-icons/*` imports with explicit tree-shaken imports (`SC-04`).
   - `PREVIEW_NOINDEX`: confirm defaulting to `noindex, nofollow` on `V3` until launch.
   - Character art anchor `(72%, 54%)`, corner dock side (`bottom-right` vs alternating), omitting `#education` from DOM when `settings.showEducation === false`, `"N+ years"` elapsed span from earliest enabled start date, phone screen default (`initials` vs `</>`), mobile `PhoneOnCable` visibility, and `FlappyRocket` `"Resume"` overlay on auto-pause.

---

> **Phase 1 Gate:** Execution stops here until the human reviews `specs/01-data-model.md` through `specs/08-tasks.md`, resolves Section 5 Open Questions, and replies **"approved"**.
