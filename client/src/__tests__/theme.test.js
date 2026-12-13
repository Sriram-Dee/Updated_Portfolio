import {
  DEFAULT_THEME_V3,
  THEME_PRESETS,
} from "../theme/presets";
import {
  evaluatePaletteContrast,
  getContrastRatio,
  getRelativeLuminance,
  hexToRgb,
  pickReadableInk,
} from "../theme/contrast";
import { computeThemeTokens } from "../theme/tokens";

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

const EXPECTED_PRESET_IDS = [
  "midnight-cyan",
  "ember",
  "forest-mint",
  "violet-dusk",
  "slate-lime",
];

const REQUIRED_TOKEN_KEYS = [
  "--color-main",
  "--color-secondary",
  "--color-accent",
  "--color-accent-secondary",
  "--color-accent-tertiary",
  "--color-text-primary",
  "--color-text-secondary",
  "--color-text-muted",
  "--color-on-accent",
  "--color-surface",
  "--color-surface-elevated",
  "--color-border",
];

describe("Theme Presets & Default V3 Theme (R2)", () => {
  it("exports all 5 expected presets and defaults to midnight-cyan", () => {
    expect(Object.keys(THEME_PRESETS).sort()).toEqual(
      [...EXPECTED_PRESET_IDS].sort()
    );
    expect(DEFAULT_THEME_V3.preset).toBe("midnight-cyan");
    expect(DEFAULT_THEME_V3.light).toEqual(
      THEME_PRESETS["midnight-cyan"].light
    );
    expect(DEFAULT_THEME_V3.dark).toEqual(
      THEME_PRESETS["midnight-cyan"].dark
    );
  });

  it("includes approved AA-compliant light mode accents and dark mode colors", () => {
    expect(THEME_PRESETS["midnight-cyan"].light.accent.toUpperCase()).toBe(
      "#0E708A"
    );
    expect(THEME_PRESETS.ember.light.accent.toUpperCase()).toBe("#B83D0E");
    expect(THEME_PRESETS["forest-mint"].light.accent.toUpperCase()).toBe(
      "#046C4E"
    );
    expect(THEME_PRESETS["violet-dusk"].light.accent.toUpperCase()).toBe(
      "#6D28D9"
    );
    expect(THEME_PRESETS["slate-lime"].light.accent.toUpperCase()).toBe(
      "#3F6212"
    );
  });

  it.each(EXPECTED_PRESET_IDS)(
    "preset %s passes WCAG AA (>= 4.5:1) in both light and dark modes",
    (presetId) => {
      const preset = THEME_PRESETS[presetId];
      expect(preset).toBeDefined();

      for (const mode of ["light", "dark"]) {
        const palette = preset[mode];
        const tokens = computeThemeTokens(palette, mode);
        const evaluation = evaluatePaletteContrast(palette, mode);

        expect(evaluation.passesAA).toBe(true);
        expect(evaluation.warnings).toEqual([]);

        // Accent vs main & secondary
        expect(
          getContrastRatio(palette.accent, palette.main)
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          getContrastRatio(palette.accent, palette.secondary)
        ).toBeGreaterThanOrEqual(4.5);

        // Computed --color-on-accent vs accent
        expect(
          getContrastRatio(tokens["--color-on-accent"], palette.accent)
        ).toBeGreaterThanOrEqual(4.5);

        // Computed --color-text-primary & --color-text-secondary vs main & secondary
        expect(
          getContrastRatio(tokens["--color-text-primary"], palette.main)
        ).toBeGreaterThanOrEqual(7);
        expect(
          getContrastRatio(tokens["--color-text-primary"], palette.secondary)
        ).toBeGreaterThanOrEqual(7);
        expect(
          getContrastRatio(tokens["--color-text-secondary"], palette.main)
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          getContrastRatio(tokens["--color-text-secondary"], palette.secondary)
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          getContrastRatio(tokens["--color-text-muted"], palette.main)
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          getContrastRatio(tokens["--color-text-muted"], palette.secondary)
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  );
});

describe("WCAG Contrast Utilities & Warnings (R5)", () => {
  it("parses 3-digit and 6-digit hex strings and rejects invalid values", () => {
    expect(hexToRgb("#0B1220")).toEqual({ r: 11, g: 18, b: 32 });
    expect(hexToRgb("#fff")).toEqual({ r: 255, g: 255, b: 255 });
    expect(hexToRgb("not-a-hex")).toBeNull();
    expect(hexToRgb("")).toBeNull();
  });

  it("computes WCAG relative luminance and contrast ratio accurately", () => {
    expect(getRelativeLuminance("#000000")).toBe(0);
    expect(getRelativeLuminance("#FFFFFF")).toBe(1);
    expect(getContrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 2);
    expect(getContrastRatio("#22D3EE", "#0B1220")).toBeCloseTo(10.36, 1);
    expect(getContrastRatio("#0E708A", "#F5F8FC")).toBeCloseTo(5.32, 1);
  });

  it("picks the highest-contrast readable ink candidate", () => {
    expect(pickReadableInk("#22D3EE", ["#0B1220", "#FFFFFF"])).toBe("#0B1220");
    expect(pickReadableInk("#0E708A", ["#0B1220", "#FFFFFF"])).toBe("#FFFFFF");
  });

  it("warns with pair name and numeric ratio for custom low-contrast accent", () => {
    const lowContrastPalette = {
      main: "#F5F8FC",
      secondary: "#E2E9F3",
      accent: "#22D3EE",
    };

    const result = evaluatePaletteContrast(lowContrastPalette, "light");

    expect(result.passesAA).toBe(false);
    expect(result.warnings.length).toBeGreaterThanOrEqual(2);

    const mainWarning = result.warnings.find((w) =>
      w.pair.toLowerCase().includes("main")
    );
    const secondaryWarning = result.warnings.find((w) =>
      w.pair.toLowerCase().includes("secondary")
    );

    expect(mainWarning).toBeDefined();
    expect(mainWarning.fg).toBe("#22D3EE");
    expect(mainWarning.bg).toBe("#F5F8FC");
    expect(typeof mainWarning.ratio).toBe("number");
    expect(mainWarning.ratio).toBeLessThan(4.5);
    expect(mainWarning.required).toBe(4.5);

    expect(secondaryWarning).toBeDefined();
    expect(typeof secondaryWarning.ratio).toBe("number");
    expect(secondaryWarning.ratio).toBeLessThan(4.5);
  });
});

describe("60/30/10 Token Computation (R1)", () => {
  it("produces valid #RRGGBB hex colors for all required CSS custom properties", () => {
    for (const preset of Object.values(THEME_PRESETS)) {
      for (const mode of ["light", "dark"]) {
        const tokens = computeThemeTokens(preset[mode], mode);

        for (const key of REQUIRED_TOKEN_KEYS) {
          expect(tokens[key]).toMatch(HEX_COLOR_RE);
        }

        expect(tokens["--color-surface"]).toBe(tokens["--color-secondary"]);
      }
    }
  });

  it("dynamically recomputes readable text and on-accent inks for custom palettes", () => {
    const customLight = {
      main: "#FEF3C7",
      secondary: "#FDE68A",
      accent: "#1D4ED8",
    };
    const lightTokens = computeThemeTokens(customLight, "light");

    for (const key of REQUIRED_TOKEN_KEYS) {
      expect(lightTokens[key]).toMatch(HEX_COLOR_RE);
    }
    expect(
      getContrastRatio(lightTokens["--color-text-primary"], customLight.main)
    ).toBeGreaterThanOrEqual(7);
    expect(
      getContrastRatio(lightTokens["--color-text-secondary"], customLight.secondary)
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getContrastRatio(lightTokens["--color-on-accent"], customLight.accent)
    ).toBeGreaterThanOrEqual(4.5);

    const customDark = {
      main: "#111827",
      secondary: "#1F2937",
      accent: "#FACC15",
    };
    const darkTokens = computeThemeTokens(customDark, "dark");

    expect(
      getContrastRatio(darkTokens["--color-text-primary"], customDark.main)
    ).toBeGreaterThanOrEqual(7);
    expect(
      getContrastRatio(darkTokens["--color-text-secondary"], customDark.secondary)
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getContrastRatio(darkTokens["--color-on-accent"], customDark.accent)
    ).toBeGreaterThanOrEqual(4.5);
  });
});
