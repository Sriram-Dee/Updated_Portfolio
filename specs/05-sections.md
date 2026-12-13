# Specification: Content Sections (`specs/05-sections.md`)

> **Owner:** `content-agent` (`client/src/sections/`)
> **Dependencies:** `specs/00-audit.md`, `specs/01-data-model.md`, `specs/02-theme.md`, `specs/03-app-shell.md`, `specs/04-descent.md`, `specs/06-interactions.md`, `specs/07-quality.md`
> **Scope:** Exact content, layout, accessibility, and runtime behavior for all 9 portfolio sections in order (`hero`, `about`, `skills`, `work`, `experience`, `education`, `honors`, `contact`, `footer`) plus `/projects` and `/projects/:id` views.

---

## 1. Numbered Requirements & Acceptance Criteria

### R-SC-01: Shared Section Contract, Ordering, Safe Rendering & Media
All 9 sections shall render in the canonical order defined in `AGENTS.md` §5 using the frozen section IDs (`hero`, `about`, `skills`, `work`, `experience`, `education`, `honors`, `contact`) followed by the `<footer>` landmark (`Footer`). All admin-authored copy shall be rendered safely without `dangerouslySetInnerHTML`, external URLs shall be scheme-validated, and images shall use responsive Cloudinary transforms with explicit dimensions.

- **AC-SC-01.1:** WHEN the `/` route renders with valid portfolio data THE SYSTEM SHALL render the top-level section landmarks in exact order: `#hero`, `#about`, `#skills`, `#work`, `#experience`, `#education` (when enabled), `#honors`, `#contact`, and `<footer>`.
- **AC-SC-01.2:** WHEN rendering any multi-line admin text (such as `project.description`, `about.summary`, or `experience[].description` containing `\n` and `•` characters) THE SYSTEM SHALL preserve line breaks and bullet characters using React text nodes and CSS (`whitespace-pre-line` or structured list elements) without invoking `dangerouslySetInnerHTML`.
- **AC-SC-01.3:** WHEN rendering any external link (`demoUrl`, `github`, `link`, `links.website_1`, `links.website_2`, social links) THE SYSTEM SHALL validate that the URL uses the `https:` scheme (rejecting `javascript:`, `data:`, `blob:`, and unsafe schemes) and apply `target="_blank"` with `rel="noopener noreferrer"`.
- **AC-SC-01.4:** WHEN rendering an image from Cloudinary (`profile.avatar`, `project.images[]`, `education[].logo`, `achievements[].image`) THE SYSTEM SHALL apply `optimizeImage()` (`f_auto,q_auto,c_limit` with bounded width/height and responsive `srcset`), set explicit `width` and `height` attributes, apply `loading="lazy"` on below-the-fold images, and include non-empty descriptive `alt` text.
- **AC-SC-01.5:** WHEN an image URL is empty, malformed, or uses the `blob:` scheme (such as `HappiQuick`'s legacy `blob:` image) THE SYSTEM SHALL suppress the broken image request and render an accessible non-broken fallback container without console errors.
- **AC-SC-01.6:** WHEN inspecting the document heading hierarchy on `/` THE SYSTEM SHALL expose a single `<h1>` (in `#hero`), sequential `<h2>` headings per section, and `<h3>` headings for subsections/cards, with zero skipped heading levels.

---

### R-SC-02: Section 1 — `Hero` (`#hero`)
The Hero section sits in the `browser` stack layer and presents the owner's identity, editable tagline, optimized avatar, primary links, theme/navigation access, and attachment slot for the seated character and phone-on-cable interaction.

- **AC-SC-02.1:** WHEN `#hero` renders THE SYSTEM SHALL display `profile.name` styled with `Archivo Black` (`--font-display`) inside an `<h1>`, `profile.title` in `Instrument Sans`, and `profile.tagline` defaulting to `"I build MERN apps and AI-assisted tools."` when absent or empty.
- **AC-SC-02.2:** WHEN `profile.avatar` is present and valid THE SYSTEM SHALL render the avatar image with explicit `width` and `height`, `f_auto,q_auto` Cloudinary optimization, eager loading (above the fold), and `alt` text (e.g., `"{profile.name} portrait"`).
- **AC-SC-02.3:** WHEN `#hero` renders THE SYSTEM SHALL provide primary action links/buttons to `#work` and `#contact`, validated social links (`profile.github`, `profile.linkedin`, and `profile.twitter` if present), and accessible controls for page navigation and light/dark theme toggling (coordinated with `layout-agent` header/nav shell).
- **AC-SC-02.4:** WHEN `#hero` renders THE SYSTEM SHALL NOT reference missing `/noise.svg` assets or contain the legacy CSS class typo `ext-transparent`.
- **AC-SC-02.5:** WHEN `#hero` renders above tablet width THE SYSTEM SHALL expose the seated character anchor container so `descent-agent` and `interaction-agent` can attach the `seated` pose and the hanging `PhoneOnCable` component to the character's right hand.

---

### R-SC-03: Section 2 — `About` (`#about`, new)
The About section sits in the `frontend` stack layer and surfaces the owner's narrative summary, spoken languages, professional skills, and a dynamically computed experience badge.

- **AC-SC-03.1:** WHEN `#about` renders THE SYSTEM SHALL display `about.summary` (falling back to `profile.summary` if `about.summary` is absent), the `about.languages` list, and the `about.professional_skills` list using Instrument Sans typography and 60/30/10 theme tokens.
- **AC-SC-03.2:** WHEN computing the `"N+ years"` experience badge THE SYSTEM SHALL inspect all enabled `experience` entries (`enabled !== false`), parse the earliest start month/year across those entries, compute elapsed years relative to the current date, and display `"{N}+ years"` without hardcoding the number `2` or `3`.
- **AC-SC-03.3:** WHEN all `experience` entries are disabled or have unparseable start dates THE SYSTEM SHALL omit or safely fall back the experience badge without throwing a runtime error.

---

### R-SC-04: Section 3 — `Skills` (`#skills`)
The Skills section sits in the `tooling and frameworks` stack layer and renders grouped skill chips without percentage bars or wildcard icon imports.

- **AC-SC-04.1:** WHEN `#skills` renders THE SYSTEM SHALL display categories (`Frontend`, `Backend`, `DevOps`, `AI Engineering`, `Tools`, or any non-empty category key in `skills`) as grouped chip lists without progress or percentage bars.
- **AC-SC-04.2:** WHEN processing skill entries in `{ name, enabled }` format (or legacy string entries prior to migration) THE SYSTEM SHALL render only entries where `enabled !== false` and omit any category whose enabled skill count is `0`.
- **AC-SC-04.3:** WHEN rendering skill icons THE SYSTEM SHALL resolve icons from an explicit, tree-shaken named-import icon map (zero `import * as ...` wildcard imports from `react-icons/*`), falling back to a default icon when no specific icon is mapped.

---

### R-SC-05: Section 4 — `Projects` (`#work`), Detail Overlay (`/projects/:id`), and Grid (`/projects`)
The Projects section sits in the `API layer` stack layer, showcasing at most 3 featured postcards in the main scroll, linking to an accessible URL-synced detail overlay (`/projects/:id`), and providing a dedicated filterable `/projects` grid route.

- **AC-SC-05.1:** WHEN selecting postcards for `#work` THE SYSTEM SHALL filter to projects with `enabled !== false`, select projects with `featured === true` ordered by `sortOrder` ascending (maximum 3), and if fewer than 3 are featured, fill remaining slots up to 3 using enabled non-featured projects ordered by lowest `sortOrder` ascending.
- **AC-SC-05.2:** WHEN rendering each project postcard in `#work` THE SYSTEM SHALL display `project.name` (fixing the legacy `project.title` bug), `project.summary` (falling back to a 160-character plain-text excerpt of `project.description` when `summary` is empty), `project.technologies` tags, `project.period`, and a primary image (or safe fallback).
- **AC-SC-05.3:** WHEN a visitor activates a project postcard (click or Enter/Space) THE SYSTEM SHALL record the current scroll position (`window.scrollY`), open the lazy-loaded in-page project detail overlay (`role="dialog"`, `aria-modal="true"`), and update the URL to `/projects/:id`.
- **AC-SC-05.4:** WHEN the `/projects/:id` overlay opens THE SYSTEM SHALL move keyboard focus into the dialog, trap `Tab` / `Shift+Tab` cycling inside the dialog, render full `project.description` safely (preserving `\n` and `•` without `dangerouslySetInnerHTML`), and render validated `demoUrl` / `github` links (`rel="noopener noreferrer"`).
- **AC-SC-05.5:** WHEN the visitor closes the `/projects/:id` overlay via the close button, backdrop click, or `Escape` key THE SYSTEM SHALL navigate back to the origin route (`/` or `/projects`), restore focus to the triggering card element, and restore the saved `scrollY` position.
- **AC-SC-05.6:** WHEN a visitor activates `"View all projects"` in `#work` THE SYSTEM SHALL navigate to the lazy-loaded `/projects` route displaying all enabled projects (`enabled !== false`), interactive `technologies` tag filter controls (including an `"All"` reset), and pagination or windowed rendering whenever the filtered or total project list exceeds 24 items.
- **AC-SC-05.7:** WHEN a user navigates directly to `/projects/:id` on initial page load with a valid enabled project ID THE SYSTEM SHALL render the portfolio/projects context with the detail overlay open; WHEN `:id` does not match an enabled project THE SYSTEM SHALL display a clear not-found state with a link back to `/projects`.

---

### R-SC-06: Section 5 — `Experience` (`#experience`)
The Experience section sits in the `database` stack layer and renders one stop per enabled role dynamically on a GSAP-drawn flight/data path.

- **AC-SC-06.1:** WHEN `#experience` renders THE SYSTEM SHALL include every entry in `experience` where `enabled !== false` (treating missing `enabled` as `true`), sorted newest first by parsed start/end date (with `"Present"` entries ranked first).
- **AC-SC-06.2:** WHEN rendering the flight/data path THE SYSTEM SHALL generate one stop node per enabled entry dynamically from the array length and coordinates (zero hard-coded stop counts or positions), displaying `role`, `company`, `location`, `period`, safely formatted `description`, and `technologies` chips when present.
- **AC-SC-06.3:** WHEN the viewport is mobile (`< 768px`) or `prefers-reduced-motion: reduce` is active THE SYSTEM SHALL render the stops in an accessible static/linear layout without scroll-pinned path animation.

---

### R-SC-07: Section 6 — `Education` (`#education`)
The Education section shares the `cloud and deployment` stack layer and is conditionally rendered based on `settings.showEducation`.

- **AC-SC-07.1:** WHEN `settings.showEducation === true` THE SYSTEM SHALL render `#education` with cards for each enabled entry (`enabled !== false`) displaying `logo` (when present and valid HTTPS, with `alt` text `"{institution} logo"` and icon fallback when absent/invalid), `degree`, `institution`, `period`, optional `location` and `grade`, and `description`.
- **AC-SC-07.2:** WHEN `settings.showEducation` is `false` or omitted THE SYSTEM SHALL NOT render `#education` in the DOM, and `descent-agent` layer timing shall adapt cleanly without empty scroll gaps.

---

### R-SC-08: Section 7 — `Honors & Awards` (`#honors`)
The Honors & Awards section shares the `cloud and deployment` stack layer and renders only `achievements`, split into Awards and Certifications.

- **AC-SC-08.1:** WHEN `#honors` renders THE SYSTEM SHALL read exclusively from `achievements` (filtering `enabled !== false`) and SHALL NEVER display the archived `awards` or `certifications` string arrays.
- **AC-SC-08.2:** WHEN grouping `achievements` THE SYSTEM SHALL place items with `type === "award"` under an **Awards** group and items with `type === "certification"` or a missing `type` under a **Certifications** group.
- **AC-SC-08.3:** WHEN rendering an achievement card THE SYSTEM SHALL display `name`, `issuer`, `date`, optional `description`, and `image` (interactive trigger opening an accessible lightbox with `Escape` close, focus trap, and focus return).
- **AC-SC-08.4:** WHEN an achievement entry has a `link` passing `https:` URL validation THE SYSTEM SHALL render a `"Verify"` link with `target="_blank" rel="noopener noreferrer"`; WHEN `link` is missing or invalid THE SYSTEM SHALL omit the `"Verify"` link.

---

### R-SC-09: Section 8 — `Get in touch` (`#contact`)
The Contact section sits in the `launchpad` stack layer and provides an accessible contact form plus public contact metadata with phone-number privacy protection.

- **AC-SC-09.1:** WHEN `#contact` renders THE SYSTEM SHALL display a form (`name`, `email`, `message`, and a visually hidden/aria-hidden honeypot field) posting to `POST /api/contact`, alongside `profile.email` (`mailto:` link), `profile.github`, `profile.linkedin`, and `profile.location` as text.
- **AC-SC-09.2:** WHEN a visitor submits the contact form THE SYSTEM SHALL validate required fields client-side, disable duplicate submission while pending, and announce the result (`success` or `error`) inside an `aria-live="polite"` status region.
- **AC-SC-09.3:** WHEN `profile.phone` is present THE SYSTEM SHALL NEVER print the phone number string in visible DOM text on any viewport; on mobile viewports/touch devices it SHALL render only a tap-to-call link (`<a href="tel:...">Call me</a>`) using the sanitized digits/plus E.164 value.

---

### R-SC-10: Section 9 — `Footer` (`<footer>`)
The Footer completes the `launchpad` layer with the large Superhero Touchdown Pad (`landed.webp` -> `idle.webp`), social links, copyright, light/dark theme toggle, SFX toggle, and the preloaded lazy full-width `CharacterRunner` track (revealed when clicking `Start Run · Jump Into Track`, omitting `Live sites`).

- **AC-SC-10.1:** WHEN `<footer>` renders THE SYSTEM SHALL display the Touchdown Pad (`landed`/`idle` transition), GitHub/LinkedIn social links, a dynamic copyright notice (`© {currentYear} {profile.name}`), SFX toggle, and an accessible light/dark theme toggle button without `"Live sites"`.
- **AC-SC-10.2:** WHEN `<footer>` renders THE SYSTEM SHALL NOT display `"Live sites"`, `links.website_1/2`, or the archived `links.other_portfolio` / `profile.other_portfolio` URLs.
- **AC-SC-10.3:** WHEN `<footer>` mounts THE SYSTEM SHALL preload the lazy `CharacterRunner` chunk (`React.lazy` + `Suspense`) hidden off-track until the visitor clicks `Start Run · Jump Into Track`.

---

## 2. Design Note

1. **Module Boundaries (`client/src/sections/`):**
   - Organize section components under `client/src/sections/` (one folder or clean module per section: `Hero.jsx`, `About.jsx`, `Skills.jsx`, `Projects.jsx`, `ProjectOverlay.jsx`, `ProjectsGrid.jsx`, `Experience.jsx`, `Education.jsx`, `Honors.jsx`, `Contact.jsx`, `Footer.jsx`) plus shared section helpers (`client/src/sections/shared/safeText.jsx`, `urlUtils.js`, `experienceDates.js`).
   - Do not import `three`, `lenis`, or wildcard `react-icons/*` packs. Replace `client/src/utils/skillIcons.jsx` wildcard imports with a static map of specific named icons (or `lucide-react` equivalents) to slash bundle weight.
2. **Dynamic `"N+ years"` Calculation:**
   - `server/data.json` currently has `experience` entries `"Jan 2023 - Aug 2023"` and `"March 2024 – Present"`, while `profile.summary` mentions `"2+ years"` and `AGENTS.md` notes GitHub says `3`. Parsing the earliest start date (`Jan 2023`) against `new Date()` in 2026 yields `3+ years` (e.g., `Math.floor(diffMonths / 12)` = `3` in 2026, and grows automatically over time).
3. **Scroll Restoration & Overlay Routing:**
   - `ProjectsGrid` and `ProjectOverlay` are code-split via `React.lazy` in `App.jsx` (`layout-agent`), while `content-agent` implements the view components, focus-trap/Escape/focus-return hook, and `sessionStorage`/ref scroll restoration.
4. **Honors Lightbox & URL Validation:**
   - Existing `server/data.json` has `"link": "http://verify.skilljar.com/c/k7y6p5tyd9gr"` on `"Claude Code in Action"`. Per `AGENTS.md` §8 (`https:` only for external links), strict `https:` validation would suppress that `"Verify"` button unless `http://` is upgraded or edited by the owner in Admin/migration. Flagged below as an open question.

---

## 3. Task List

| Task ID | Summary | Owner | Files Owned | Dependencies |
|---|---|---|---|---|
| `SC-01` | Create shared section utilities (URL validator, safe multiline/bullet text renderer, Cloudinary `optimizeImage` wrapper, date parser for `"N+ years"` & experience sort) | `content-agent` | `client/src/sections/shared/*` | `01-data-model`, `02-theme` |
| `SC-02` | Implement `Hero` section (`#hero`) with `Archivo Black` name, tagline, avatar, primary links, and character/phone anchor slot | `content-agent` | `client/src/sections/Hero.jsx` | `SC-01`, `03-app-shell`, `04-descent`, `IN-01` |
| `SC-03` | Implement `About` section (`#about`) with summary, languages, `professional_skills`, and dynamic `"N+ years"` badge | `content-agent` | `client/src/sections/About.jsx` | `SC-01`, `01-data-model` |
| `SC-04` | Implement `Skills` section (`#skills`) with grouped chips, `{ name, enabled }` filtering, and tree-shaken icon map (removing `react-icons/*` wildcards) | `content-agent` | `client/src/sections/Skills.jsx`, `client/src/sections/shared/skillIcons.jsx` | `SC-01`, `01-data-model` |
| `SC-05` | Implement `Projects` section (`#work`) with <=3 featured + `sortOrder` backfill, fixing `project.name` bug | `content-agent` | `client/src/sections/Projects.jsx` | `SC-01`, `01-data-model` |
| `SC-06` | Implement lazy-loaded `ProjectOverlay` (`/projects/:id`) with focus trap, Escape close, focus return, scroll restoration, and safe text rendering | `content-agent` | `client/src/sections/ProjectOverlay.jsx` | `SC-05`, `03-app-shell` |
| `SC-07` | Implement lazy-loaded `ProjectsGrid` (`/projects`) with tag filters and pagination/windowing for >24 items | `content-agent` | `client/src/sections/ProjectsGrid.jsx` | `SC-05`, `SC-06`, `03-app-shell` |
| `SC-08` | Implement `Experience` section (`#experience`) with dynamic newest-first stops on GSAP flight/data path | `content-agent` | `client/src/sections/Experience.jsx` | `SC-01`, `04-descent` |
| `SC-09` | Implement `Education` (`#education`) gated by `settings.showEducation` and `Honors` (`#honors`) split by `type` with accessible image lightbox | `content-agent` | `client/src/sections/Education.jsx`, `client/src/sections/Honors.jsx` | `SC-01`, `01-data-model` |
| `SC-10` | Implement `Contact` (`#contact`) with honeypot, `aria-live` status, and mobile-only `tel:` link hiding phone digits from visible text | `content-agent` | `client/src/sections/Contact.jsx` | `SC-01`, `QA-05` |
| `SC-11` | Implement `Footer` (`<footer>`) with social links, `"Live sites"`, copyright, theme toggle, and lazy `FlappyRocket` slot | `content-agent` | `client/src/sections/Footer.jsx` | `SC-01`, `02-theme`, `IN-03` |

---

## 4. Open Questions for Human Approval Gate

1. **Skilljar Verification URL (`http://` vs `https:`):** `server/data.json` stores `"link": "http://verify.skilljar.com/c/k7y6p5tyd9gr"` for `"Claude Code in Action"`. Strict `https:` link validation in `AGENTS.md` §8 will hide the `"Verify"` button unless upgraded to `https://verify.skilljar.com/c/k7y6p5tyd9gr` during migration or flagged for manual edit. Should migration preserve it and hide `"Verify"`, or upgrade that URL to `https://`?
2. **`settings.showEducation === false` vs Descent Timing:** `AGENTS.md` §5 lists `#education` among section IDs used for descent timing. When `settings.showEducation` is `false`, should `#education` be omitted from DOM (giving its scroll budget to `#honors` on the `cloud and deployment` layer), or keep a zero-content spacer? (Recommendation: omit `#education` from DOM and have `descent-agent` drive the `cloud and deployment` layer across whichever of `#education` / `#honors` are mounted.)
3. **Phone Number Exposure in `GET /api/portfolio`:** To render `<a href="tel:+918667286277">Call me</a>` on mobile without printing the number in visible text, the client needs the `tel:` target unless a redirect endpoint is used. Should `GET /api/portfolio` keep `profile.phone` (used only inside the mobile `tel:` `href`), or replace it with a server-side/env-configured contact endpoint or omit it completely?
4. **Dynamic `"N+ years"` Formula:** Earliest enabled experience in `server/data.json` is `"Jan 2023 - Aug 2023"`. Total elapsed calendar time from Jan 2023 to Dec 2026 is ~3.9 years (3+ years by `Math.floor(months / 12)`), whereas active employment months (`Jan–Aug 2023` = 8 mos + `Mar 2024–Present` = 33 mos = 41 mos = `3+ years`). Both yield `3+ years` in 2026; confirm whether elapsed span from earliest start date (`Math.floor((now - earliestStart) / year)`) is preferred.
