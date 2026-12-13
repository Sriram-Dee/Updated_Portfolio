# Specification 03: App Shell, Routing, Data Caching, Landmarks & SEO

> Status: Draft (Phase 1 — Awaiting Human Approval)  
> Scope: `client/src/app/`, `client/src/App.jsx`, router, section shells, `client/index.html` SEO/no-index, `client/package.json` dependency cleanup (`layout-agent` ownership)

---

## 1. Design Note

`specs/00-audit.md` identified multiple shell and performance bottlenecks in V2:
- `App.jsx` and `Portfolio.jsx` both independently fetch `GET /api/portfolio` on initial mount (duplicate network requests).
- `Portfolio.jsx` blocks first paint behind a hardcoded `2000ms` `setTimeout` in `PageLoader`.
- `client/package.json` includes unused `three` (`^0.172.0`) and `lenis` (`^1.3.13`), while `Projects.jsx` has no `/projects` or `/projects/:id` routes and `Admin.jsx` / `Login.jsx` are bundled eagerly.
- `ProtectedRoute.jsx` renders child components before async token verification finishes.
- `Hero.jsx` references a missing `/noise.svg` asset, and `client/index.html` lacks `<meta name="robots" content="noindex, nofollow">`, skip-to-content navigation, and semantic landmark structure.

V3 establishes a lean, code-split React Router shell under `client/src/app/`, a single shared portfolio data provider with stale-while-revalidate (SWR) caching, exact ordered section shells, accessible landmarks and loading/error/empty states, and strict preview `noindex, nofollow` protection with documented launch removal steps.

---

## 2. Numbered Requirements & Acceptance Criteria

### R1. Dependencies, Routing & Code Splitting

1. Remove `three` and `lenis` from `client/package.json` (keeping React 19, Vite, Tailwind CSS 4, GSAP, Framer Motion, React Router).
2. Configure `BrowserRouter` routes in `client/src/App.jsx`:
   - `/` -> `Portfolio` (main one-page descent shell)
   - `/projects` -> `React.lazy(() => import(...))` `ProjectsPage` (all-projects grid with tag filters and pagination/windowing above 24 items)
   - `/projects/:id` -> renders `Portfolio` (preserving scroll position when navigated from `/`) with `React.lazy` `ProjectOverlay` open for `:id`
   - `/login` -> `React.lazy` `Login`
   - `/admin` -> `ProtectedRoute` -> `React.lazy` `Admin`
   - `*` -> accessible 404 Not Found view with navigation back to `/`
3. Lazy-load `FlappyRocket` inside the footer (plus `ProjectsPage`, `ProjectOverlay`, `Admin`, and `Login`) behind `<Suspense>` boundaries so initial `/` JavaScript stays under **200 KB gzip**. (Coordinate via orchestrator to replace wildcard `import * as ...Icons` in `client/src/utils/skillIcons.jsx` so icons do not inflate the initial `/` chunk.)
4. `ProtectedRoute` must render a loading state while `/api/verify-token` is pending and redirect to `/login` on failure—never flashing `/admin` before verification succeeds.

**Acceptance Criteria:**
- **AC-1.1:** WHEN `client/package.json` and production build chunks are inspected THE SYSTEM SHALL contain zero references to `three`, `@react-three/fiber`, or `lenis`, and emit separate lazy chunks for `/projects`, `ProjectOverlay`, `FlappyRocket`, `/login`, and `/admin`.
- **AC-1.2:** WHEN a user navigates to `/projects/:id` from `/` and then closes the overlay THE SYSTEM SHALL return the URL to `/` and preserve the user's prior scroll position.
- **AC-1.3:** WHEN an unauthenticated user navigates directly to `/admin` THE SYSTEM SHALL NOT render `<Admin />` while verification is in flight and SHALL redirect to `/login` when verification fails.

---

### R2. Section Shell Order & Exact IDs

The primary portfolio page (`/`) shall render section shells inside `<main id="main-content">` in this exact order and with these exact DOM `id` attributes:

1. `id="hero"` — Hero
2. `id="about"` — About
3. `id="skills"` — Skills
4. `id="work"` — Projects
5. `id="experience"` — Experience
6. `id="education"` — Education (rendered only when `settings.showEducation !== false` and `settings.sections?.education !== false`)
7. `id="honors"` — Honors & Awards (rendered only when `settings.showAchievements !== false` and `settings.sections?.honors !== false`)
8. `id="contact"` — Get in touch

Outside `<main>`:
- `<header>` containing skip link and `Navbar`
- `<footer id="footer">` — Footer (containing live sites, theme toggle, copyright, and lazy-loaded Flappy Rocket)

Any section whose `settings.sections[id]` flag is explicitly `false` (except `hero` or if explicitly toggled off in Admin) shall be omitted from the DOM cleanly so descent timelines (`specs/04-descent.md`) recompute without gaps. Remove the broken `/noise.svg` background reference from `Hero`.

**Acceptance Criteria:**
- **AC-2.1:** WHEN `/` renders with default settings THE SYSTEM SHALL mount section elements inside `<main>` in the exact order `hero`, `about`, `skills`, `work`, `experience`, `education`, `honors`, `contact`, followed by `<footer id="footer">`.
- **AC-2.2:** WHEN `settings.showEducation` is `false` THE SYSTEM SHALL omit `#education` from the DOM without runtime errors or broken scroll sections.

---

### R3. Single Shared Portfolio Fetch & SWR Client Caching

Replace the duplicate `fetch` calls in `App.jsx` and `Portfolio.jsx` and remove the hardcoded `2000ms` `PageLoader` delay:
1. Create `client/src/app/PortfolioContext.jsx` (exporting `PortfolioProvider` and `usePortfolio()`):
   - Performs at most **one** in-flight `GET /api/portfolio` request per load cycle (shared across Theme, Shell, Sections, `/projects`, and `/projects/:id`).
   - Implements a short stale-while-revalidate (SWR) cache in memory + `localStorage` (`"portfolio-v3-cache"` storing `{ data, cachedAt }`):
     - `STALE_MS = 60_000` (1 minute), `MAX_AGE_MS = 600_000` (10 minutes).
     - If valid cached data exists (`age < MAX_AGE_MS`), hydrate immediately on mount (zero artificial delay!) and revalidate in the background if `age >= STALE_MS`.
     - If no cache exists, display an accessible non-blocking skeleton/loading indicator until the single fetch completes, then render immediately.
   - Syncs `data.themeV3` (or `theme` fallback) to `ThemeProvider` (`specs/02-theme.md`) on hydration and revalidation.
2. **Loading, Error & Empty States:**
   - **Loading:** Accessible status (`role="status"`, `aria-live="polite"`) skeleton matching layout geometry (preventing CLS `>= 0.1`).
   - **Error:** If initial fetch fails and no cache exists, render an accessible error panel with a working `"Retry"` button calling `refetch()`. If background revalidation fails while cached data is displayed, surface a non-blocking dismissible notice without blanking the page.
   - **Empty:** If a section's enabled item list is empty (e.g., 0 enabled projects or skills), display a clean empty-state message (or hide optional sections per R2) rather than crashing.

**Acceptance Criteria:**
- **AC-3.1:** WHEN `/` loads with an empty cache THE SYSTEM SHALL issue exactly 1 `GET /api/portfolio` request and render content immediately upon response without any `2000ms` artificial timeout.
- **AC-3.2:** WHEN `/` loads with a cached entry younger than 10 minutes THE SYSTEM SHALL render portfolio content immediately from cache and revalidate in the background when older than 60 seconds.
- **AC-3.3:** WHEN `GET /api/portfolio` returns HTTP `500` and no cache exists THE SYSTEM SHALL render an error state with a functional `"Retry"` button that re-triggers the fetch.

---

### R4. Semantic Landmarks, Skip Link & Navigation

1. Render `<a href="#main-content" class="skip-link">Skip to content</a>` as the first interactive element inside `<body>` / App shell, hidden off-screen until `:focus-visible`.
2. Enforce semantic HTML5 landmarks:
   - Single `<header>` with `<nav aria-label="Primary navigation">`
   - Single `<main id="main-content" tabIndex={-1}>`
   - Each section uses `<section id="..." aria-labelledby="...">` with heading levels strictly ordered (`<h1>` for Hero name, `<h2>` for section headings, `<h3>` for cards/subsections).
   - Single `<footer id="footer">`.
3. Update `Navbar` so clicking a section link while on `/projects` or `/projects/:id` navigates to `/#<sectionId>` and scrolls smoothly to that section.
4. Keep responsive layout mobile-first with `dvh` sizing, safe-area insets, zero horizontal overflow across `360`, `390`, `768`, `1024`, `1440` widths, and `>= 44x44px` touch targets.

**Acceptance Criteria:**
- **AC-4.1:** WHEN a keyboard user presses `Tab` on initial load of `/` THE SYSTEM SHALL focus the `"Skip to content"` link first, and activating it SHALL move focus to `#main-content`.
- **AC-4.2:** WHEN an accessibility landmark/heading audit runs on `/` THE SYSTEM SHALL expose `<header>`, `<nav>`, `<main>`, `<section>` landmarks and a single `<h1>` without skipped heading levels.

---

### R5. SEO Metadata & Preview `noindex, nofollow` Protection

1. Update `client/index.html`:
   - Add `<meta name="robots" content="noindex, nofollow">` for V3 preview builds.
   - Add descriptive `<title>`, `<meta name="description">`, Open Graph (`og:title`, `og:description`, `og:type`), and `<meta name="theme-color">`.
   - Remove external Google Fonts `<link>` tags.
2. Add `X-Robots-Tag: noindex, nofollow` response header on V3 preview deployments in `vercel.json` (and via Express middleware in `api/index.js` controlled by `PREVIEW_NOINDEX !== "false"`).
3. Document exact launch checklist steps in `specs/09-verification.md` (and below) for removing `noindex` at launch:
   - Remove `<meta name="robots" content="noindex, nofollow">` from `client/index.html`.
   - Remove `X-Robots-Tag: noindex, nofollow` from `vercel.json` / set `PREVIEW_NOINDEX=false`.
   - Set production canonical URL and verify `robots.txt` allows indexing.

**Acceptance Criteria:**
- **AC-5.1:** WHEN requesting `/` or `/api/portfolio` on a V3 preview deployment THE SYSTEM SHALL include `<meta name="robots" content="noindex, nofollow">` in HTML and the `X-Robots-Tag: noindex, nofollow` HTTP header.

---

## 3. Task List

| Task ID | Summary | Owner | Dependencies |
|---|---|---|---|
| `SH-01` | Remove `three` & `lenis` from `client/package.json`; add preview `noindex, nofollow` meta + `X-Robots-Tag` header config | `layout-agent` | Spec approval |
| `SH-02` | Build `PortfolioContext` (`client/src/app/PortfolioContext.jsx`) with single fetch, SWR caching, loading/error/retry states | `layout-agent` | `DM-01`, `TH-04` |
| `SH-03` | Implement V3 React Router shell (`/`, `/projects`, `/projects/:id`, `/login`, `/admin`, `*`) with `React.lazy`, `Suspense`, and `ProtectedRoute` fix | `layout-agent` | `SH-01`, `SH-02` |
| `SH-04` | Implement ordered section shells (`hero`..`contact` + `footer`), semantic landmarks, skip link, and cross-route `Navbar` scrolling | `layout-agent` | `SH-03` |

---

## 4. Open Questions for Human Approval

1. **`skillIcons.jsx` Bundle Split:** `00-audit.md` noted `client/src/utils/skillIcons.jsx` uses wildcard imports (`import * as FaIcons`, `SiIcons`, etc. from `react-icons/*`), which pulls large icon packs into the initial bundle and threatens the `< 200 KB gzip` budget. Approve refactoring `skillIcons.jsx` to explicit icon imports (or lazy-loading) during Phase 2?
2. **Default `PREVIEW_NOINDEX` Behavior:** Confirm that `V3` should default to `noindex, nofollow` everywhere until the human explicitly removes it at launch per R5.
