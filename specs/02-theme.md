# Specification 02: Theme System, Presets, Typography & WCAG AA Verification

> Status: Draft (Phase 1 — Awaiting Human Approval)  
> Scope: `client/src/theme/`, global CSS (`client/src/index.css`), `client/index.html` theme bootstrap, and license files (`theme-agent` ownership)

---

## 1. Design Note

`specs/00-audit.md` documented critical styling mismatches in V2:
- `client/src/index.css` defines `:root` color tokens as space-separated RGB channels (`3 7 18`) and `.text-primary`/`.text-secondary` via `rgb(var(--color-text-*))`, whereas `server/data.json` and `App.jsx` overwrite `--color-*` with hex strings (`#030712`), breaking RGB-channel utilities.
- Several utility classes referenced in components (`bg-primary`, `bg-surface`, `text-text-primary`, `border-border`, `font-heading`, etc.) are missing from `@theme`.
- `client/index.html` loads Google Fonts (`Inter` and `Outfit`) externally with no pre-paint theme script, no light/dark mode switch, and no theme caching.

V3 introduces a clean **60/30/10** dual-mode (`light` / `dark`) theme engine built on hex CSS variables, computed WCAG-compliant text/surface tokens, 5 verified presets (defaulting to **Midnight Cyan**), self-hosted Fontsource fonts (`Archivo Black` + `Instrument Sans`), and a zero-FOUC pre-paint bootstrap script.

---

## 2. Numbered Requirements & Acceptance Criteria

### R1. 60/30/10 Color Token Architecture

1. The theme store (`themeV3`) defines two palettes (`light` and `dark`), each with:
   - `main` (~60% page background & primary canvas)
   - `secondary` (~30% cards, panels, elevated surfaces, navigation bars)
   - `accent` (~10% primary CTAs, links, active borders, focus highlights)
   - Optional `accentSecondary` and `accentTertiary` (small accents for tags and Flappy Rocket game elements, preserved from legacy `accent-secondary` and `accent-tertiary`).
2. All CSS custom properties are exposed on `:root` (Light mode default) and `[data-theme="dark"]` (Dark mode), using consistent CSS hex color strings (eliminating V2's mixed RGB-channel vs hex mismatch):
   - Core 60/30/10 tokens:
     - `--color-main`
     - `--color-secondary`
     - `--color-accent`
     - `--color-accent-secondary`
     - `--color-accent-tertiary`
   - Computed readable text & UI surface tokens (derived dynamically from active `main`, `secondary`, and `accent` via WCAG 2.1 relative luminance):
     - `--color-text-primary` (highest contrast ink on `main` & `secondary`, `>= 7:1`)
     - `--color-text-secondary` (secondary body ink on `main` & `secondary`, `>= 4.5:1`)
     - `--color-text-muted` (metadata/caption ink on `main` & `secondary`, `>= 4.5:1`)
     - `--color-on-accent` (foreground color on solid `accent` fills such as primary buttons; chooses between dark ink `#0B1220` and `#FFFFFF` for maximum contrast `>= 4.5:1`)
     - `--color-surface` (defaults to `--color-secondary`)
     - `--color-surface-elevated` (subtle lifted tint of `secondary` away from `main`)
     - `--color-border` (subtle border derived with visible separation against `secondary` and `main`)
3. Tailwind v4 `@theme` in `client/src/index.css` maps semantic utilities (`bg-main`, `bg-secondary`, `bg-surface`, `bg-surface-elevated`, `bg-accent`, `text-text-primary`, `text-text-secondary`, `text-text-muted`, `text-on-accent`, `border-border`, `font-display`, `font-body`) directly to these CSS variables.

**Acceptance Criteria:**
- **AC-1.1:** WHEN `data-theme` switches between absent/`"light"` and `"dark"` on `document.documentElement` THE SYSTEM SHALL resolve `--color-main`, `--color-secondary`, `--color-accent`, `--color-text-primary`, `--color-text-secondary`, `--color-text-muted`, `--color-on-accent`, `--color-surface`, `--color-surface-elevated`, and `--color-border` to valid hex colors for the active mode.
- **AC-1.2:** WHEN a custom `main` or `accent` color is applied THE SYSTEM SHALL recompute `--color-text-primary`, `--color-text-secondary`, and `--color-on-accent` so readable ink maintains `>= 4.5:1` contrast against its target background.

---

### R2. Five Theme Presets & Exact WCAG AA Verification

All 5 presets must be exported from `client/src/theme/presets.js` (and shared with `api/schema.js` / `Admin.jsx`). Default preset: **`midnight-cyan`**.

Verified WCAG 2.1 contrast results (all pairs pass AA `>= 4.5:1` for normal text and `>= 3:1` for large text / UI components):

#### Dark Mode (all pass `>= 4.5:1` on `main` & `secondary`; `--color-on-accent` uses dark main/ink):
| Preset | `main` | `secondary` | `accent` | Accent / Main | Accent / Secondary | `--color-on-accent` |
|---|---|---|---|---|---|---|
| Midnight Cyan (default) | `#0B1220` | `#162033` | `#22D3EE` | `10.36:1` | `9.02:1` | `#0B1220` |
| Ember | `#141010` | `#261C1A` | `#FF7A45` | `7.31:1` | `6.43:1` | `#141010` |
| Forest Mint | `#0D1512` | `#17241F` | `#34D399` | `9.64:1` | `8.35:1` | `#0D1512` |
| Violet Dusk | `#12101C` | `#1F1B33` | `#A78BFA` | `6.91:1` | `6.11:1` | `#12101C` |
| Slate Lime | `#0F1114` | `#1C2026` | `#A3E635` | `12.54:1` | `10.85:1` | `#0F1114` |

#### Light Mode (original accents from `AGENTS.md` failed `4.5:1` for normal text on `secondary` or `#FFFFFF` button text; darkened AA-compliant accents recorded below):
| Preset | `main` | `secondary` | Original Accent | Adjusted Accent | Accent / Main | Accent / Secondary | White (`#FFFFFF`) / Accent |
|---|---|---|---|---|---|---|---|
| Midnight Cyan (default) | `#F5F8FC` | `#E2E9F3` | `#0891B2` | `#0E708A` | `5.32:1` | `4.64:1` | `5.67:1` |
| Ember | `#FBF7F4` | `#F0E4DC` | `#D9531E` | `#B83D0E` | `5.31:1` | `4.54:1` | `5.66:1` |
| Forest Mint | `#F4F9F6` | `#DCEBE3` | `#059669` | `#046C4E` | `6.05:1` | `5.23:1` | `6.44:1` |
| Violet Dusk | `#F7F5FC` | `#E6E0F5` | `#7C3AED` | `#6D28D9` | `6.57:1` | `5.53:1` | `7.10:1` |
| Slate Lime | `#F6F7F8` | `#E3E6EA` | `#4D7C0F` | `#3F6212` | `6.60:1` | `5.65:1` | `7.08:1` |

**Acceptance Criteria:**
- **AC-2.1:** WHEN an automated WCAG test evaluates all 5 presets in both Light and Dark modes THE SYSTEM SHALL verify that `accent` vs `main`, `accent` vs `secondary`, `--color-on-accent` vs `accent`, and computed `--color-text-primary` / `--color-text-secondary` vs `main` & `secondary` all achieve contrast ratios `>= 4.5:1`.

---

### R3. Self-Hosted Fontsource Typography & Licenses

1. Remove the external Google Fonts `<link>` from `client/index.html` and remove the obsolete `"Plus Jakarta Sans"` / `"Outfit"` / `"Inter"` references from `client/src/index.css`.
2. Install `@fontsource/archivo-black` and `@fontsource/instrument-sans` (importing Latin weights `400`, `500`, `600`, `700`).
3. Define CSS font variables:
   - `--font-display: "Archivo Black", system-ui, sans-serif;` (single weight `400`; applied to hero name and large display headings `h1`, `h2`)
   - `--font-body: "Instrument Sans", system-ui, sans-serif;` (applied to body copy and small headings `h3`–`h6` using `font-semibold` `600`)
4. Ensure `@font-face` rules use `font-display: swap` and preload the two Latin WOFF2 files (`Archivo Black` 400 Latin + `Instrument Sans` 400 Latin; see Open Question 1 on hashed asset preload).
5. Commit both SIL Open Font License (OFL 1.1) text files in the repository (e.g., `client/LICENSES/OFL-Archivo-Black.txt` and `client/LICENSES/OFL-Instrument-Sans.txt`).

**Acceptance Criteria:**
- **AC-3.1:** WHEN the built app loads in a browser with network inspection THE SYSTEM SHALL serve `Archivo Black` and `Instrument Sans` WOFF2 font files from self-hosted origin assets with zero requests to `fonts.googleapis.com` or `fonts.gstatic.com`.
- **AC-3.2:** WHEN inspecting CSS `@font-face` rules and `<head>` `<link rel="preload">` tags THE SYSTEM SHALL declare `font-display: swap` and preload the two primary Latin WOFF2 files.
- **AC-3.3:** WHEN checking repository files THE SYSTEM SHALL contain both OFL license files for `Archivo Black` and `Instrument Sans`.

---

### R4. Pre-Paint Theme Bootstrap, Mode Persistence & Caching

1. Add a synchronous inline `<script>` inside `<head>` of `client/index.html` (before stylesheets and React entry):
   - Determine mode: check `localStorage.getItem("theme-mode")`. If `"light"` or `"dark"`, use it; otherwise evaluate `window.matchMedia("(prefers-color-scheme: dark)").matches` (`"dark"` vs `"light"`).
   - Apply `document.documentElement.dataset.theme = mode` and `document.documentElement.style.colorScheme = mode`.
   - Read `localStorage.getItem("theme-v3-cache")`. If valid JSON containing the active mode's palette, immediately apply the CSS custom properties onto `document.documentElement.style` before first paint (falling back to Midnight Cyan CSS defaults defined in `:root` / `[data-theme="dark"]` if cache is absent or corrupt).
2. Provide a reusable theme controller (`client/src/theme/ThemeProvider.jsx` / `themeUtils.js`):
   - `toggleMode()` switches `"light"` <-> `"dark"`, writes `"theme-mode"` to `localStorage`, updates `data-theme`, and applies the active mode's tokens immediately.
   - Listen to `matchMedia("(prefers-color-scheme: dark)")` changes ONLY when the user has not explicitly saved `"theme-mode"`.
   - When `GET /api/portfolio` returns `themeV3` (or legacy `theme` fallback), validate/apply it and update `localStorage.setItem("theme-v3-cache", ...)` (wrapping `localStorage` access in `try/catch` for private-browsing resilience).

**Acceptance Criteria:**
- **AC-4.1:** WHEN a first-time visitor with OS dark mode loads `/` without a saved `"theme-mode"` key THE SYSTEM SHALL set `data-theme="dark"` in the pre-paint inline script before React mounts.
- **AC-4.2:** WHEN a visitor toggles the theme switch and reloads the page THE SYSTEM SHALL persist their chosen mode in `localStorage` (`"theme-mode"`) and restore it before first paint without flashing the opposite theme.
- **AC-4.3:** WHEN `"theme-v3-cache"` exists in `localStorage` and the network is slow or offline THE SYSTEM SHALL apply the cached `themeV3` colors on initial paint and recover gracefully if the cached JSON is malformed.

---

### R5. Admin Contrast Warning Rule

In `client/src/theme/contrast.js` (reused by `Admin.jsx` `ThemeTab` and unit tests):
- Provide `getContrastRatio(hexA, hexB)` using WCAG 2.1 relative luminance (`L = 0.2126*R + 0.7152*G + 0.0722*B`).
- Evaluate each mode (`light` and `dark`) for:
  1. `accent` against `main` (`>= 4.5:1`)
  2. `accent` against `secondary` (`>= 4.5:1`)
  3. Computed `--color-on-accent` against `accent` (`>= 4.5:1`)
  4. Computed `--color-text-primary` and `--color-text-secondary` against `main` and `secondary` (`>= 4.5:1`)
- In Admin `ThemeTab`, render an accessible warning alert listing each failing pair and its numeric ratio whenever any check falls below `4.5:1` (or `3.0:1` for large/UI-only warnings).

**Acceptance Criteria:**
- **AC-5.1:** WHEN an admin enters a custom light-mode accent such as `#22D3EE` on `#F5F8FC` THE SYSTEM SHALL compute the contrast ratio (`< 4.5:1`) and display a visible contrast warning identifying the failing pair and ratio.

---

## 3. Task List

| Task ID | Summary | Owner | Dependencies |
|---|---|---|---|
| `TH-01` | Create `client/src/theme/presets.js`, `contrast.js`, and `tokens.js` (60/30/10 computation + WCAG helpers) + unit tests | `theme-agent` | Spec approval |
| `TH-02` | Install `@fontsource/archivo-black` and `@fontsource/instrument-sans`, configure `--font-display`/`--font-body`, preload Latin WOFF2, add OFL licenses | `theme-agent` | Spec approval |
| `TH-03` | Refactor `client/src/index.css` `@theme` / `:root` / `[data-theme="dark"]` variables (fix hex vs RGB mismatch and missing utility classes) | `theme-agent` | `TH-01`, `TH-02` |
| `TH-04` | Add pre-paint inline script in `client/index.html` and implement `ThemeProvider` (OS preference, toggle persistence, `localStorage` caching) | `theme-agent` | `TH-01`, `TH-03` |

---

## 4. Open Questions for Human Approval

1. **Light Mode Adjusted Accents:** Do you approve the darkened light-mode accent colors (`#0E708A`, `#B83D0E`, `#046C4E`, `#6D28D9`, `#3F6212`) recorded in R2 so every preset passes WCAG AA `>= 4.5:1`?
2. **Preloading Fontsource Latin WOFF2 Files:** Because Vite appends content hashes to imported `@fontsource/*` WOFF2 assets in production builds, should we copy the two primary Latin WOFF2 files to `client/public/fonts/` for static `<link rel="preload">` tags in `client/index.html`, or inject the hashed `<link rel="preload">` tags via a Vite build plugin?
