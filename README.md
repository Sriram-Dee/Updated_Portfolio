# Portfolio V3

An interactive, scroll-driven developer portfolio built with React 19, Vite, Tailwind CSS 4, GSAP ScrollTrigger, and procedural Web Audio SFX. Inspired by Sky Portfolio's character-led descent narrative, the site transitions from an open studio workstation horizon down through developer stack strata to a launchpad contact console and Flappy Rocket footer arcade while preserving full admin editability.

## Features

- **Character-Led Stack Descent** — `GSAP` + `ScrollTrigger` choreography guides a 7-pose developer character from the `#hero` desk horizon through frontend, tooling, API, database, and cloud strata down to the `#footer` launchpad.
- **Immersive Parallax & Cursor Interaction** — CSS `--sy` multi-plane parallax layers, sticky desktop elevation rail (`ParallaxRail`), 3D mouse-tilted stage & showcase frames, and desktop targeting cursor (`MagneticCursor`).
- **Procedural Web Audio SFX** — Zero-asset `Web Audio API` synth (`soundEngine.js`) providing cable-pluck physics ticks, modal sweeps, stratum chimes, skill filter ticks, and Flappy Rocket thrust/score/crash arcade effects with a persistent mute toggle in the navbar.
- **60/30/10 Dual-Mode Theme Engine** — 5 curated WCAG AA light/dark presets (`Midnight Cyan` default, `Carbon Ember`, `Slate Mint`, `Paper Ink`, `Nordic Forest`) with live custom palette editor and contrast checker.
- **Interactive Physics & Arcade** — Pointer/keyboard/touch `PhoneOnCable` spring pendulum in `#hero` and canvas-based `FlappyRocket` in `#footer` with local best-score persistence.
- **Hardened Admin CMS & Security** — `httpOnly; SameSite=Lax` 2-hour JWT cookie auth, Zod validation schemas, `helmet` CSP with dynamic inline-script SHA-256 hashes, upload MIME/magic-byte allowlist, and rate limiting.

## Tech Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS 4, GSAP (`ScrollTrigger`), Lucide React, React Router DOM 7, Self-hosted `@fontsource/archivo-black` & `@fontsource/instrument-sans`.
- **Backend:** Node.js, Express 5, Zod 4, Helmet, Express Rate Limit, BcryptJS, JSON Web Token, Cloudinary, Nodemailer, Octokit.
- **Testing & QA:** Jest 30 + Supertest (server), Vitest + React Testing Library (client), Playwright + `@axe-core/playwright` (E2E & accessibility), Lighthouse.

## Project Structure

```text
portfolio_v3/
├── api/
│   ├── index.js            # Express API + Vercel serverless entrypoint & CSP
│   └── schema.js           # Strict Zod V3 validation schemas
├── client/
│   ├── public/images/character/  # 7 RGBA WebP character poses + mobile LCP variant
│   ├── src/
│   │   ├── app/            # PortfolioContext (SWR), PortfolioShell, router
│   │   ├── descent/        # DescentStage, HeroCharacterSlot, ParallaxRail, StackLayer
│   │   ├── interactions/   # PhoneOnCable, FlappyRocket, MagneticCursor, soundEngine
│   │   ├── sections/       # Hero, About, Skills, Projects, ProjectOverlay, Experience, Education, Honors, Contact, Footer
│   │   ├── theme/          # Presets, contrast checker, token computation, ThemeProvider
│   │   └── pages/          # Login & Admin CMS dashboard
├── scripts/
│   └── check-bundle.mjs    # Verifies < 200 KB gzip initial JS budget
├── server/
│   ├── index.js            # Local development Express server
│   ├── migrate-v3.js       # Idempotent V2 -> V3 data migration script
│   └── generate-hash.js    # Bcrypt password hash CLI
├── specs/                  # Audit, design specs (01..08), and verification report (09)
└── tests/
    ├── server/             # Jest API, schema, auth, security & migration tests
    └── e2e/                # Playwright responsive, interaction & axe-core specs
```

## Getting Started

### Prerequisites

- Node.js >= 18
- Cloudinary account (for admin image uploads)
- Gmail account + App Password (for contact form emails)
- GitHub Personal Access Token (optional, for remote GitHub `data.json` persistence in serverless production)

### Installation

1. Install dependencies:

```bash
npm run install:all
```

2. Create `.env` from `.env.example` and configure secrets (`npm run generate-hash` creates `ADMIN_PASSWORD_HASH`).

3. Preview data migration (optional if migrating an existing V2 `server/data.json`):

```bash
npm run migrate:v3 -- --dry-run
```

4. Start client & server in development:

```bash
npm run dev
```

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server and Express dev server |
| `npm run build` | Build production client into `frontend/` |
| `npm run check:bundle` | Verify initial `/` JS bundle stays under `200 KB` gzip |
| `npm run lint` | Run ESLint across `client/` |
| `npm test` | Run Jest server suite and Vitest client suite |
| `npm run test:e2e` | Run Playwright E2E and `@axe-core/playwright` checks |
| `npm run migrate:v3` | Migrate V2 `server/data.json` cleanly to V3 schema (`--dry-run` supported) |
| `npm run generate-hash` | Generate a bcrypt password hash for `.env` |

## Security Notes

- Admin auth uses `httpOnly; SameSite=Lax` cookies (`portfolio_admin_token`), Origin/Referer checks on mutations, and IP lockout (`5` failed attempts / `15m`).
- Unauthenticated `GET /api/portfolio` strips `profile.phone` and exposes `hasPhone: true`; mobile `Call me` routes through `GET /api/contact/call` (`302 tel:...`).
- `PREVIEW_NOINDEX` defaults to active (`noindex, nofollow` + `X-Robots-Tag`) until explicit production launch cutover.
