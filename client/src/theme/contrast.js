const HEX_SHORTHAND_RE = /^#?([0-9A-Fa-f]{3})$/;
const HEX_FULL_RE = /^#?([0-9A-Fa-f]{6})$/;
const WCAG_AA_NORMAL_TEXT = 4.5;

/**
 * Parse a #RGB or #RRGGBB hex color string into 0-255 RGB channels.
 * Returns null if the input is not a valid hex color.
 */
export function hexToRgb(hex) {
  if (typeof hex !== "string") {
    return null;
  }

  const trimmed = hex.trim();
  const shortMatch = HEX_SHORTHAND_RE.exec(trimmed);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].split("").map((ch) => parseInt(ch + ch, 16));
    return { r, g, b };
  }

  const fullMatch = HEX_FULL_RE.exec(trimmed);
  if (!fullMatch) {
    return null;
  }

  const value = fullMatch[1];
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}

/**
 * Normalize a hex string to uppercase #RRGGBB format, falling back if invalid.
 */
export function normalizeHex(hex, fallback = "#000000") {
  const rgb = hexToRgb(hex) ?? hexToRgb(fallback) ?? { r: 0, g: 0, b: 0 };
  const toByte = (n) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toByte(rgb.r)}${toByte(rgb.g)}${toByte(rgb.b)}`;
}

/**
 * Linearly interpolate between two hex colors (weight 0 = hexA, 1 = hexB).
 */
export function mixHex(hexA, hexB, weight = 0.5) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  if (!a || !b) {
    return normalizeHex(hexA, "#000000");
  }

  const t = Math.max(0, Math.min(1, weight));
  const toByte = (n) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();

  const r = a.r + (b.r - a.r) * t;
  const g = a.g + (b.g - a.g) * t;
  const bl = a.b + (b.b - a.b) * t;
  return `#${toByte(r)}${toByte(g)}${toByte(bl)}`;
}

function linearizeChannel(channel) {
  const srgb = channel / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

/**
 * Compute WCAG 2.1 relative luminance in [0, 1] for a hex color.
 * Returns null if the hex string is invalid.
 */
export function getRelativeLuminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) {
    return null;
  }

  const r = linearizeChannel(rgb.r);
  const g = linearizeChannel(rgb.g);
  const b = linearizeChannel(rgb.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Compute WCAG 2.1 contrast ratio in [1, 21] between two hex colors.
 * Returns 0 if either color is invalid.
 */
export function getContrastRatio(hexA, hexB) {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  if (lumA === null || lumB === null) {
    return 0;
  }

  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Choose the candidate foreground color with the highest contrast against bgHex.
 */
export function pickReadableInk(bgHex, candidates = ["#0B1220", "#FFFFFF"]) {
  const pool =
    Array.isArray(candidates) && candidates.length > 0
      ? candidates
      : ["#0B1220", "#FFFFFF"];

  let bestCandidate = pool[0];
  let bestRatio = -1;

  for (const candidate of pool) {
    const ratio = getContrastRatio(candidate, bgHex);
    if (ratio > bestRatio) {
      bestRatio = ratio;
      bestCandidate = candidate;
    }
  }

  return normalizeHex(bestCandidate, "#FFFFFF");
}

function minContrastAgainstSurfaces(fgHex, mainHex, secondaryHex) {
  return Math.min(
    getContrastRatio(fgHex, mainHex),
    getContrastRatio(fgHex, secondaryHex)
  );
}

function findSoftenedInk(textPrimary, mainHex, secondaryHex, targetRatio, maxMix) {
  const maxContrast = minContrastAgainstSurfaces(textPrimary, mainHex, secondaryHex);
  if (maxContrast <= targetRatio) {
    return textPrimary;
  }

  let low = 0;
  let high = maxMix;
  let best = textPrimary;

  // Binary search toward secondary so derived inks inherit palette temperature while preserving AA contrast.
  for (let i = 0; i < 24; i += 1) {
    const mid = (low + high) / 2;
    const candidate = mixHex(textPrimary, secondaryHex, mid);
    const ratio = minContrastAgainstSurfaces(candidate, mainHex, secondaryHex);
    if (ratio >= targetRatio) {
      best = candidate;
      low = mid;
    } else {
      high = mid;
    }
  }

  return best;
}

/**
 * Derive readable primary, secondary, muted, and on-accent ink colors from a palette.
 */
export function deriveReadableInks(palette, mode = "light") {
  const fallbackMain = mode === "dark" ? "#0B1220" : "#F5F8FC";
  const fallbackSecondary = mode === "dark" ? "#162033" : "#E2E9F3";
  const fallbackAccent = mode === "dark" ? "#22D3EE" : "#0E708A";

  const main = normalizeHex(palette?.main, fallbackMain);
  const secondary = normalizeHex(palette?.secondary, fallbackSecondary);
  const accent = normalizeHex(palette?.accent, fallbackAccent);

  const mainLum = getRelativeLuminance(main) ?? (mode === "dark" ? 0 : 1);
  const preferredPrimary =
    mainLum < 0.5 ? ["#F8FAFC", "#FFFFFF"] : ["#0B1220", "#000000"];
  const allPrimaryCandidates = ["#F8FAFC", "#FFFFFF", "#0B1220", "#000000"];

  let textPrimary = null;
  for (const candidate of preferredPrimary) {
    if (minContrastAgainstSurfaces(candidate, main, secondary) >= 7) {
      textPrimary = candidate;
      break;
    }
  }

  if (!textPrimary) {
    let bestScore = -1;
    for (const candidate of allPrimaryCandidates) {
      const score = minContrastAgainstSurfaces(candidate, main, secondary);
      if (score > bestScore) {
        bestScore = score;
        textPrimary = candidate;
      }
    }
  }

  const maxPrimaryRatio = minContrastAgainstSurfaces(textPrimary, main, secondary);
  const secondaryTarget = Math.min(7.5, Math.max(4.6, maxPrimaryRatio * 0.65));
  const textSecondary = findSoftenedInk(
    textPrimary,
    main,
    secondary,
    secondaryTarget,
    0.65
  );
  const textMuted = findSoftenedInk(textPrimary, main, secondary, 4.75, 0.78);

  const darkAccentInk = mainLum < 0.02 ? main : "#0B1220";
  const onAccent = pickReadableInk(accent, [darkAccentInk, "#FFFFFF"]);

  return {
    main,
    secondary,
    accent,
    textPrimary,
    textSecondary,
    textMuted,
    onAccent,
  };
}

/**
 * Evaluate a light or dark palette against WCAG AA (>= 4.5:1) rules.
 * Returns { passesAA, warnings: [{ pair, fg, bg, ratio, required }] }.
 */
export function evaluatePaletteContrast(palette, mode = "light") {
  const {
    main,
    secondary,
    accent,
    textPrimary,
    textSecondary,
    onAccent,
  } = deriveReadableInks(palette, mode);

  const checks = [
    { pair: "accent / main", fg: accent, bg: main, required: WCAG_AA_NORMAL_TEXT },
    {
      pair: "accent / secondary",
      fg: accent,
      bg: secondary,
      required: WCAG_AA_NORMAL_TEXT,
    },
    {
      pair: "on-accent / accent",
      fg: onAccent,
      bg: accent,
      required: WCAG_AA_NORMAL_TEXT,
    },
    {
      pair: "text-primary / main",
      fg: textPrimary,
      bg: main,
      required: WCAG_AA_NORMAL_TEXT,
    },
    {
      pair: "text-primary / secondary",
      fg: textPrimary,
      bg: secondary,
      required: WCAG_AA_NORMAL_TEXT,
    },
    {
      pair: "text-secondary / main",
      fg: textSecondary,
      bg: main,
      required: WCAG_AA_NORMAL_TEXT,
    },
    {
      pair: "text-secondary / secondary",
      fg: textSecondary,
      bg: secondary,
      required: WCAG_AA_NORMAL_TEXT,
    },
  ];

  const warnings = [];
  for (const check of checks) {
    const rawRatio = getContrastRatio(check.fg, check.bg);
    if (rawRatio < check.required) {
      warnings.push({
        pair: check.pair,
        fg: check.fg,
        bg: check.bg,
        ratio: Number(rawRatio.toFixed(2)),
        required: check.required,
      });
    }
  }

  return {
    passesAA: warnings.length === 0,
    warnings,
  };
}
