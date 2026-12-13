# Specification 01: Data Model, Migration, Validation, API & Admin Panel

> Status: Draft (Phase 1 — Awaiting Human Approval)  
> Scope: `server/`, `api/`, and admin panel code in `client/` (`data-agent` ownership)

---

## 1. Design Note

The V2 portfolio stores all data as a single JSON document (`server/data.json` locally or via GitHub Contents API in `api/index.js`). `specs/00-audit.md` identified several gaps:
- `getDefaultData()` in `api/index.js` omits `theme`, `languages`, `professional_skills`, `links`, `awards`, and `certifications`.
- `POST /api/portfolio` writes `req.body` directly without schema validation, unknown-field rejection, or URL scheme checks.
- `server/data.json` contains mixed-format `skills` (strings + `{ name, enabled }`), comma-separated `projects[].technologies`, missing `id`/`summary`/`featured`/`sortOrder`/`enabled` fields, and known data anomalies (`HappiQuick` `blob:` image, `Draco Fitness` repo mismatch, `Claude Code in Action` `http://` link).
- `Admin.jsx` has an `ImageUploader` prop bug in `ProfileTab` (`onFileSelect={onPreview}`), silently persists `blob:` URLs when `processUploads` fails, shares a single `newSkill` input state across skill categories, and lacks forms for V3 fields (`tagline`, `about`, `themeV3`, project `summary`/`featured`/`sortOrder`/tags, `settings.showEducation`/`showAchievements`).
- Auth uses a `7d` JWT in `localStorage` with hardcoded `"dev-secret-change-in-production"` and `"admin"` fallbacks, and `.env.example` documents `EMAIL_APP_PASSWORD` while `api/index.js` reads `EMAIL_PASS`.

V3 keeps the existing JSON/GitHub persistence model, upgrades the document to a strictly validated V3 schema with safe defaults, introduces an idempotent migration script (`--dry-run` + automatic backup), hardens API endpoints with Zod validation and rate limiting, and updates `Admin.jsx` without losing or deleting any existing owner data.

---

## 2. Numbered Requirements & Acceptance Criteria

### R1. V3 Portfolio JSON Schema

The portfolio JSON document shall conform to the following structure:

- **`profile`**:
  - `name` (`string`, required, 1–100 chars)
  - `title` (`string`, required, 1–120 chars)
  - `tagline` (`string`, required, 1–160 chars; default `"I build MERN apps and AI-assisted tools."`)
  - `email` (`string`, required, valid email, max 254 chars)
  - `phone` (`string`, optional, default `""`, max 30 chars)
  - `location` (`string`, optional, default `""`, max 120 chars)
  - `summary` (`string`, optional, preserved for compatibility, max 2000 chars)
  - `avatar` (`string`, `https:` URL or `""`, max 500 chars)
  - `github` (`string`, `https:` URL or `""`, max 500 chars)
  - `linkedin` (`string`, `https:` URL or `""`, max 500 chars)
  - `twitter` (`string`, `https:` URL or `""`, max 500 chars)
  - `website` (`string`, `https:` URL or `""`, max 500 chars)
- **`about`**:
  - `summary` (`string`, required, max 2000 chars)
  - `languages` (`string[]`, max 20 items, each 1–50 chars)
  - `professional_skills` (`string[]`, max 30 items, each 1–100 chars)
- **`links`**:
  - `website_1` (`string`, `https:` URL or `""`, max 500 chars)
  - `website_2` (`string`, `https:` URL or `""`, max 500 chars)
- **`skills`**:
  - `Record<string, Array<{ name: string, enabled: boolean }>>` (max 20 categories; max 50 entries per category; `name` 1–80 chars)
- **`projects`**:
  - Array (max 200 items) of objects:
    - `id` (`string`, required, 1–80 chars, unique)
    - `name` (`string`, required, 1–120 chars)
    - `summary` (`string`, required, 0–160 chars)
    - `description` (`string`, required, 0–10000 chars; preserves `\n` and `•` plain text)
    - `technologies` (`string[]`, max 30 items, each 1–50 chars)
    - `period` (`string`, optional, default `""`, max 80 chars)
    - `images` (`string[]`, max 20 items, each `https:` URL, max 500 chars)
    - `demoUrl` (`string`, `https:` URL or `""`, max 500 chars)
    - `github` (`string`, `https:` URL or `""`, max 500 chars)
    - `featured` (`boolean`, default `false`; at most 3 items in `projects` may have `featured: true`)
    - `sortOrder` (`integer`, `>= 0`)
    - `enabled` (`boolean`, default `true`)
- **`experience`**:
  - Array (max 50 items) of objects:
    - `id` (`string`, required, 1–80 chars, unique)
    - `role` (`string`, required, 1–120 chars)
    - `company` (`string`, required, 1–120 chars)
    - `location` (`string`, optional, default `""`, max 120 chars)
    - `period` (`string`, required, 1–80 chars)
    - `description` (`string`, optional, default `""`, max 5000 chars)
    - `technologies` (`string[]`, optional, default `[]`, max 30 items, each 1–50 chars)
    - `enabled` (`boolean`, default `true`)
- **`education`**:
  - Array (max 20 items) of objects:
    - `id` (`string`, required, 1–80 chars, unique)
    - `degree` (`string`, required, 1–160 chars)
    - `institution` (`string`, required, 1–160 chars)
    - `location` (`string`, optional, default `""`, max 120 chars)
    - `period` (`string`, required, 1–80 chars)
    - `grade` (`string`, optional, default `""`, max 40 chars)
    - `description` (`string`, optional, default `""`, max 2000 chars)
    - `logo` (`string`, `https:` URL or `""`, max 500 chars)
    - `enabled` (`boolean`, default `true`)
- **`achievements`**:
  - Array (max 100 items) of objects:
    - `id` (`string`, required, 1–80 chars, unique)
    - `name` (`string`, required, 1–160 chars)
    - `issuer` (`string`, required, 1–160 chars)
    - `date` (`string`, optional, default `""`, max 60 chars)
    - `link` (`string`, `https:` URL or `""`, max 500 chars; see Open Question 3 for legacy `http://`)
    - `image` (`string`, `https:` URL or `""`, max 500 chars)
    - `description` (`string`, optional, default `""`, max 2000 chars)
    - `type` (`"award" | "certification"`, default `"certification"`)
    - `enabled` (`boolean`, default `true`)
- **`themeV3`**:
  - `preset` (`"midnight-cyan" | "ember" | "forest-mint" | "violet-dusk" | "slate-lime" | "custom"`, default `"midnight-cyan"`)
  - `light`: `{ main: HexColor, secondary: HexColor, accent: HexColor, accentSecondary?: HexColor, accentTertiary?: HexColor }`
  - `dark`: `{ main: HexColor, secondary: HexColor, accent: HexColor, accentSecondary?: HexColor, accentTertiary?: HexColor }`
- **`theme`**:
  - Preserved legacy V2 theme object (`{ primary, secondary, accent, "accent-secondary"?, "accent-tertiary"?, "text-primary"?, "text-secondary"? }`) kept untouched as fallback.
- **`_archive`**:
  - Holds archived legacy fields without deletion:
    - `awards?: string[]`
    - `certifications?: string[]`
    - `profile?: { other_portfolio?: string }`
    - `links?: { other_portfolio?: string }`
- **`settings`**:
  - `showEducation` (`boolean`, default `true`)
  - `showAchievements` (`boolean`, default `true`)
  - `sections` (`{ hero?: boolean, about?: boolean, skills?: boolean, work?: boolean, experience?: boolean, education?: boolean, honors?: boolean, contact?: boolean }`, all defaulting to `true`)

**Acceptance Criteria:**
- **AC-1.1:** WHEN a valid V3 portfolio payload matching R1 is parsed by the shared Zod schema THE SYSTEM SHALL accept and return the typed V3 object without stripping any defined field.
- **AC-1.2:** WHEN `projects` contains more than 3 entries with `featured: true` THE SYSTEM SHALL fail schema validation with a descriptive error naming the 3-featured-project limit.

---

### R2. Safe Defaults in `getDefaultData()`

`getDefaultData()` in `api/index.js` shall return a complete V3-compliant document when initializing a missing `server/data.json` or GitHub file:
- `profile` including `tagline: "I build MERN apps and AI-assisted tools."`, `phone: ""`, `twitter: ""`, `website: ""`
- `about: { summary, languages: [], professional_skills: [] }`
- `links: { website_1: "", website_2: "" }`
- `skills` categories (`Frontend`, `Backend`, `Tools`) populated with `{ name, enabled: true }` objects
- `experience: []`, `projects: []`, `education: []`, `achievements: []`
- `themeV3` initialized to the `"midnight-cyan"` preset (with WCAG AA verified light and dark palettes from `specs/02-theme.md`) and preserved fallback `theme`
- `_archive: {}`
- `settings: { showEducation: true, showAchievements: true, sections: { hero: true, about: true, skills: true, work: true, experience: true, education: true, honors: true, contact: true } }`

**Acceptance Criteria:**
- **AC-2.1:** WHEN `server/data.json` does not exist and `getData()` initializes storage via `getDefaultData()` THE SYSTEM SHALL produce a JSON document that passes the V3 Zod schema without errors.

---

### R3. Zod Server-Side Validation Rules

A shared Zod schema (e.g., `api/schema.js`) shall validate all writes on `POST /api/portfolio`:
1. Reject unknown properties at the root and on every nested object (`.strict()`).
2. Enforce string max lengths and array bounds defined in R1.
3. Validate URL fields (`avatar`, `github`, `linkedin`, `twitter`, `website`, `website_1`, `website_2`, `projects[].images[]`, `projects[].demoUrl`, `projects[].github`, `education[].logo`, `achievements[].link`, `achievements[].image`) using `new URL()` allowing only `https:` (and `mailto:` / `tel:` only on dedicated contact URI helpers if used; explicitly rejecting `blob:`, `javascript:`, `data:`, and `http:` on active fields).
4. Validate hex color fields (`/^#[0-9A-Fa-f]{6}$/`).
5. Enforce uniqueness of `id` within `projects`, `experience`, `education`, and `achievements`.
6. Enforce `<= 3` projects with `featured: true`.
7. Limit `POST /api/portfolio` JSON payload size to `2mb` (`16kb` on `/api/login` and `/api/contact`).

**Acceptance Criteria:**
- **AC-3.1:** WHEN an authenticated request sends `POST /api/portfolio` containing an unknown field (e.g., `{ extraField: true }`) THE SYSTEM SHALL return HTTP `400` with validation error details and SHALL NOT modify stored data.
- **AC-3.2:** WHEN an authenticated request sends `POST /api/portfolio` containing a `blob:`, `javascript:`, or `data:` URL in any image or link field THE SYSTEM SHALL return HTTP `400` and reject the write.
- **AC-3.3:** WHEN an authenticated request sends valid V3 data within all constraints THE SYSTEM SHALL persist the data and return HTTP `200`.

---

### R4. Idempotent Migration Script

Create a CLI migration script (e.g., `server/migrate-v3.js` with npm script `"migrate:v3"`):
- Supports `--dry-run` (computes transformed output, prints summary + flagged issues, writes zero files), `--input <path>` (defaults to `server/data.json`), and `--backup-dir <path>`.
- Before modifying `--input` in a real run, automatically writes a timestamped backup copy (`<filename>.v2.backup.<timestamp>.json`).
- Applies these deterministic, idempotent transformations:
  1. Adds `profile.tagline` (`"I build MERN apps and AI-assisted tools."`) if missing.
  2. Builds `about` from `profile.summary`, `languages`, and `professional_skills` if missing.
  3. Converts every `skills[category]` string item into `{ name, enabled: true }`; preserves existing `{ name, enabled }` objects.
  4. Normalizes each project: generates deterministic `id` (slugified `name`, deduplicated if needed) if missing; sets `summary` to the first 160 characters of `description` (trimmed without cutting mid-SURROGATE) if missing; splits comma-separated `technologies` string into trimmed `string[]`; sets `featured: false` if missing; sets `sortOrder: index` if missing; sets `enabled: true` if missing.
  5. Normalizes `experience`: adds deterministic `id` if missing, `enabled: true` if missing, `technologies: []` if missing.
  6. Normalizes `education`: ensures `id` exists and sets `enabled: true` if missing.
  7. Normalizes `achievements`: adds deterministic `id` if missing, sets `type: "certification"` if missing, sets `enabled: true` if missing.
  8. Adds `themeV3` defaulting to `"midnight-cyan"` preset (with WCAG AA verified light and dark colors from `specs/02-theme.md`) if missing, while leaving `theme` untouched.
  9. Archives `awards`, `certifications`, `profile.other_portfolio`, and `links.other_portfolio` under `_archive` if not already archived, and removes those archived keys from their V2 locations.
  10. Initializes `settings.showEducation` (`true`), `settings.showAchievements` (`true`), and `settings.sections` (migrating legacy `sections.projects` to `sections.work` if present).
- Flags known data issues in a clear report without silently altering them:
  - `HappiQuick` (`projects[5].images[0]`): `blob:` image URL that cannot load for visitors (needs re-upload in Admin).
  - `Draco Fitness` (`projects[0]`): `github` (`https://github.com/Sriram-Dee/kadora-fitness-app`) differs from `demoUrl` / pinned repo name (`draco-fitness-app`).
  - `Claude Code in Action` (`achievements[3].link`): uses `http://verify.skilljar.com/c/k7y6p5tyd9gr` (`http://` scheme instead of `https://`).

**Acceptance Criteria:**
- **AC-4.1:** WHEN the migration script runs with `--dry-run` against a V2 fixture THE SYSTEM SHALL log the planned transformations and all 3 flagged data issues without modifying the input file or creating a backup.
- **AC-4.2:** WHEN the migration script runs without `--dry-run` against a V2 fixture THE SYSTEM SHALL write a timestamped backup file first, migrate the target file to V3, preserve archived fields under `_archive`, and leave legacy `theme` unchanged.
- **AC-4.3:** WHEN the migration script runs a second time on an already migrated V3 file THE SYSTEM SHALL produce byte-for-byte identical V3 data (idempotent) without creating duplicate IDs or overwriting existing `tagline`, `about`, `themeV3`, or `_archive`.

---

### R5. API Endpoints, Auth Proposal & Environment Compatibility

Update `api/index.js` and `.env.example`:
1. **Authentication hardening (Cookie vs Bearer proposal — see Open Question 1):**
   - Remove hardcoded `"admin"` password fallback and `"dev-secret-change-in-production"` JWT fallback in production (`NODE_ENV === "production"` fails closed with HTTP `503` if `ADMIN_PASSWORD_HASH` or `JWT_SECRET` is missing).
   - Rate-limit `POST /api/login` (e.g., max 5 failed attempts per IP per 15 minutes, returning HTTP `429` with `Retry-After`).
   - Short-lived JWT (`expiresIn: "2h"` instead of `"7d"`).
   - **Proposed auth transport (for human approval):** Issue the JWT in an `httpOnly`, `SameSite=Lax`, `Secure` (when HTTPS/production) cookie (`portfolio_admin_token`) on `POST /api/login`, add `POST /api/logout` to clear the cookie, enforce Origin/Referer validation on cookie-authenticated writes, and configure Axios `withCredentials: true` so client JS never reads the token from `localStorage`.
2. **`GET /api/portfolio`:**
   - Return `Cache-Control: public, max-age=60, stale-while-revalidate=300` for unauthenticated public reads (and `Cache-Control: no-store` when `?fresh=1` or authenticated admin request).
   - **Privacy handling (`profile.phone`):** Strip `profile.phone` from unauthenticated `GET /api/portfolio` responses (or apply approved strategy from Open Question 2) while returning full `profile.phone` for authenticated admin reads.
3. **`POST /api/portfolio`:**
   - Require `authMiddleware` + R3 Zod validation.
4. **`POST /api/upload`:**
   - Require `authMiddleware`.
   - Configure `multiparty.Form({ maxFilesSize: 5 * 1024 * 1024 })` (5 MB limit).
   - Allow only MIME types `image/jpeg`, `image/png`, `image/webp`, `image/avif` and matching extensions; explicitly reject `image/svg+xml` and non-image files with HTTP `400`.
   - Wrap `cloudinary.uploader.upload` (with `resource_type: "image"`, `folder: "portfolio"`, `quality: "auto:good"`, `fetch_format: "auto"`) in `try/catch/finally` inside `form.parse` so failed uploads return HTTP `500` without hanging and temporary files (`file.path`) are always deleted via `fs.unlink`.
5. **`POST /api/contact`:**
   - Validate with Zod: `name` (1–100 chars), `email` (valid email, max 254 chars), `message` (1–2000 chars), optional honeypot field `website` (`string`, max 200 chars).
   - If honeypot `website` is non-empty, return HTTP `200` `{ success: true }` immediately without sending email.
   - Rate-limit per IP (e.g., max 5 requests per 15 minutes, returning HTTP `429`).
   - HTML-escape `&`, `<`, `>`, `"`, `'` on `name`, `email`, and `message` before inserting into HTML email body, strip `\r` and `\n` from `subject`, and place no raw user input in email headers.
   - Support `const emailPass = EMAIL_PASS || EMAIL_APP_PASSWORD;` so both existing `.env.example` (`EMAIL_APP_PASSWORD`) and `api/index.js` (`EMAIL_PASS`) work seamlessly; document both or unify in `.env.example`.
6. **Errors:**
   - Never return stack traces or raw internal error messages in API JSON responses; log details server-side only.

**Acceptance Criteria:**
- **AC-5.1:** WHEN `POST /api/login` receives more than 5 invalid attempts from the same IP within 15 minutes THE SYSTEM SHALL respond with HTTP `429` without verifying passwords during lockout.
- **AC-5.2:** WHEN `POST /api/upload` receives an `.svg` file or a file exceeding 5 MB THE SYSTEM SHALL reject it with HTTP `400` (or `413`) and clean up any temporary file.
- **AC-5.3:** WHEN `POST /api/contact` receives HTML tags in `name` or `message`, or a non-empty honeypot `website` field THE SYSTEM SHALL escape all HTML entities before rendering email markup and silently skip sending email when the honeypot is populated.
- **AC-5.4:** WHEN `EMAIL_APP_PASSWORD` is set without `EMAIL_PASS` THE SYSTEM SHALL initialize the Nodemailer transporter using `EMAIL_APP_PASSWORD`.

---

### R6. Admin Panel UI Requirements (`client/src/pages/Admin.jsx`)

Update `Admin.jsx` to support all V3 fields and resolve existing upload/form bugs:
1. **`ProfileTab` & `About` inputs:**
   - Fix `ImageUploader` bug: pass `onFileSelect={onFileSelect}` instead of `onFileSelect={onPreview}`.
   - Add inputs for `profile.tagline`, `profile.phone`, `about.summary`, `about.languages` (tag list), `about.professional_skills` (tag list), `links.website_1`, and `links.website_2`.
2. **`ThemeTab`:**
   - Add preset picker for all 5 presets (`Midnight Cyan`, `Ember`, `Forest Mint`, `Violet Dusk`, `Slate Lime`).
   - Add 6 color pickers (`light.main`, `light.secondary`, `light.accent`, `dark.main`, `dark.secondary`, `dark.accent`) plus optional `accentSecondary` and `accentTertiary`.
   - Render a live dual-mode preview (Light and Dark sample cards side-by-side).
   - Display real-time WCAG AA contrast warnings whenever any pair fails 4.5:1 (referencing `specs/02-theme.md`).
3. **`ProjectsTab`:**
   - Add `summary` input with 160-character counter, `period` input, `technologies` tag-array editor (add/remove chips), `enabled` toggle, `featured` toggle (max 3 featured; trying to enable a 4th shows a clear error toast/message and prevents toggling), and drag-to-reorder `sortOrder` (plus accessible Move Up / Move Down buttons).
   - Add `rel="noopener noreferrer"` to external `target="_blank"` preview links.
4. **`SkillsTab`:**
   - Use per-category input state instead of a single shared `newSkill` state.
5. **`EducationTab` & `AchievementsTab`:**
   - Add `location`, `grade`, and `enabled` toggle to `EducationTab`.
   - Add `type` (`"award" | "certification"`) selector and `enabled` toggle to `AchievementsTab`, plus an inline warning if `link` uses `http://`.
6. **`SettingsTab`:**
   - Expose toggles for `settings.showEducation`, `settings.showAchievements`, and `settings.sections` (`hero`, `about`, `skills`, `work`, `experience`, `education`, `honors`, `contact`).
7. **Upload Error Handling (`processUploads` / `handleSave`):**
   - If any `POST /api/upload` request fails during `processUploads`, throw/abort `handleSave`, show a clear error toast, and **never** persist a `blob:` URL to `POST /api/portfolio`.

**Acceptance Criteria:**
- **AC-6.1:** WHEN an admin selects a new avatar image in `ProfileTab` and clicks Save THE SYSTEM SHALL queue the file in `pendingUploads`, upload it via `POST /api/upload`, and save the returned `https:` Cloudinary URL instead of a `blob:` URL.
- **AC-6.2:** WHEN an image upload fails during `handleSave` THE SYSTEM SHALL abort the `POST /api/portfolio` request and keep the form dirty so no `blob:` URL is saved.
- **AC-6.3:** WHEN an admin attempts to mark a 4th project as `featured` THE SYSTEM SHALL block the change and display a message stating that at most 3 projects may be featured.
- **AC-6.4:** WHEN an admin drags a project card to a new position in `ProjectsTab` THE SYSTEM SHALL update `sortOrder` indices sequentially starting at `0`.

---

## 3. Task List

| Task ID | Summary | Owner | Dependencies |
|---|---|---|---|
| `DM-01` | Create shared V3 Zod schema (`api/schema.js`) + unit tests for R1/R3 | `data-agent` | Spec approval |
| `DM-02` | Update `getDefaultData()` and `GET/POST /api/portfolio` in `api/index.js` (Zod validation, cache headers, phone privacy) | `data-agent` | `DM-01` |
| `DM-03` | Harden `POST /api/login`, `POST /api/upload`, `POST /api/contact`, `EMAIL_PASS`/`EMAIL_APP_PASSWORD`, `.env.example` | `data-agent` | `DM-01` |
| `DM-04` | Write idempotent migration script (`server/migrate-v3.js`) with `--dry-run`, backup, and issue flagging + fixture tests | `data-agent` | `DM-01` |
| `DM-05` | Update `Admin.jsx`, `Login.jsx`, `ProtectedRoute.jsx` (fix upload bugs, add V3 forms, theme studio, featured/drag-sort, cookie auth if approved) | `data-agent` | `DM-02`, `DM-03`, `TH-01` |

---

## 4. Open Questions for Human Approval

1. **Auth Transport (Cookie vs Bearer):** Should V3 migrate admin auth from `localStorage` Bearer JWT to an `httpOnly`, `Secure` (in production), `SameSite=Lax` cookie (`POST /api/login` sets cookie, `POST /api/logout` clears it, Axios uses `withCredentials: true`, short-lived 2h token)?
2. **Phone Privacy vs Mobile Tap-to-Call:** `AGENTS.md` §5 states "Show the phone only as a tap-to-call link on mobile, and do not print the number in the page text", while `00-audit.md` flags `GET /api/portfolio` exposing `profile.phone` publicly. Should `GET /api/portfolio` strip `profile.phone` (removing the mobile `tel:` CTA unless authenticated) OR retain a mobile-only `tel:` link rendered via `<a href="tel:...">Call</a>` without printing digits in visible text (or via a dedicated `/api/contact-phone` endpoint)?
3. **Legacy `http://` Link in `Claude Code in Action`:** `achievements[3].link` is `http://verify.skilljar.com/c/k7y6p5tyd9gr`. Should the migration script only flag it (requiring `https:` on new/edited saves in Admin while allowing legacy data to load), or should the human confirm upgrading it to `https://verify.skilljar.com/c/k7y6p5tyd9gr`?
4. **Root `languages` & `professional_skills`:** After copying `languages` and `professional_skills` into `about`, should the migration script archive the root keys under `_archive` or keep them mirrored?
5. **Known Data Fixes:** Confirm whether `Draco Fitness` `github` should be updated to `https://github.com/Sriram-Dee/draco-fitness-app` and provide/re-upload the `HappiQuick` image after migration.
