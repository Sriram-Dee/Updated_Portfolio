# V3 Portfolio Redesign: Master Prompt for Coding Agents

Paste this whole file as the first message to Claude Code, Codex, OpenCode or Antigravity. Save a copy in the repo root as `AGENTS.md` (or `CLAUDE.md`) so every sub-agent reads it.

---

## 1. Role and goal

You are the orchestrator of a small team of coding agents. Redesign the existing portfolio in `Sriram-Dee/Updated_Portfolio` (branch `V2_portfolio`, which holds the current portfolio) into a new version on a new branch named `V3`.

The new design is inspired by Sky Portfolio (`github.com/aswin-panengal/sky-portfolio`): a one-page site where an illustrated character sits at a desk, then falls through the page as the visitor scrolls, with project postcards, a flight path through experience, and a small game in the footer. Rebuild those mechanics and that feel inside our own stack. Do not copy its code files, its artwork, or its character. Read its README and structure for ideas only.

All existing content and sections must survive. Nothing the owner has entered through the admin panel may be lost.

## 2. Hard rules

1. Work only on branch `V3` (create it from `V2_portfolio`). Never push to `main`, `dev` or `V2_portfolio`. Never force-push.
2. Follow spec-driven development (section 4). No feature code before its spec is approved by the human.
3. Keep the stack: React 19, Vite, Tailwind CSS 4, GSAP (ScrollTrigger), Framer Motion, Express/Vercel serverless functions, JWT admin auth, Cloudinary, Nodemailer. Add React Router. Remove Three.js and React Three Fiber from the client.
4. Keep the admin panel and the current database. Add fields with safe defaults. Archive old fields, do not delete them.
5. Fonts: Archivo Black for large headings and the hero name; Instrument Sans for everything else (use semibold for small headings, because Archivo Black has one weight). Self-host through Fontsource packages. Include both OFL license texts in the repo. Put each font in one CSS variable.
6. Never commit secrets. Never put secrets in client code. Update `.env.example` whenever a variable is added.
7. If a requirement is unclear or two requirements conflict, stop and ask the human. Do not guess.
8. Small commits, one per task, message format `type(scope): summary (task-id)`.

## 3. Sub-agents

Create and use sub-agents for the roles below. If your tool supports parallel sub-agents, worktrees or a manager view, use them. If it does not, run the roles one after another in the same order, switching role at the start of each task and keeping the same file ownership.

Rules for all sub-agents:

- Each agent owns specific folders and files (listed below). It must not edit files it does not own. If it needs a change elsewhere, it writes a request to the orchestrator.
- Agents start only after the shared contracts are frozen: the data schema, the theme tokens, the section IDs, and the route list (all in `specs/`).
- Every agent reads this file and the relevant spec before starting, and ends with a short report: what changed, how it was verified, open issues.
- The orchestrator merges work, resolves conflicts, runs the full checks, and is the only agent that talks to the human.

| Agent | Owns | Job |
|---|---|---|
| explorer | read-only | Audit the repo: current sections, components, API routes, schema, admin forms, env variables, existing tests. Output `specs/00-audit.md`. |
| spec-writer | `specs/` | Turn sections 5 to 9 of this file and the audit into the spec files in section 4. |
| data-agent | `server/`, `api/`, admin panel code in `client/` | Schema changes, migration script, validation, API endpoints, admin forms for new fields. |
| theme-agent | `client/src/theme/`, global CSS | CSS variables, light/dark switch, presets, theme caching, contrast checks. |
| layout-agent | `client/src/app/`, router, section shells | Router, page layout, section IDs, loading and error states, SEO tags, no-index. |
| descent-agent | `client/src/descent/` | GSAP scroll progress, stack layers, character pose switching, flight path. |
| interaction-agent | `client/src/interactions/` | Phone-on-charger-cable drag and the Flappy Rocket game. |
| content-agent | `client/src/sections/` | Hero, About, Skills, Projects (postcards, overlay, grid), Experience, Education, Honors and Awards, Get in touch, Footer. |
| security-reviewer | read-only, files issues | Reviews every merge against section 8. Blocks on failures. |
| perf-a11y-reviewer | read-only, files issues | Reviews every merge against sections 7 and 10. Blocks on failures. |
| qa-agent | test folders | Unit, API and end-to-end tests for each spec's acceptance criteria. |

## 4. Spec-driven workflow

Work in four phases. Do not skip a phase and do not merge phases.

**Phase 0: Explore (read-only).** The explorer writes `specs/00-audit.md`. No code changes.

**Phase 1: Specify.** The spec-writer creates these files. Each has numbered requirements, each with testable acceptance criteria (use the form "WHEN <condition> THE SYSTEM SHALL <behavior>"), a design note, and a task list with IDs and dependencies.

- `specs/01-data-model.md`: schema, defaults, migration, validation.
- `specs/02-theme.md`: tokens, presets, modes, caching.
- `specs/03-app-shell.md`: router, layout, section IDs, states, SEO.
- `specs/04-descent.md`: scroll mechanics, layers, poses, phone behavior.
- `specs/05-sections.md`: every section's content, layout and behavior.
- `specs/06-interactions.md`: phone on cable, Flappy Rocket.
- `specs/07-quality.md`: performance, accessibility, security, test plan.
- `specs/08-tasks.md`: master task graph with owners and order.

**Gate: stop and ask the human to approve the specs.** List any open questions. Do not continue until the human replies "approved".

**Phase 2: Implement.** Follow `specs/08-tasks.md`. For each task: write the failing tests from the acceptance criteria, implement, make the tests pass, run lint and type checks, commit. Independent tasks may run in parallel, dependent tasks run in order. Update the spec if a decision changes, and tell the human.

**Phase 3: Verify.** Run the full checks in section 10, produce `specs/09-verification.md` with results, and open a pull request from `V3` into `V2_portfolio` with a summary. Do not merge it.

## 5. Product spec: structure and behavior

### Sections (in order, all content from the admin panel)

Hero, About (new), Skills, Projects, Experience, Education, Honors & Awards, Get in touch, Footer. Section IDs: `hero`, `about`, `skills`, `work`, `experience`, `education`, `honors`, `contact`. The descent uses these IDs for timing, so a new section automatically gets its own stretch of scroll.

### Descent: falling through a developer stack

The character sits at a desk in the hero, then falls as the visitor scrolls. Each section is a layer of the stack drawn behind the character with CSS and SVG (not images):

| Section | Layer |
|---|---|
| Hero | browser |
| About | frontend |
| Skills | tooling and frameworks |
| Projects | API layer |
| Experience | database (the flight path becomes a data path) |
| Education, Honors & Awards | cloud and deployment |
| Get in touch, Footer | launchpad (the rocket game sits here) |

- Each section is about 1.5 screens tall. Long sections (Skills, Projects, Honors) may run longer, and the character stays small in a corner while they scroll.
- Character art: seven transparent WebP files, 1200x1600, same style and scale: `seated`, `chair-empty`, `fall-1` to `fall-4`, `landed`, in `client/public/images/character/`. The seated pose has an empty right hand where the phone attaches. Until the human supplies art, generate simple placeholder shapes so everything can be built and tested.
- Phones: same descent with a smaller character, fewer layers, no pinned sections. Full pinned scenes only above tablet width.
- Reduced motion: if the device asks for it, show static poses and skip scroll animation.

### Draggable object

A phone on a charger cable hangs from the character's hand (drawn in code, spring physics). On desktop it drags with the mouse. On touch screens only a touch that starts on the phone drags it; everywhere else the page scrolls. The phone screen shows the owner's initials or a small `</>`. With reduced motion, show it still.

### Hero and About

- Hero: name, title, a one-line tagline (new editable field, starting text: "I build MERN apps and AI-assisted tools."), avatar, and primary links.
- About: the current summary, languages, and `professional_skills`. Show years of experience as "N+ years", computed from the earliest experience start date (the current text says 2+, the GitHub profile says 3).

### Skills

Grouped chips per category (Frontend, Backend, DevOps, AI Engineering, Tools). No percentage bars. Convert all skill entries to objects `{ name, enabled }`.

### Projects

- Fields: `id`, `name`, `summary` (about 160 characters, for the postcard), `description` (long, for the detail view), `technologies` as tag array, `period`, `images`, `demoUrl`, `github`, `featured`, `sortOrder`, `enabled`.
- The owner picks featured projects in the admin panel. The site shows at most 3 featured postcards in the scroll. If fewer than 3 are marked, fill from the lowest `sortOrder`.
- A postcard opens an overlay on the same page with its own address (`/projects/:id`). Closing returns to the same scroll position.
- A "View all projects" button opens `/projects`: a grid with tag filters, built to handle many projects (pagination or windowed rendering above 24 items).
- Descriptions contain line breaks and bullet characters. Render them safely as text with preserved line breaks; do not use `dangerouslySetInnerHTML`.

### Experience

One stop per enabled entry on a path drawn with GSAP. Stops are computed from the data, never hard-coded. Newest first. A missing `enabled` flag counts as enabled.

### Education

Cards with college logo, degree, period, description. Shown only when `settings.showEducation` is true.

### Honors & Awards

Use only `achievements`. Split into Awards and Certifications by `type` (missing type defaults to certification). Each card has the image (opens larger), issuer, date, and a "Verify" link when `link` exists. Archive the old `awards` and `certifications` arrays, do not display them.

### Get in touch

Contact form (existing Nodemailer endpoint), email, GitHub, LinkedIn, and location as text. Show the phone only as a tap-to-call link on mobile, and do not print the number in the page text.

### Footer

Social links, a small row of "Live sites" (`links.website_1`, `links.website_2`), copyright, theme toggle, and the Flappy Rocket game.

### Flappy Rocket

Plain HTML canvas, no game library, about 150 lines. Tap, click or press space to lift the rocket through gaps; each gap passed scores 1. Best score saved in local storage on the visitor's device. Pause when off-screen or when the tab is hidden. Keyboard accessible, with a visible "start" button and a text description for screen readers. No server-side leaderboard.

## 6. Theme: 60/30/10 with light and dark

Rule: about 60 percent of the screen is the main color, 30 percent the secondary color, 10 percent the accent (buttons, links, highlights). The admin panel stores six colors: light main, secondary, accent and dark main, secondary, accent. Text colors are computed from the main color so they stay readable. `accent-secondary` and `accent-tertiary` from the old theme stay as optional small extras for tags and the game.

Expose everything as CSS variables on `:root` and `[data-theme="dark"]`. Mode: follow the device setting on first visit, a toggle remembers the choice, and the theme is applied before first paint (inline script in `index.html`) with the last good theme cached in local storage.

Presets (main / secondary / accent). Default: Midnight Cyan. All five available in the admin panel.

| Preset | Dark | Light |
|---|---|---|
| Midnight Cyan | #0B1220 / #162033 / #22D3EE | #F5F8FC / #E2E9F3 / #0891B2 |
| Ember | #141010 / #261C1A / #FF7A45 | #FBF7F4 / #F0E4DC / #D9531E |
| Forest Mint | #0D1512 / #17241F / #34D399 | #F4F9F6 / #DCEBE3 / #059669 |
| Violet Dusk | #12101C / #1F1B33 / #A78BFA | #F7F5FC / #E6E0F5 / #7C3AED |
| Slate Lime | #0F1114 / #1C2026 / #A3E635 | #F6F7F8 / #E3E6EA / #4D7C0F |

Verify every preset in both modes against WCAG AA (4.5:1 for body text, 3:1 for large text and UI components). Adjust accent shades if a pair fails and record the change in `specs/02-theme.md`. The admin panel should warn when a custom color pair fails contrast.

## 7. Performance, responsiveness and accessibility

**Performance budgets (mobile, mid-range phone, throttled network):** LCP under 2.5 s, CLS under 0.1, INP under 200 ms, initial JavaScript under 200 KB gzip excluding the lazy chunks below. Lighthouse performance 90 or higher on `/`.

- Code-split by route. Lazy-load the game, the projects grid, and the overlay.
- Animate only `transform` and `opacity`. No layout-triggering animation. Use `will-change` sparingly and remove it after animation.
- One ScrollTrigger timeline per scene, created in effects and killed on cleanup. No per-frame React state updates. Use refs and GSAP for scroll-linked values.
- Images: WebP or AVIF, explicit `width` and `height`, `loading="lazy"` below the fold, responsive `srcset`, Cloudinary transformations (`f_auto`, `q_auto`, width-limited). Preload only the hero pose.
- Fonts: self-hosted WOFF2, subset to Latin, `font-display: swap`, preload the two used files.
- Cache API responses on the client with a short stale-while-revalidate policy, and set sensible cache headers on the server.
- Pause every canvas and animation loop when off-screen (IntersectionObserver) or when the tab is hidden.
- Report bundle size after each merge. Fail the review if a budget is exceeded.

**Responsiveness:** design mobile-first. Test at 360, 390, 768, 1024, 1440 widths. No horizontal scroll. Touch targets at least 44x44 px. Use `dvh` units, safe-area insets, and avoid fixed heights for text.

**Accessibility:** semantic landmarks and heading order, keyboard access for every control (including the phone, overlay, and game), visible focus, focus trap and return in the overlay, `prefers-reduced-motion` honored, alt text for every informative image (from admin fields), `aria-live` for form results, no information conveyed by color alone.

## 8. Security

Audit first, then harden. Record findings in `specs/07-quality.md`.

- Admin auth: confirm the password is stored as a bcrypt hash; rate-limit and lock out repeated login attempts; use short-lived tokens; prefer an httpOnly, Secure, SameSite cookie if it can be done without breaking the current admin flow (propose in the spec, wait for approval). Never store tokens in a place readable by third-party scripts if avoidable.
- Every write endpoint requires auth and is validated server-side with a schema library (for example Zod). Reject unknown fields. Limit body sizes.
- Contact form: server-side validation, rate limit per IP, honeypot field, escape all values in the email body, no user input in headers (prevents header injection).
- Uploads: Cloudinary signed uploads or server-side upload, with allowed types (JPEG, PNG, WebP, AVIF), a size limit, and no SVG uploads from users.
- Rendering: never use `dangerouslySetInnerHTML` with admin or user content. Validate URLs (`https:` only for links, `mailto:` and `tel:` where needed) and add `rel="noopener noreferrer"` to external links.
- Headers: Helmet or equivalent (Content-Security-Policy, X-Content-Type-Options, Referrer-Policy, frame protection), strict CORS allowlist, HTTPS only.
- Secrets: only in environment variables, never in client bundles, never in logs. Run a secret scan and `npm audit` before the pull request. Pin dependency versions through the lockfile.
- Privacy: do not print the phone number in page text. Send `noindex, nofollow` (meta tag and `X-Robots-Tag` header) on the V3 preview; document how to remove it at launch.
- Errors: no stack traces or internal messages in API responses. Log server-side only.
- The client bundle must not contain admin-only code paths that reveal secrets or internal endpoints beyond the route names.

## 9. Data model changes and migration

Write a migration script (idempotent, with a dry-run flag and a backup step) that:

- Adds `profile.tagline` (default: "I build MERN apps and AI-assisted tools.") and an `about` object (default built from the existing `summary`, `languages`, `professional_skills`).
- Adds to each project: `id` (generated), `summary` (first 160 characters of `description`, editable), `technologies` as an array (split the old comma string), `featured` (false), `sortOrder` (current index), `enabled` (true if missing).
- Converts all `skills` entries to `{ name, enabled: true }`.
- Treats a missing `enabled` on experience and projects as true and writes it explicitly.
- Ensures every `achievements` entry has a `type` (default `certification`).
- Replaces the theme with `themeV3`: light and dark sets of main, secondary, accent, plus optional extras and the chosen preset name. Keep the old `theme` untouched as a fallback.
- Archives `awards`, `certifications`, `profile.other_portfolio` and `links.other_portfolio` (placeholder value) under `_archive`, and does not delete them.

Known data issues to flag to the human, not fix silently: the HappiQuick image is a `blob:` address that cannot load for visitors (needs re-upload); the Draco Fitness repo link (`kadora-fitness-app`) differs from the pinned repo name (`draco-fitness-app`).

Admin panel: add forms for tagline, About, theme (six color pickers, preset picker, live preview in both modes, contrast warnings), project fields including the featured toggle (maximum 3 featured, with a clear message when exceeded), sort order (drag to reorder), and tags.

## 10. Testing and definition of done

Use the test tools already in the repo; add Vitest with React Testing Library for the client, Jest with Supertest for the server, and Playwright for end-to-end and responsive checks if they are missing.

Minimum coverage: migration (dry run and real run on a fixture), schema validation, auth and rate limits, contact form, theme contrast for all presets in both modes, featured-project rule, experience stops computed from data, overlay routing and focus handling, game scoring and pause logic, and a mobile end-to-end pass through every section.

Done means:

1. All acceptance criteria in `specs/` have a passing test or a recorded manual check.
2. `npm run lint`, type checks (if used), tests and `npm run build` pass for the client and server.
3. Lighthouse mobile on `/` meets the budgets in section 7. Accessibility score 95 or higher, no critical axe violations.
4. Security checklist in section 8 is complete, `npm audit` shows no high or critical issues, no secrets in the repo history of `V3`.
5. A Vercel preview builds from `V3` with no-index active, and every section renders with the owner's current content.
6. `specs/09-verification.md` lists results, known limitations, and the exact steps to launch (remove no-index, switch the domain, run the migration on production after a backup).

## 11. Begin

Start with Phase 0 now. Create the `V3` branch, launch the explorer, and report the audit summary and your proposed task order. Then move to Phase 1 and stop at the approval gate.
