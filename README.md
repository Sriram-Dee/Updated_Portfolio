# Portfolio V3

An interactive, scroll-driven developer portfolio built with React 19, Vite, Tailwind CSS 4, GSAP ScrollTrigger, and procedural Web Audio SFX. Features a custom illustrated character likeness that sits inside the atmospheric Sky Hero behind giant edge-to-edge typography, leaps out of an empty leather swivel chair across parabolic section ledges with staggered scroll entrances, executes a 3-point Superhero Landing -> calm standing Idle on the Footer Touchdown Pad, and runs full-width in a Chrome-Dino style endless runner track while preserving full admin editability.

## Features

- **Custom Likeness & Multi-Stage Descent** — `GSAP` + `ScrollTrigger` choreography launches Sriram out of the Hero chair (`chair-empty.webp`), arcs across section ledges (`fall-1..4`), triggers repeatable `ScrollTrigger` staggers across cards/lists, and lands with a 3-point Superhero Landing (`landed.webp` + shockwave) morphing cleanly into standing Idle (`idle.webp`) on the Footer Touchdown Pad.
- **Immersive Sky & Multi-Plane Parallax** — Floating glass pill navbar, drifting sky clouds, giant typography depth layer (`<h1>`), per-section `[data-parallax-depth]` index watermarks, and ultrawide (`2xl+`) elevation telemetry (`ParallaxRail`).
- **Procedural Web Audio SFX** — Zero-asset `Web Audio API` synth (`soundEngine.js`) providing cable-pluck physics ticks, modal sweeps, stratum chimes, superhero landing impact sub-thud, and Character Runner jump/milestone/crash effects with a persistent mute toggle in the navbar and footer.
- **60/30/10 Dual-Mode Theme Engine** — 5 curated WCAG AA light/dark presets (`Midnight Cyan` default, `Carbon Ember`, `Slate Mint`, `Paper Ink`, `Nordic Forest`) with live custom palette editor and contrast checker.
- **Interactive Physics & Full-Width Character Runner** — Pointer/keyboard/touch `PhoneOnCable` spring pendulum anchored to the seated hand in `#hero`, paired with a full-width canvas Chrome-Dino `CharacterRunner` in `#footer` (`run1`/`run2`/`jump`/`duck` sprites) with local best-score persistence.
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
│   ├── public/images/character/  # RGBA WebP descent poses, idle & CharacterRunner frames
│   ├── src/
│   │   ├── app/            # PortfolioContext (SWR), PortfolioShell (ScrollSmoother), router
│   │   ├── components/     # Navbar, IntroCurtain, ProtectedRoute & shared UI
│   │   ├── descent/        # DescentStage, HeroCharacterSlot, StackLayer
│   │   ├── interactions/   # PhoneOnCable, CharacterRunner, MagneticCursor, soundEngine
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
