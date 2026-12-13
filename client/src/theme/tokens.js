import { DEFAULT_THEME_V3 } from "./presets";
import {
  deriveReadableInks,
  getRelativeLuminance,
  mixHex,
  normalizeHex,
} from "./contrast";

/**
 * Compute all V3 60/30/10 CSS custom properties for a given palette and mode.
 * Every derived text, surface, border, and on-accent token is a #RRGGBB hex string.
 */
export function computeThemeTokens(palette = {}, mode = "light") {
  const activeMode = mode === "dark" ? "dark" : "light";
  const defaults = DEFAULT_THEME_V3[activeMode];

  const {
    main,
    secondary,
    accent,
    textPrimary,
    textSecondary,
    textMuted,
    onAccent,
  } = deriveReadableInks(
    {
      main: palette.main ?? defaults.main,
      secondary: palette.secondary ?? defaults.secondary,
      accent: palette.accent ?? defaults.accent,
    },
    activeMode
  );

  const accentSecondary = normalizeHex(
    palette.accentSecondary,
    defaults.accentSecondary
  );
  const accentTertiary = normalizeHex(
    palette.accentTertiary,
    defaults.accentTertiary
  );

  const isDarkSurface =
    (getRelativeLuminance(main) ?? (activeMode === "dark" ? 0 : 1)) < 0.5;
  const surfaceElevated = isDarkSurface
    ? mixHex(secondary, "#FFFFFF", 0.08)
    : mixHex(secondary, "#FFFFFF", 0.55);
  const border = mixHex(secondary, textPrimary, 0.16);

  return {
    "--color-main": main,
    "--color-secondary": secondary,
    "--color-accent": accent,
    "--color-accent-secondary": accentSecondary,
    "--color-accent-tertiary": accentTertiary,
    "--color-text-primary": textPrimary,
    "--color-text-secondary": textSecondary,
    "--color-text-muted": textMuted,
    "--color-on-accent": onAccent,
    "--color-surface": secondary,
    "--color-surface-elevated": surfaceElevated,
    "--color-border": border,
  };
}
