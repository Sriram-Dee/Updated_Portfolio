# Specification: Security, Performance, Accessibility & Test Plan (`specs/07-quality.md`)

> **Owners:** `security-reviewer` (audit & gate), `perf-a11y-reviewer` (budget & a11y gate), `qa-agent` (test suites), with implementation tasks owned by `data-agent`, `layout-agent`, `content-agent`, and `theme-agent`.
> **Dependencies:** `specs/00-audit.md`, `specs/01-data-model.md`, `specs/02-theme.md`, `specs/03-app-shell.md`, `specs/04-descent.md`, `specs/05-sections.md`, `specs/06-interactions.md`

---

## 1. Security Audit Findings & Hardening Plan

Based on `specs/00-audit.md` §5 and direct inspection of `api/index.js`, `server/index.js`, and `client/`, the following vulnerabilities must be resolved before V3 merges:

| ID | Audit Finding (from `00-audit.md`) | Severity | Hardening Requirement |
|---|---|---|---|
| `SEC-01` | `api/index.js` falls back to `"dev-secret-change-in-production"` when `JWT_SECRET` is unset, and accepts password `"admin"` when `ADMIN_PASSWORD_HASH` is unset. Missing `npm run generate-hash` script referenced in `.env.example`. | **Critical** | Remove both hardcoded fallbacks in production; fail closed (`500`/`503`) if `JWT_SECRET` or `ADMIN_PASSWORD_HASH` is missing; add `server/generate-hash.js` + root `"generate-hash"` script. |
| `SEC-02` | `POST /api/login` has no rate limiting or lockout; 7-day JWT is stored in `localStorage` (`Login.jsx`), readable by any script. | **High** | Rate-limit & lock out repeated failed logins (`429` + `Retry-After`); shorten JWT lifetime (e.g., `2h`); propose `httpOnly; Secure; SameSite=Lax` cookie auth (see `R-QA-02`). |
| `SEC-03` | `ProtectedRoute.jsx` renders child route (`<Admin />`) before async `POST /api/verify-token` finishes. | **Medium** | Block rendering `<Admin />` behind a loading state until server verification succeeds; redirect immediately on missing/invalid session. |
| `SEC-04` | `POST /api/portfolio` writes unvalidated `req.body` directly to storage (`10mb` JSON limit, no schema validation, allows unknown fields). | **High** | Validate full body with strict Zod schema (`z.object(...).strict()`), rejecting unknown fields (`400`) and reducing JSON body limit (`2mb`). |
| `SEC-05` | `POST /api/contact` has no rate limit, no honeypot, no length limits, interpolates raw `name`/`email`/`message` into HTML email body, and puts raw `name` into email `subject` (HTML & header injection). | **High** | Add Zod length limits, per-IP rate limit, honeypot field, HTML entity escaping for body, and CR/LF stripping for headers. |
| `SEC-06` | `POST /api/upload` uses `multiparty` with no size limit, no MIME/extension allowlist (`resource_type: "auto"` allows SVG/arbitrary files), no temp-file cleanup, and unguarded `await` inside callback. | **High** | Restrict to JPEG, PNG, WebP, AVIF (`resource_type: "image"`, reject `.svg`), enforce `<= 5 MB` limit, wrap in `try/catch/finally` deleting temp file, fix `Admin.jsx` `onFileSelect` bug and prevent `blob:` persistence. |
| `SEC-07` | No `helmet` CSP/security headers, permissive `cors()` in `server/index.js` and none in `api/index.js`, no `Cache-Control` on `GET /api/portfolio`, `profile.phone` returned publicly. | **Medium** | Add `helmet` (CSP, `nosniff`, `Referrer-Policy`, `frame-ancestors 'none'`), strict `CORS_ALLOWED_ORIGINS` allowlist, `Cache-Control` headers, and phone privacy enforcement. |
| `SEC-08` | No `noindex, nofollow` or `X-Robots-Tag`, `http://` link in `server/data.json`, missing `noopener,noreferrer` in `Achievements.jsx` & `Admin.jsx`, `EMAIL_PASS` vs `EMAIL_APP_PASSWORD` mismatch, `.env` missing from `.gitignore`. | **Medium** | Add `<meta name="robots" content="noindex, nofollow">` + `X-Robots-Tag` header; validate URLs (`https:` only for links) & add `rel="noopener noreferrer"`; accept `EMAIL_APP_PASSWORD || EMAIL_PASS`; add `.env` to `.gitignore`; run `npm audit` & secret scan. |

---

## 2. Numbered Requirements & Acceptance Criteria

### Part A: Security Requirements (`R-QA-01` .. `R-QA-07`)

#### R-QA-01: Authentication, Secrets & Hash Generation
`api/index.js` shall verify admin passwords exclusively against a bcrypt hash (`ADMIN_PASSWORD_HASH`) and sign tokens with a mandatory environment-provided `JWT_SECRET`, with zero hardcoded production defaults.

- **AC-QA-01.1:** WHEN `NODE_ENV === "production"` and `JWT_SECRET` or `ADMIN_PASSWORD_HASH` is unset or empty THE SYSTEM SHALL refuse authentication requests (returning HTTP `500`/`503` without leaking configuration details) and SHALL NEVER accept `"admin"` or `"dev-secret-change-in-production"`.
- **AC-QA-01.2:** WHEN `POST /api/login` receives a password matching `ADMIN_PASSWORD_HASH` via `bcrypt.compare` THE SYSTEM SHALL issue a short-lived signed JWT (`expiresIn <= "2h"`); WHEN the password does not match THE SYSTEM SHALL return HTTP `401`.
- **AC-QA-01.3:** WHEN an operator runs `npm run generate-hash <password>` THE SYSTEM SHALL execute `server/generate-hash.js` and print a valid bcrypt hash (`$2a$`/`$2b$`, cost `>= 10`) without storing secrets in the repository.

#### R-QA-02: Login Rate Limiting & Cookie Session Proposal
`POST /api/login` shall enforce per-IP rate limiting and temporary lockout, and session delivery shall use short-lived tokens with an `httpOnly` cookie option proposed for human approval.

- **AC-QA-02.1:** WHEN a client IP exceeds 5 failed `POST /api/login` attempts within a 15-minute window THE SYSTEM SHALL reject subsequent login attempts from that IP for the lockout window with HTTP `429` and a `Retry-After` header.
- **AC-QA-02.2:** WHEN `POST /api/login` succeeds (under the approved cookie mode) THE SYSTEM SHALL set an `httpOnly`, `SameSite=Lax` (or `Strict`), `Secure` (in production HTTPS) cookie carrying the short-lived JWT, verify origin/CORS on state-changing routes, and clear the cookie on `POST /api/logout`.
- **AC-QA-02.3:** WHEN an unauthenticated user navigates to `/admin` THE SYSTEM SHALL keep `ProtectedRoute` in a loading state until `POST /api/verify-token` resolves `{ valid: true }`, rendering zero admin UI before verification and redirecting to `/login` on `401`.

#### R-QA-03: Strict Server Validation & Error Hygiene
All write endpoints (`POST /api/portfolio`, `POST /api/contact`) shall validate request bodies server-side with Zod, reject unknown fields, enforce body limits, and return sanitized errors without stack traces.

- **AC-QA-03.1:** WHEN `POST /api/portfolio` receives a payload with missing required fields, invalid types, > 3 featured projects, unsafe URLs, or unknown top-level/nested keys THE SYSTEM SHALL reject the request with HTTP `400` and a structured validation message without modifying storage.
- **AC-QA-03.2:** WHEN `express.json()` parses API payloads THE SYSTEM SHALL enforce a maximum body limit of `2mb` (rejecting oversized payloads with HTTP `413`).
- **AC-QA-03.3:** WHEN any API endpoint encounters an unexpected internal error THE SYSTEM SHALL log full details server-side only and return a generic JSON error (`{ error: "..." }`) containing zero stack traces, file paths, or secret values.

#### R-QA-04: Contact Form Hardening
`POST /api/contact` shall prevent spam, HTML injection, and email header injection.

- **AC-QA-04.1:** WHEN `POST /api/contact` receives a non-empty honeypot field (`website` / `company`) THE SYSTEM SHALL silently reject email dispatch without invoking Nodemailer (returning HTTP `200` or `400` per anti-bot convention) and log zero sensitive data.
- **AC-QA-04.2:** WHEN a single IP exceeds 5 `POST /api/contact` submissions within 15 minutes THE SYSTEM SHALL respond with HTTP `429`.
- **AC-QA-04.3:** WHEN `POST /api/contact` formats the Nodemailer message THE SYSTEM SHALL validate field lengths (`name <= 100`, `email <= 254`, `message <= 5000`), escape HTML characters (`&`, `<`, `>`, `"`, `'`) in `name`, `email`, and `message`, and strip `\r`/`\n` from `name` and `email` used in email headers/subject.
- **AC-QA-04.4:** WHEN reading Nodemailer credentials THE SYSTEM SHALL read `EMAIL_APP_PASSWORD || EMAIL_PASS` so `.env.example` and runtime code match.

#### R-QA-05: Image Upload Hardening (`POST /api/upload`)
`POST /api/upload` shall allow only safe raster image formats, enforce size limits, handle failures safely, and delete temporary files.

- **AC-QA-05.1:** WHEN `POST /api/upload` receives a file whose MIME type or extension is not in `{ image/jpeg, image/png, image/webp, image/avif }` (including any `.svg` / `image/svg+xml`) THE SYSTEM SHALL reject the upload with HTTP `400` and delete any temporary file created by `multiparty`.
- **AC-QA-05.2:** WHEN `POST /api/upload` receives a file larger than `5 MB` THE SYSTEM SHALL reject it with HTTP `413` (or `400`) and clean up the temporary file.
- **AC-QA-05.3:** WHEN `cloudinary.uploader.upload` succeeds or fails inside `POST /api/upload` THE SYSTEM SHALL execute inside `try/catch/finally`, upload with `resource_type: "image"`, unlink the temp file in `finally`, and return HTTP `502`/`500` JSON on Cloudinary failure without an unhandled promise rejection.

#### R-QA-06: Security Headers, CORS, Caching & Preview No-Index
The API and deployed preview shall enforce strict security headers, CORS allowlisting, cache headers, and search-engine `noindex, nofollow`.

- **AC-QA-06.1:** WHEN any API response is sent THE SYSTEM SHALL include `helmet` headers (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY` / `frame-ancestors 'none'`).
- **AC-QA-06.2:** WHEN a cross-origin request arrives from an origin not in `CORS_ALLOWED_ORIGINS` (defaulting to local Vite origin in dev) THE SYSTEM SHALL block CORS headers for that origin.
- **AC-QA-06.3:** WHEN `GET /api/portfolio` succeeds THE SYSTEM SHALL return `Cache-Control: public, max-age=60, stale-while-revalidate=300` (or `no-store` when requested by authenticated admin refresh) and omit any private fields restricted by policy.
- **AC-QA-06.4:** WHEN V3 preview pages or API responses are served THE SYSTEM SHALL include `<meta name="robots" content="noindex, nofollow" />` in `client/index.html` and `X-Robots-Tag: noindex, nofollow` HTTP header (via Express/Vercel config), with exact launch removal steps documented in `specs/09-verification.md`.

#### R-QA-07: Supply Chain, Env Hygiene & Client Bundle Secrecy
Repository hygiene, dependency security, and client bundle checks shall pass before PR creation.

- **AC-QA-07.1:** WHEN `.gitignore` is inspected THE SYSTEM SHALL exclude `.env`, `.env.*` (except `!.env.example`), and `server/data.json`, and `.env.example` SHALL document every required/optional environment variable.
- **AC-QA-07.2:** WHEN running `npm audit --audit-level=high` across root, `client/`, and `server/` and scanning git history/working tree on branch `V3` THE SYSTEM SHALL report zero high/critical vulnerabilities and zero leaked secrets.
- **AC-QA-07.3:** WHEN building the client production bundle THE SYSTEM SHALL route-split `/admin` and `/login` into separate lazy chunks and contain zero secrets or private server credentials in any client JS asset.

---

### Part B: Performance, Responsiveness & Accessibility (`R-QA-08` .. `R-QA-10`)

#### R-QA-08: Performance Budgets & Runtime Efficiency
The production mobile build on `/` shall meet strict Core Web Vitals, Lighthouse, and bundle-size budgets.

- **AC-QA-08.1:** WHEN running a production build of `client/` THE SYSTEM SHALL report an initial JS bundle (entry + `/` eager chunks, excluding lazy chunks for Flappy Rocket, `/projects`, `/projects/:id`, `/admin`, `/login`) strictly `< 200 KB` gzip, failing the merge check if exceeded.
- **AC-QA-08.2:** WHEN auditing `/` on mobile (throttled mid-range profile in Lighthouse) THE SYSTEM SHALL achieve `Performance >= 90`, `LCP < 2.5s`, `CLS < 0.1`, and `INP < 200ms`.
- **AC-QA-08.3:** WHEN building `client/` THE SYSTEM SHALL remove unused `three` and `lenis` dependencies, eliminate wildcard `import *` from `react-icons/*`, self-host subsetted Latin WOFF2 fonts (`@fontsource/archivo-black`, `@fontsource/instrument-sans`) with `font-display: swap` + preload for the two font files, and include both OFL license files.
- **AC-QA-08.4:** WHEN animations or loops execute THE SYSTEM SHALL animate only `transform` and `opacity`, clean up `will-change` and GSAP `ScrollTrigger` instances on unmount, perform zero per-frame React state updates, and pause off-screen (`IntersectionObserver`) or hidden-tab (`document.hidden`) loops.

#### R-QA-09: Responsive Layout & Touch Targets
Every route and section shall be mobile-first and free of horizontal overflow or undersized touch controls across all standard breakpoints.

- **AC-QA-09.1:** WHEN rendering `/`, `/projects`, and `/projects/:id` at viewport widths `360px`, `390px`, `768px`, `1024px`, and `1440px` THE SYSTEM SHALL produce zero horizontal overflow (`scrollWidth <= innerWidth`), use `dvh` and safe-area insets appropriately, and avoid fixed pixel heights on text containers.
- **AC-QA-09.2:** WHEN measuring interactive controls (buttons, links, skill/tag filters, phone hit target, Flappy Rocket Start/Restart, theme toggle, overlay close) THE SYSTEM SHALL ensure tap/click targets are at least `44x44` px on touch viewports.

#### R-QA-10: Accessibility Compliance
The application shall achieve Lighthouse Accessibility `>= 95` with zero critical `axe-core` violations.

- **AC-QA-10.1:** WHEN running `@axe-core/playwright` across `/`, `/projects`, and `/projects/:id` (in both light and dark modes) THE SYSTEM SHALL report `0` critical accessibility violations and achieve Lighthouse Accessibility `>= 95`.
- **AC-QA-10.2:** WHEN navigating via keyboard alone THE SYSTEM SHALL reach every interactive control (navigation, theme toggle, `PhoneOnCable`, project postcards, `/projects/:id` focus-trapped overlay with `Escape` close and focus return, `/projects` tag filters, contact form, and `FlappyRocket` Start/Restart/Space/ArrowUp) with visible focus indicators and without conveying information by color alone.
- **AC-QA-10.3:** WHEN `prefers-reduced-motion: reduce` is enabled THE SYSTEM SHALL display static character poses, keep `PhoneOnCable` still, skip scroll-driven/pinned animations, and disable shake/particles in `FlappyRocket`.

---

### Part C: Automated Test Plan (`R-QA-11` .. `R-QA-13`)

#### R-QA-11: Client Unit & Component Test Suite (Vitest + React Testing Library)
A Vitest + React Testing Library suite in `client/` shall verify section logic, theme contrast, interactions, and overlay routing/focus without a live backend.

- **AC-QA-11.1:** WHEN running `cd client && npm test` THE SYSTEM SHALL execute Vitest tests covering:
  1. Theme contrast utility verifying all 5 presets (`Midnight Cyan`, `Ember`, `Forest Mint`, `Violet Dusk`, `Slate Lime`) in both Light and Dark modes pass WCAG AA (`>= 4.5:1` body, `>= 3:1` large/UI) and admin contrast-warning detection.
  2. About dynamic `"N+ years"` calculation from `experience` start dates.
  3. Skills `{ name, enabled }` filtering and zero wildcard `react-icons` imports.
  4. Projects featured rule (`<= 3` featured, `sortOrder` backfill, `enabled` filtering, `project.name` rendering, safe `\n` and `•` rendering with zero `dangerouslySetInnerHTML`), `/projects` tag filter + pagination/windowing for `> 24` mocked projects.
  5. Experience dynamic stops calculation (newest first, missing `enabled` treated as `true`).
  6. Education (`settings.showEducation`) and Honors (`achievements` split by `type`, missing defaults to certification, archived `awards`/`certifications` ignored, `https:` `"Verify"` link check).
  7. Contact form validation, honeypot field presence, `aria-live` status updates, and phone privacy (digits never rendered in visible text).
  8. `PhoneOnCable` ref-based loop pause on `document.hidden` / off-screen / `prefers-reduced-motion`, touch outside phone not calling `preventDefault()`, and keyboard arrow/Enter nudge.
  9. `FlappyRocket` scoring (`+1` per gap), `localStorage` best-score persistence, `IntersectionObserver` / `document.hidden` pause, and `aria-live` status announcements.
  10. `ProtectedRoute` blocking render until async token verification resolves.

#### R-QA-12: Server API & Migration Test Suite (Jest + Supertest)
A Jest + Supertest suite in `server/` (or root) shall verify API contracts, security hardening, and data migration idempotency.

- **AC-QA-12.1:** WHEN running server tests (`npm test` in `server/` or root) THE SYSTEM SHALL verify against fixture data:
  1. Migration script `--dry-run` makes zero filesystem writes and outputs expected transformation summary + known-issue warnings (`HappiQuick` `blob:` URL, `Draco Fitness` repo mismatch, `http://` Skilljar URL).
  2. Migration real run creates a timestamped backup, migrates `profile.tagline`, `about`, `projects`, `skills`, `experience`, `achievements`, `themeV3`, archives `awards`/`certifications`/`other_portfolio` under `_archive`, and produces identical output when executed a second time (idempotent).
  3. `POST /api/login`: valid bcrypt login returns token/cookie (`200`), invalid returns `401`, missing `ADMIN_PASSWORD_HASH`/`JWT_SECRET` in production fails closed (`500`/`503`), and >5 failed attempts returns `429` with `Retry-After`.
  4. `POST /api/portfolio`: requires auth (`401`), valid V3 payload succeeds (`200`), unknown field or invalid schema/URL returns `400`.
  5. `POST /api/contact`: valid submission returns `200`, missing/oversized fields return `400`, honeypot bypasses email send, >5 requests return `429`, HTML characters are escaped and CR/LF stripped from headers.
  6. `POST /api/upload`: rejects `.svg` / non-image MIME (`400`), rejects `> 5 MB` (`413`/`400`), unlinks temp file on both success and mocked Cloudinary failure.
  7. Security headers (`helmet`, `X-Robots-Tag`, CORS allowlist) present on responses.

#### R-QA-13: End-to-End, Accessibility & Responsive Suite (Playwright + axe-core + Lighthouse)
A Playwright suite shall exercise the built application end-to-end across viewports and run automated accessibility and budget gates.

- **AC-QA-13.1:** WHEN running Playwright E2E tests against the preview/built server THE SYSTEM SHALL verify on mobile (`360px`, `390px`) and desktop (`768px`, `1024px`, `1440px`) viewports:
  1. Full scroll through all 9 sections (`#hero` through `<footer>`) with owner data rendered, zero console/page errors, zero horizontal overflow, and `>= 44x44` touch targets on key controls.
  2. Clicking a postcard opens `/projects/:id`, traps focus, closes on `Escape`, restores focus, and restores exact `scrollY`.
  3. Navigating to `/projects`, filtering by tag, and verifying Footer light/dark theme toggle persistence across reload.
  4. Contact form submission feedback and absence of raw phone digits in visible page text.
  5. `@axe-core/playwright` scan on `/`, `/projects`, and `/projects/:id` in both light and dark modes with `0` critical violations.
- **AC-QA-13.2:** WHEN running the verification gate (`specs/09-verification.md`) THE SYSTEM SHALL record passing results for `npm run lint`, unit/API/E2E tests, `npm run build`, initial JS bundle `< 200 KB` gzip, Lighthouse mobile `/` (`Performance >= 90`, `Accessibility >= 95`), `npm audit`, and secret scan.

---

## 3. Design Note

1. **Cookie Auth vs Bearer Token Compatibility (`R-QA-02`):**
   - Currently `Login.jsx` stores the 7-day JWT in `localStorage` and attaches `Authorization: Bearer <token>` on `axios`. Moving to an `httpOnly; SameSite=Lax; Secure` cookie (with `cors({ origin, credentials: true })` and `axios.defaults.withCredentials = true`) eliminates XSS token theft from `localStorage`.
   - Because Vercel rewrites `/api/(.*)` on the same domain, `SameSite=Lax` cookies work seamlessly in production and via Vite's `/api` proxy in local dev without cross-site cookie rejections. Note: per `AGENTS.md` §8, this cookie switch is proposed here for human approval before implementation.
2. **Serverless Rate Limiting:**
   - `express-rate-limit` (in-memory store) protects Express and warm Vercel serverless instances with zero extra infrastructure. Because Vercel cold starts reset instance memory, document this operational limit in `specs/09-verification.md` (and optionally plug in an external store later if needed).
3. **Bundle Budget Gate:**
   - Add a lightweight post-build Node check script (`scripts/check-bundle.mjs` or `npm run check:bundle`) inspecting `frontend/assets/*.js` referenced by `frontend/index.html` (`<script type="module" src="...">` + `<link rel="modulepreload">`), gzipping them with `zlib.gzipSync`, and failing non-zero if total initial JS exceeds `200 * 1024` bytes (`200 KB`).

---

## 4. Task List

| Task ID | Summary | Owner | Files Owned | Dependencies |
|---|---|---|---|---|
| `QA-01` | Harden auth & secrets (`JWT_SECRET`, `ADMIN_PASSWORD_HASH` fail-closed in prod, short-lived JWT + proposed httpOnly cookie, login rate limit, `server/generate-hash.js`) | `data-agent` | `api/index.js`, `server/generate-hash.js`, `package.json`, `.env.example` | `01-data-model` |
| `QA-02` | Add Zod validation (strict unknown-field rejection) to `POST /api/portfolio`, `2mb` JSON limit, safe error responses, and `Cache-Control` headers | `data-agent` | `api/index.js`, `api/schemas.js` | `01-data-model`, `QA-01` |
| `QA-03` | Harden `POST /api/contact` (Zod lengths, rate limit, honeypot, HTML escape, CR/LF strip, `EMAIL_APP_PASSWORD \|\| EMAIL_PASS`) | `data-agent` | `api/index.js` | `QA-02` |
| `QA-04` | Harden `POST /api/upload` (JPEG/PNG/WebP/AVIF allowlist, block SVG, 5 MB limit, `try/catch/finally` temp cleanup, `resource_type: "image"`) & fix `Admin.jsx` `onFileSelect` / `blob:` bug | `data-agent` | `api/index.js`, `client/src/pages/Admin.jsx` | `QA-01` |
| `QA-05` | Add `helmet` CSP/headers, strict CORS allowlist, `X-Robots-Tag` header (`vercel.json` / `api/index.js`), `.gitignore` update, and `client/index.html` `<meta name="robots" content="noindex, nofollow">` | `data-agent` (`api/`, `vercel.json`, `.gitignore`), `layout-agent` (`client/index.html`, `ProtectedRoute.jsx`) | `api/index.js`, `vercel.json`, `.gitignore`, `client/index.html`, `client/src/components/ProtectedRoute.jsx` | `QA-01`, `03-app-shell` |
| `QA-06` | Remove unused `three`/`lenis` packages, self-host Fontsource WOFF2 + OFL licenses, configure bundle-size check script (`< 200 KB` gzip) | `theme-agent` / `layout-agent` | `client/package.json`, `client/index.html`, `client/src/theme/*`, `scripts/check-bundle.mjs` | `02-theme`, `03-app-shell`, `SC-04` |
| `QA-07` | Set up Vitest + React Testing Library in `client/` and Jest + Supertest in `server/` + Playwright & `@axe-core/playwright` | `qa-agent` | `client/vitest.config.*`, `server/jest.config.*`, `tests/e2e/playwright.config.*`, `package.json` (test scripts) | `01-data-model`..`06-interactions` |
| `QA-08` | Write & run Server Jest + Supertest tests (migration dry/real/idempotent, Zod, auth & lockout, contact hardening, upload allowlist & cleanup, headers) | `qa-agent` | `tests/server/*.test.js` | `QA-01`..`QA-05`, `QA-07` |
| `QA-09` | Write & run Client Vitest + RTL tests (theme contrast all 5 presets, About years, Skills, Projects featured/`sortOrder`/overlay, Experience, Education/Honors, Contact, PhoneOnCable, FlappyRocket, ProtectedRoute) | `qa-agent` | `client/src/__tests__/*.test.jsx` | `SC-01`..`SC-11`, `IN-01`..`IN-05`, `QA-07` |
| `QA-10` | Write & run Playwright E2E + responsive (`360`..`1440`) + `@axe-core/playwright` suite | `qa-agent` | `tests/e2e/*.spec.js` | `QA-07`, `SC-01`..`SC-11`, `IN-01`..`IN-05` |
| `QA-11` | Execute Security Gate (`npm audit`, secret scan, checklist review) | `security-reviewer` | `specs/09-verification.md` (input) | `QA-01`..`QA-08` |
| `QA-12` | Execute Perf & A11y Gate (bundle `< 200 KB` gzip, Lighthouse mobile Perf `>= 90` / A11y `>= 95`, zero critical axe violations) | `perf-a11y-reviewer` | `specs/09-verification.md` (input) | `QA-06`, `QA-09`, `QA-10` |

---

## 5. Open Questions for Human Approval Gate

1. **HttpOnly Cookie Auth Approval (`AGENTS.md` §8):** Approve migrating admin auth from `localStorage` Bearer JWT to `httpOnly; SameSite=Lax; Secure` cookie (plus `POST /api/logout` and CORS `credentials: true`)? This protects against XSS token theft and works natively with Vercel same-origin `/api/*` and Vite's dev proxy.
2. **Phone Number in Public `GET /api/portfolio`:** `server/data.json` stores `profile.phone` (`+91 8667286277`), and `05-sections.md` requires a mobile-only `<a href="tel:...">Call me</a>` link without printing the digits in page text. Should `GET /api/portfolio` keep `profile.phone` so the mobile `tel:` link works client-side, or omit `profile.phone` from unauthenticated `GET /api/portfolio` and replace it with a server-side `GET /api/contact/call` redirect / omit `tel:` completely?
3. **Production `frontend/` Tracking in Git:** `00-audit.md` notes `client/vite.config.js` outputs to `../frontend`, which is currently tracked in git and not in `.gitignore`, while `vercel.json` runs `buildCommand` on deploy. Should `frontend/` be added to `.gitignore` on branch `V3` so build artifacts don't pollute commits?
4. **Canonical Email Password Variable:** `api/index.js` reads `EMAIL_PASS` while `.env.example` documents `EMAIL_APP_PASSWORD`. Confirm supporting `EMAIL_APP_PASSWORD || EMAIL_PASS` in code and standardizing on `EMAIL_APP_PASSWORD` in `.env.example` so existing Vercel env vars keep working without downtime.
