# Portfolio V3 Repository Audit (`specs/00-audit.md`)

> Scope: Read-only inspection of `portfolio_v3` (branched as `V3` from `origin/v2_portfolio`). No application code was modified.

---

## 1. Repository Structure & Root Configuration

### 1.1 Directory Overview
- `AGENTS.md` — V3 redesign master instructions, sub-agent ownership, spec-driven workflow, and product/theme/security/testing requirements.
- `package.json` — Root package (`portfolio-v2`, `"type": "module"`, Node `>=18`).
- `vercel.json` — Vercel deployment configuration (`version: 2`, `framework: "vite"`).
- `.env.example` — Environment variable template.
- `.gitignore` — Git ignore rules.
- `README.md` — Project overview and setup instructions.
- `VERCEL_DEPLOYMENT.md` — Branch deployment guide for Vercel.
- `api/` — Serverless Express API (`api/index.js`).
- `server/` — Local Express dev wrapper (`server/index.js`), server manifest (`server/package.json`), and local JSON data store (`server/data.json`).
- `client/` — React 19 + Vite + Tailwind CSS 4 frontend application.
- `frontend/` — Vite production build output directory (`client/vite.config.js` sets `build.outDir: "../frontend"` with `emptyOutDir: true`, matching `vercel.json` `"outputDirectory": "frontend"`). Currently contains a prebuilt `frontend/index.html` referencing `/assets/index-CHCqGU_Y.js`, `/assets/index-DSwDLBAk.css`, and `/vite.svg`.

### 1.2 Root Manifest & Scripts (`package.json`)
- **Scripts:**
  - `dev`: `concurrently "npm run dev:client" "npm run dev:server"`
  - `dev:client`: `cd client && npm run dev`
  - `dev:server`: `cd server && node --watch index.js`
  - `build`: `cd client && npm run build`
  - `install:client`: `cd client && npm install`
  - `install:server`: `cd server && npm install`
  - `install:all`: `npm run install:client && npm run install:server`
  - `start`: `cd server && node index.js`
  - `vercel-build`: `cd client && npm install && npm run build`
- **Root dependencies:** `@octokit/rest` (`^22.0.1`), `bcryptjs` (`^3.0.3`), `cloudinary` (`^2.9.0`), `concurrently` (`^9.1.0`), `cors` (`^2.8.6`), `dotenv` (`^17.2.4`), `express` (`^5.2.1`), `jsonwebtoken` (`^9.0.3`), `jwt-simple` (`^0.5.6`, unused in code), `multiparty` (`^4.2.3`), `nodemailer` (`^8.0.1`).
- **Observed configuration gaps:**
  - `vercel.json` sets `"buildCommand": "cd client && npm install && npm run build"` and `"outputDirectory": "frontend"`, with rewrites:
    - `/api/(.*)` -> `/api/index.js`
    - `/((?!api/.*|.*\\..*).*)` -> `/index.html`
  - `.gitignore` ignores `server/data.json` and `dist`, but does **not** ignore `frontend/` or `.env` (except `*.local`).
  - `.env.example` references `npm run generate-hash`, but no `generate-hash` script or `server/generate-hash.js` file exists.

---

## 2. Client Architecture (`client/`)

### 2.1 Dependencies & Tooling (`client/package.json`, `client/vite.config.js`, `client/eslint.config.js`)
- **Name / Scripts:** `portfolio-v2-client` (`"type": "module"`); scripts: `dev` (`vite --host`), `build` (`vite build`), `lint` (`eslint .`), `preview` (`vite preview`). **No test runner or test scripts exist.**
- **Production dependencies:**
  - `react` (`^19.0.0`), `react-dom` (`^19.0.0`)
  - `react-router-dom` (`^7.2.0`)
  - `tailwindcss` (`^4.0.0`), `clsx` (`^2.1.1`), `tailwind-merge` (`^2.5.5`)
  - `framer-motion` (`^12.0.0`), `gsap` (`^3.12.5`), `lenis` (`^1.3.13`, unused in observed source)
  - `three` (`^0.172.0`, unused in observed source; `@react-three/fiber` is not installed)
  - `lucide-react` (`^0.469.0`), `react-icons` (`^5.5.0`)
  - `axios` (`^1.7.9`), `react-hot-toast` (`^2.5.2`)
- **Dev dependencies:** `vite` (`^6.0.5`), `@vitejs/plugin-react` (`^4.3.4`), `@tailwindcss/vite` (`^4.0.0`), `@tailwindcss/postcss` (`^4.0.0`), `autoprefixer`, `postcss`, `eslint` (`^9.17.0`), `@eslint/js`, `eslint-plugin-react`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals`, `@types/react`, `@types/react-dom`.
- **Vite config (`client/vite.config.js`):** Alias `@` -> `./src`; dev server port `5173` with `/api` proxied to `http://localhost:3001`; `build.outDir: "../frontend"`.
- **ESLint (`client/eslint.config.js`):** Flat config for `**/*.{js,jsx}` using `@eslint/js` recommended, `react-hooks`, and `react-refresh` Vite rules (`no-unused-vars` ignoring `^[A-Z_]`).

### 2.2 HTML, Assets, Fonts & Styling (`client/index.html`, `client/src/index.css`)
- **`client/index.html`:**
  - Title: `Sriram R | Portfolio`; icon `/favicon.svg` (`client/public/favicon.svg`; `client/public/vite.svg` also exists).
  - External Google Fonts `<link>` loading `Inter` and `Outfit` (not self-hosted via Fontsource yet).
  - No inline pre-paint theme script; no `<meta name="robots" content="noindex, nofollow">`.
- **Missing asset reference:** `Hero.jsx` references `bg-[url('/noise.svg')]`, which does not exist in `client/public/`.
- **Styling (`client/src/index.css`) & Unused Boilerplate (`client/src/App.css`):**
  - Uses Tailwind v4 (`@import "tailwindcss";`) and `@theme` defining `--color-accent`, `--color-accent-secondary`, `--color-accent-tertiary` as `rgb(...)`.
  - `:root` defines `--color-primary`, `--color-secondary`, `--color-surface`, `--color-surface-elevated`, `--color-text-primary`, `--color-text-secondary`, `--color-text-muted` as **space-separated RGB channels** (e.g., `3 7 18`), whereas `server/data.json` stores **hex colors** (e.g., `#030712`) and `App.jsx` writes `--color-${key}` directly as hex.
  - `@layer utilities` defines `.text-primary`, `.text-secondary`, `.text-muted` using `rgb(var(--color-text-*))`, which breaks when `--color-text-*` is overwritten with hex strings by `App.jsx`. Meanwhile `body` uses `var(--color-primary)` directly (broken with channel triplets until overwritten by hex).
  - `:root` sets `font-family: "Plus Jakarta Sans", system-ui, sans-serif;` while `--font-display` is `"Outfit"` and `--font-body` is `"Inter"`.
  - Several utility classes used across components (`glass-hover`, `glass-accent`, `glow-hover`, `gradient-text`, `bg-primary`, `bg-surface`, `text-text-primary`, `border-border`, `font-heading`, `text-error`, `bg-error`, `bg-success`, etc.) are not defined in `@theme` or `index.css`.

### 2.3 Routing & State (`client/src/main.jsx`, `client/src/App.jsx`, `client/src/components/ProtectedRoute.jsx`)
- `App.jsx` uses `BrowserRouter` with three routes:
  - `/` -> `Portfolio` (`client/src/pages/Portfolio.jsx`)
  - `/login` -> `Login` (`client/src/pages/Login.jsx`)
  - `/admin` -> `ProtectedRoute` -> `Admin` (`client/src/pages/Admin.jsx`)
- **Data fetching & theme:**
  - `App.jsx` fetches `GET /api/portfolio` on mount to apply `data.theme` CSS variables (`--color-${key}`).
  - `Portfolio.jsx` fetches `GET /api/portfolio` again independently (duplicate request on initial load) and enforces a hardcoded `2000ms` `setTimeout` before hiding `PageLoader`.
  - No client-side caching, no light/dark mode toggle, no error UI beyond a `toast.error` fallback.

### 2.4 Portfolio Sections & Components (`client/src/components/portfolio/`)
Current section order in `Portfolio.jsx` (`sections` array): `hero`, `skills`, `projects`, `experience`, `contact` (plus `Footer`).
- **`Navbar.jsx`:** Fixed top bar with `scrollToSection`, active section indicator, and mobile slide-over menu.
- **`Hero.jsx`:** Renders `profile.name`, `profile.title`, `profile.summary` (no `tagline`), `profile.avatar` (`ProgressiveImage`), `OrbitingText`, `SocialButton` (`github`, `linkedin`, `twitter`), and scroll buttons to `projects` and `contact`. Note CSS class typo `ext-transparent`.
- **`Skills.jsx`:** Bento grid of `TiltCard`s grouped by category. Filters items where `item.enabled !== false` (supports both string and `{ name, enabled }` formats). Uses `getIcon` from `client/src/utils/skillIcons.jsx`, which performs wildcard namespace imports (`import * as FaIcons`, `SiIcons`, `TbIcons`, `RiIcons`, `IoIcons`, `DiIcons`, `GrIcons`, `BiIcons` from `react-icons/*`).
- **`Projects.jsx`:**
  - Renders `projects.slice(0, 3)` initially, with an inline `"View All Projects"` / `"Show Less"` toggle (`showAll` state — no `/projects` route, no tag filtering, no `featured`/`sortOrder` sorting).
  - Mobile (`< 768px`) uses GSAP `ScrollTrigger` rummy-style card stacking via `gsap.matchMedia()`.
  - Clicking a card opens an inline modal (`selectedProject`) with `PerspectiveCarousel` and `Lightbox` (no `/projects/:id` URL sync, no Escape key handler, no focus trap).
  - **Bug:** `ProjectCard` and the detail modal read `project.title`, whereas `server/data.json` and `Admin.jsx` store `project.name`.
- **`Experience.jsx`:** Two-column grid: Experience timeline (left) + Education & `<Achievements />` (right).
  - Hardcodes `<GraduationCap />` icon instead of using `edu.logo`.
  - Does not sort entries, does not check `settings.showEducation` or `settings.showAchievements`, and expects `exp.technologies` (which does not exist in `server/data.json`).
- **`Achievements.jsx`:** Renders under `"Honors & Awards"` inside `Experience.jsx`. Clicking an item with `item.link` opens `window.open(item.link, "_blank")` (without `noopener,noreferrer`); otherwise opens a `createPortal` image modal. Does not split Awards vs Certifications by `type`.
- **`Contact.jsx`:** Form (`name`, `email`, `message`) posting to `POST /api/contact`, plus `profile.email`, `profile.location`, and `SocialButton`s. Does not display `profile.phone`. No honeypot field or `aria-live` region.
- **`Footer.jsx`:** Hardcoded `bg-[#030712]`, `FooterLoader` (CSS/Framer spinner), `profile.email` CTA, and `profile.other_portfolio` ("View v1 Portfolio"). Does not use `links.website_1`/`links.website_2`, has no theme toggle, and has no Flappy Rocket game.
- **UI & Effects primitives:**
  - `client/src/components/ui/`: `Badge.jsx`, `Button.jsx`, `Card.jsx`, `Input.jsx`, `Modal.jsx`, `PageLoader.jsx`, `ProgressiveImage.jsx`, `Textarea.jsx`, `index.js`.
  - `client/src/components/effects/`: `FadeIn.jsx`, `GradientText.jsx`, `Magnet.jsx`, `SpotlightCard.jsx`, `TextReveal.jsx`, `TiltCard.jsx`, `index.js`.
  - `client/src/utils/`: `helpers.js` (`cn`, `formatDate`, `truncate`, `debounce`, `generateId`, `isValidEmail`, `getInitials`, `scrollToSection`, `optimizeImage`), `animations.js`, `skillIcons.jsx`.

### 2.5 Admin Panel & Auth Components
- **`Login.jsx`:** Posts `{ password }` to `POST /api/login`, saves `token` in `localStorage` and sets `axios.defaults.headers.common["Authorization"]`.
- **`ProtectedRoute.jsx`:** Reads `localStorage.getItem("token")`, verifies via `POST /api/verify-token`, navigates to `/login` on failure. Renders `children` immediately before verification finishes.
- **`Admin.jsx`:** 8 tabs (`theme`, `profile`, `skills`, `experience`, `projects`, `education`, `achievements`, `settings`) with dirty-state tab-switch prompt and `Save Changes` flow:
  - `ThemeTab`: 7 color pickers (`primary`, `secondary`, `accent`, `accent-secondary`, `accent-tertiary`, `text-primary`, `text-secondary`). No light/dark sets, no presets, no contrast check.
  - `ProfileTab`: `avatar`, `name`, `title`, `email`, `location`, `summary` (`maxLength={500}`), `github`, `linkedin`, `twitter`, `website`, `other_portfolio`. Missing `phone`, `tagline`, `about`, `languages`, `professional_skills`, `links`. **Bug:** passes `onFileSelect={onPreview}` instead of `onFileSelect`, so avatar uploads do not queue in `pendingUploads` and persist `blob:` URLs.
  - `SkillsTab`: Category creation, `{ name, enabled }` conversion on toggle, visibility toggle, removal. (Uses a single shared `newSkill` input state across all category cards.)
  - `ExperienceTab`: `id`, `role`, `company`, `location`, `period`, `description`, `technologies`, `enabled`.
  - `ProjectsTab`: `id`, `name`, `technologies` (comma string), `demoUrl`, `github`, `description`, `images` (multi-file upload + left/right reorder), `enabled`. Missing `summary`, `period`, `featured`, `sortOrder`, and tag array UI.
  - `EducationTab`: `id`, `logo`, `degree`, `institution`, `period`, `description`, `enabled`. Missing `location` and `grade` inputs.
  - `AchievementsTab`: `id`, `image`, `name`, `issuer`, `date`, `link`, `description`, `enabled`. Missing `type` (`award`/`certification`) selector.
  - `SettingsTab`: Toggles `data.settings.sections[id]` (does not edit `settings.showEducation` or `settings.showAchievements` used in `server/data.json`).
  - **Upload queuing (`processUploads`):** Queues `blob:` URLs in `pendingUploads` and uploads via `POST /api/upload` on save. If an upload fails, `catch` logs the error and returns the `blob:` URL, which is then persisted to `data.json`.

---

## 3. Server & API (`server/`, `api/`)

### 3.1 Entry Points & Persistence
- **`server/index.js`:** Local Express server loading root `.env` (`dotenv.config`), enabling open `cors()`, mounting `api/index.js`, and listening on `process.env.PORT || 3001`.
- **`server/package.json`:** Defines `portfolio-v2-server` with older dependency ranges (`express ^5.1.0`, `bcryptjs ^3.0.2`, `cloudinary ^2.5.1`, `cors ^2.8.5`, `dotenv ^16.4.7`, `jsonwebtoken ^9.0.2`, `multiparty ^4.2.3`, `nodemailer ^7.0.3`), diverging from root `package.json`. No lint or test scripts.
- **`api/index.js`:** Main Express 5 app exported as default (used both by Vercel serverless functions and `server/index.js`). Parses JSON up to `10mb`.
- **Database / Persistence:** No database or ORM. Uses either:
  - **GitHub API** (`@octokit/rest` `repos.getContent` and `repos.createOrUpdateFileContents`) when `GITHUB_TOKEN`, `GITHUB_OWNER`, and `GITHUB_REPO` are set.
  - **Local JSON file** (`server/data.json`) via `fs/promises` otherwise. Auto-creates from `getDefaultData()` on `ENOENT`.
  - Note: `getDefaultData()` only seeds `profile`, `skills` (`frontend`, `backend`, `tools`), `experience`, `projects`, `education`, `achievements`, `settings` (`showEducation`, `showAchievements`) — it does not include `theme`, `languages`, `professional_skills`, `links`, `awards`, or `certifications`.

### 3.2 API Endpoints (`api/index.js`)
| Method | Path | Auth | Handler Behavior |
|---|---|---|---|
| `GET` | `/api/health` | Public | Returns `{ status: "ok", timestamp, storage: "github" \| "local" }`. |
| `POST` | `/api/login` | Public | Validates `password` against `ADMIN_PASSWORD_HASH` via `bcrypt.compare`, or accepts `"admin"` if `ADMIN_PASSWORD_HASH` is unset. Signs 7d JWT (`{ admin: true }`). |
| `POST` | `/api/verify-token` | `authMiddleware` | Verifies `Authorization: Bearer <token>`, returns `{ valid: true }`. |
| `GET` | `/api/portfolio` | Public | Reads and returns full JSON object from GitHub or `server/data.json` (including `profile.phone`). |
| `POST` | `/api/portfolio` | `authMiddleware` | Writes `req.body` directly via `saveData(newData, sha)` without schema validation. |
| `POST` | `/api/upload` | `authMiddleware` | Parses `multipart/form-data` with `multiparty.Form()`, uploads `files.file[0]` to Cloudinary (`folder: "portfolio"`, `resource_type: "auto"`, `quality: "auto:good"`, `fetch_format: "auto"`), returns `{ url: result.secure_url }`. |
| `POST` | `/api/contact` | Public | Validates non-empty `name`, `email`, `message` and email regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`. Sends HTML email via Nodemailer (`service: "gmail"`) if `EMAIL_USER` and `EMAIL_PASS` are set; otherwise logs submission and returns 200 success. |

### 3.3 Environment Variables Used in Code
- `server/index.js`: `PORT` (default `3001`)
- `api/index.js`:
  - `JWT_SECRET` (fallback `"dev-secret-change-in-production"`)
  - `ADMIN_PASSWORD_HASH`
  - `EMAIL_USER`
  - `EMAIL_PASS` (**Mismatch:** `.env.example` documents `EMAIL_APP_PASSWORD` instead of `EMAIL_PASS`)
  - `CONTACT_TO_EMAIL` (fallback `EMAIL_USER`)
  - `GITHUB_TOKEN`, `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_BRANCH`, `GITHUB_DATA_PATH` (default `"server/data.json"`)
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

---

## 4. Existing Data (`server/data.json`) & Known Issues

Top-level keys present in `server/data.json`: `theme`, `profile`, `skills`, `professional_skills`, `projects`, `experience`, `education`, `certifications`, `awards`, `languages`, `links`, `achievements`, `settings`.

- **`theme`:** `{ primary: "#030712", secondary: "#0f172a", accent: "#8b5cf6", "accent-secondary": "#2dd4bf", "accent-tertiary": "#f472b6", "text-primary": "#F0FDF4", "text-secondary": "#94a3b8" }`.
- **`profile`:** `name` (`"Sriram R"`), `avatar` (Cloudinary URL), `title` (`"Junior Fullstack Developer"`), `email` (`"sriram14jeeva12@gmail.com"`), `phone` (`"+91 8667286277"`), `location` (`"Cuddalore, India"`), `github`, `linkedin`, `summary` (mentions `"2+ years of experience"`), `other_portfolio` (`"https://updated-portfolio-git-dev-srirams-projects-fa79d99c.vercel.app/"`).
- **`languages` & `professional_skills`:** `["Tamil", "English"]` and 5 string items (currently unused by UI and Admin).
- **`links`:** `{ website_1: "https://tms.digifox.studio/", website_2: "https://tunefor2.com/", other_portfolio: "https://your-v1-portfolio.com" }` (placeholder URL on `links.other_portfolio`; currently unused by UI and Admin).
- **`skills`:** 5 categories (`Frontend`, `Backend`, `DevOps`, `AI Engineering`, `Tools`). Only `Frontend[0]` (`"React.js"`) is `{ name, enabled: true }`; all remaining entries across all 5 categories are plain strings.
- **`projects`:** 8 projects (`Draco Fitness`, `Real-Time VR Analytics & WebGL Integration`, `Tamil Shop Announcer`, `SEC Training Management System`, `Tune For 2`, `HappiQuick — Real-Time Venue Booking Platform`, `Happiffie — AI-Powered Vendor Matching Engine`, `RAG System — Document Q&A`).
  - **Known broken image:** `HappiQuick` (`projects[5].images[0]`) is `"blob:https://updated-portfolio-nine-self.vercel.app/487bc0c3-8edd-4262-a9c0-b5fbfe603388"`.
  - **Known repo mismatch:** `Draco Fitness` (`projects[0]`) has `demoUrl: "https://Sriram-Dee.github.io/draco-fitness-app/"` and `github: "https://github.com/Sriram-Dee/kadora-fitness-app"`.
  - **Schema gaps:** None have `id`, `summary`, `featured`, or `sortOrder`; `technologies` is a comma-separated string; `Tune For 2` is missing `enabled`; `HappiQuick`, `Happiffie`, and `RAG System` contain `\n` and `•` bullets in `description` and future-dated periods (`August 2026`, `September 2026`).
- **`experience`:** 2 entries (`Junior Software Engineer`, `"March 2024 – Present"`, `enabled: true`; `Developer Trainee`, `"Jan 2023 - Aug 2023"`, missing `enabled`). Neither has `id` or `technologies`.
- **`education`:** 2 entries (`Master of Computer Applications`, `"2025 - Present"`; `Bachelor of Commerce`, `"2017 - 2020"`). Both have `id`, `degree`, `institution`, `location`, `period`, `grade: ""`, `description`, `logo`; missing `enabled`.
- **`awards` & `certifications`:** Legacy string arrays (`awards`: 1 item; `certifications`: 6 items), currently unused by UI and Admin.
- **`achievements`:** 4 objects:
  - 1 `type: "award"` (`Rising Star Award`)
  - 2 `type: "certification"` (`Frontend Development `, `HTML & CSS`)
  - 1 missing `type` (`Claude Code in Action `, `link: "http://verify.skilljar.com/c/k7y6p5tyd9gr"` — note `http://` scheme).
- **`settings`:** `{ "showEducation": true }` (no `showAchievements` and no `sections` map).

---

## 5. Security & Quality Audit Baseline (for `specs/07-quality.md`)

1. **Authentication & Session Weaknesses:**
   - Hardcoded fallback `"dev-secret-change-in-production"` for `JWT_SECRET` (`api/index.js`).
   - Hardcoded fallback password `"admin"` when `ADMIN_PASSWORD_HASH` is empty (`api/index.js`).
   - No rate limiting or account lockout on `POST /api/login`.
   - 7-day JWT stored in `localStorage` (`Login.jsx`), readable by any script; no httpOnly/SameSite/Secure cookie.
   - `ProtectedRoute.jsx` renders child route before async `/api/verify-token` completes.
2. **Input Validation & Mass Assignment:**
   - `POST /api/portfolio` writes unvalidated `req.body` directly to storage (`api/index.js`); no schema validation (e.g., Zod), no unknown-field rejection, no size constraints beyond `10mb` JSON limit.
   - `POST /api/contact` has no length limits, no rate limit, and no honeypot.
3. **Injection & XSS / Rendering Risks:**
   - `POST /api/contact` (`api/index.js`) interpolates raw `name`, `email`, and `message` into the email HTML body and `name` into the `subject` header (HTML injection & potential email header injection).
   - `dangerouslySetInnerHTML` is **not** used anywhere in the client codebase.
   - No URL scheme validation (`https:` / `mailto:` / `tel:`) on admin-stored URLs (`demoUrl`, `github`, `link`, `images`, `avatar`, `other_portfolio`).
   - `Achievements.jsx` uses `window.open(item.link, "_blank")` without `noopener,noreferrer`. `Admin.jsx` uses `target="_blank"` without `rel="noopener noreferrer"`.
4. **Upload Security (`POST /api/upload`):**
   - `multiparty.Form()` has no file size limit, no MIME/extension allowlist (allows SVGs and arbitrary files via `resource_type: "auto"`), and does not delete temporary files after upload.
   - `cloudinary.uploader.upload` is awaited inside `form.parse`'s callback without an inner `try/catch`, risking an unhandled promise rejection and hanging request on upload failure.
5. **Headers, CORS, Privacy & SEO:**
   - No `helmet` or security headers (`Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` / `frame-ancestors`).
   - `server/index.js` uses permissive `cors()`; `api/index.js` configures no CORS allowlist.
   - `GET /api/portfolio` exposes `profile.phone` publicly (`+91 8667286277`).
   - No `noindex, nofollow` meta tag or `X-Robots-Tag` header configured for preview builds.
   - No `Cache-Control` headers on `GET /api/portfolio`.
6. **Testing, Linting & Build Baseline:**
   - **Zero automated tests** and no test dependencies (`vitest`, `@testing-library/react`, `jest`, `supertest`, `playwright`) installed in root, `client/`, or `server/`.
   - Client has `npm run lint` and `npm run build` (`client/package.json`); server and root have no lint or type-check scripts.
