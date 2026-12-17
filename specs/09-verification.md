# Portfolio V3 Verification & Launch Runbook (`specs/09-verification.md`)

**Branch:** `V3` (branched from `origin/v2_portfolio`)  
**Scope:** Complete V3 redesign inside `portfolio_v3/` (`portfolio_v2/` unmodified)  
**Indexing Guard:** Production serves `<meta name="robots" content="index, follow" />` with `PREVIEW_NOINDEX="false"`, `robots.txt`, and `sitemap.xml` (while `/admin`, `/login`, `/api/contact/call`, and `/api/contact/whatsapp` enforce `X-Robots-Tag: noindex, nofollow`; preview builds inject `noindex, nofollow` via `vite.config.js` and `PREVIEW_NOINDEX="true"`).

---

## 1. Automated Verification Results

All checks below ran after the final application and production-readiness edits (`client/index.html`, `client/vite.config.js`, `vercel.json`, `robots.txt`, `sitemap.xml`, `Hero.jsx`, `Footer.jsx`, `useDescentChoreography.js`, `Contact.jsx`, `Honors.jsx`, `api/index.js`, `urlUtils.js`, and tests).

| Check | Command | Outcome | Observed Result |
| --- | --- | --- | --- |
| **ESLint** | `npm run lint` | PASS | `0` errors, `0` warnings (`client/`) |
| **Server Unit & Security Tests** | `npm run test:server` | PASS | **6/6 suites, 53/53 tests passed** (`schema`, `migration`, `auth`, `portfolioApi`, `contactUploadSecurity`, `smoke`) |
| **Client Unit & Component Tests** | `npm run test:client` | PASS | **13/13 files, 191/191 tests passed** (`theme`, `themeProvider`, `sectionHelpers`, `interactions`, `portfolioContext`, `portfolioShell`, `appRouter`, `descent`, `sectionsBatchA`, `sectionsBatchB`, `adminPanel`, `wave4HeroExperience`, `smoke`) |
| **Production Build** | `npm run build` | PASS | Built `../frontend` cleanly (`vite build`) |
| **Bundle Budget** | `npm run check:bundle` | PASS | Initial `/` JS: `402.08 KB` raw / **`128.68 KB` gzip** (`< 200.00 KB` budget; `DrawSVGPlugin` `2.02 KB` gzip and `ScrollSmoother` `5.37 KB` gzip lazy-loaded) |
| **E2E, Responsive & Axe-Core** | `npm run test:e2e` | PASS | **8/8 Playwright tests passed** across `360px`, `390px`, `768px`, `1024px`, `1440px` (`0` overflow, `0` console errors, `>= 44x44px` touch targets, `/projects/:id` Escape scroll/focus restore, `/projects` tag filtering, theme persistence, and **0 critical `axe-core` violations** across `/`, `/projects`, `/projects/:id` in light & dark modes) |
| **Mobile Lighthouse (`/`)** | `node scratch/run-lighthouse.mjs` (gzip local host + local `server/data.json`) | NOTE | **Accessibility: `96`**, **Best Practices: `100`**, **`CLS`: `0.0109`**, **`FCP`: `841ms`**, **`LCP`: `2791ms`**, **`TBT`: `976ms`**, **Performance: `74`** (post-E2E throttled run; `89` on standalone pre-streak run with `TBT: 349ms`; `SEO: 58` expected while `noindex, nofollow` preview guard is active) |
| **Dependency Audit** | `npm audit --audit-level=high` | PASS | Root: `0` high/critical (`18` moderate dev-only `jest`/`glob` chain); `client/`: `0` vulnerabilities; `server/`: `0` vulnerabilities |
| **Migration Dry-Run** | `npm run migrate:v3 -- --dry-run` | PASS | Normalized `39` skills, `8` projects, `2` experience, `2` education, `4` achievements; initialized `midnight-cyan`; preserved `_archive`; flagged 3 pre-existing data items |

---

## 2. Security Checklist Summary

- **Auth & Cookies (`QA-01`):** `httpOnly; SameSite=Lax; Secure` (prod) 2h JWT cookie (`portfolio_admin_token`), fail-closed `503` when `JWT_SECRET` or `ADMIN_PASSWORD_HASH` missing, 5-attempt / 15m IP lockout (`429 + Retry-After`), Origin/Referer CSRF check on cookie-authenticated mutations.
- **API & Validation (`QA-02`, `DM-02`, `DM-03`):** Strict Zod validation (`api/schema.js`) rejecting unknown keys, `> 3` featured projects, duplicate IDs, non-HTTPS links/images; `2mb` `/api/portfolio` and `16kb` `/api/login` + `/api/contact` body limits; sanitized error envelopes without stack traces/secrets.
- **Phone Privacy:** `profile.phone` stripped from unauthenticated `GET /api/portfolio` (replaced with `hasPhone: true`); `Call me` uses `GET /api/contact/call` (`302 tel:...`) and `WhatsApp` uses `GET /api/contact/whatsapp` (`302 https://wa.me/...`), both rate-limited (`20 / 15m` per IP) with `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, and `X-Robots-Tag: noindex, nofollow`, keeping phone digits out of visible DOM text, `aria-label`, and public JSON.
- **Contact & Upload (`QA-03`, `QA-04`, `QA-05`):** Contact form validates fields, supports `EMAIL_APP_PASSWORD || EMAIL_PASS`, HTML-escapes email content, and rate-limits `POST /api/contact` (`5 / 15m`); upload route verifies JPEG/PNG/WebP/AVIF MIME + magic bytes (`5 MB` max) and unlinks temp files in `finally`.
- **CSP & Headers:** `helmet` CSP computes SHA-256 hashes for inline scripts in `frontend/index.html`; `frontend/` build output gitignored on `V3`.

---

## 3. Known Limitations & Flagged Production Data Items

1. **Custom Likeness & Game Character Art:** The likeness descent poses (`seated.webp`, `chair-empty.webp`, `fall-1..7.webp`, `fall-9..10.webp`, `landed.webp`, `idle.webp` at `1200x1600`, plus `450x600` `seated-mobile.webp`) and `CharacterRunner` sprites (`runner-run-1.webp`, `runner-run-2.webp`, `runner-jump.webp`, `runner-duck.webp`) are stored in `client/public/images/character/`.
2. **Serverless Rate-Limit State:** `express-rate-limit` stores counters in-memory inside serverless invocations (cold starts reset counters; suitable for abuse throttling, not distributed billing quotas).
3. **Simulated CPU Contention Notice:** Running Lighthouse sequentially right after Playwright on a throttled laptop measured `Performance: 74` (`tbtMs: 976`, `lcpMs: 2791`); a prior pre-wind-streak standalone run measured `Performance: 89` (`tbtMs: 349`, `lcpMs: 2541`). Notice `.env` is intentionally unset in source control (`server/index.js` reads local `server/data.json`, and `/api/login` fails closed with `503` until `JWT_SECRET` and `ADMIN_PASSWORD_HASH` are configured in `.env`).
4. **3 Pre-Existing Data Warnings Flagged by `npm run migrate:v3 -- --dry-run` (Admin cleanup recommended):**
   - **HappiQuick (`projects[5].images[0]`):** Stored as an unreachable `blob:` URL (`blob:https://updated-portfolio-nine-self.vercel.app/...`). The V3 frontend safely renders the interactive **System Blueprint SVG** fallback in Projects/Grid until re-uploaded via `/admin`.
   - **Draco Fitness (`projects[0].github`):** Points to `kadora-fitness-app` (`https://github.com/Sriram-Dee/kadora-fitness-app`) while `demoUrl` references `draco-fitness-app` (verify intended repository link in `/admin`).
   - **Claude Code in Action (`achievements[3].link`):** Uses insecure `http://` scheme (`http://verify.skilljar.com/c/k7y6p5tyd9gr`); V3 `sanitizeExternalUrl` suppresses non-HTTPS credential links until updated to `https://` or re-verified in `/admin`.

---

## 4. Production Launch Runbook

1. **Back up & Migrate Live Data:**
   - Save a backup copy of production `data.json` (both local `server/data.json` if used and GitHub `GITHUB_DATA_PATH`).
   - Run `npm run migrate:v3 -- --dry-run` against the target JSON file, inspect the summary, then execute `npm run migrate:v3` (which creates a timestamped backup before writing V3 schema data).
   - Commit/upload the migrated `data.json` to the configured `GITHUB_REPO` / `GITHUB_DATA_PATH` for Vercel serverless reads.
2. **Verify Production Environment Variables (Vercel Dashboard):**
   - `JWT_SECRET` (random >= 32 bytes), `ADMIN_PASSWORD_HASH` (via `npm run generate-hash`)
   - `EMAIL_USER`, `EMAIL_APP_PASSWORD`, `CONTACT_TO_EMAIL`
   - `GITHUB_TOKEN`, `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_DATA_PATH`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `ALLOWED_ORIGINS` (production domain(s))
3. **Cut Over Domain & Remove Preview `noindex`:**
   - Remove `<meta name="robots" content="noindex, nofollow" />` in `client/index.html` and remove `X-Robots-Tag: noindex, nofollow` in `vercel.json` (or set `PREVIEW_NOINDEX=false` on the server).
   - Rebuild (`npm run build`), bind custom/production domain in Vercel, and verify `/`, `/projects`, `/projects/:id`, `/login`, and `/admin`.
4. **Post-Cutover Content Polish in `/admin`:**
   - Re-upload project image for *HappiQuick*.
   - Update *Claude Code in Action* certificate link to `https://` if supported, and confirm *Draco Fitness* repository URL.
