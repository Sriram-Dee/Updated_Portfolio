import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { DEFAULT_THEME_V3, THEME_PRESETS } from "./presets";
import { normalizeHex } from "./contrast";
import { computeThemeTokens } from "./tokens";

const THEME_MODE_KEY = "theme-mode";
const THEME_V3_CACHE_KEY = "theme-v3-cache";
const DARK_MEDIA_QUERY = "(prefers-color-scheme: dark)";

const ThemeContext = createContext(null);

function safeGetStorage(key) {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return null;
    }
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorage(key, value) {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return false;
    }
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function getSystemDarkPreference() {
  try {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return false;
    }
    return Boolean(window.matchMedia(DARK_MEDIA_QUERY)?.matches);
  } catch {
    return false;
  }
}

function normalizePalette(palette, fallback) {
  const src = palette && typeof palette === "object" ? palette : {};
  return {
    main: normalizeHex(src.main, fallback.main),
    secondary: normalizeHex(src.secondary, fallback.secondary),
    accent: normalizeHex(src.accent, fallback.accent),
    accentSecondary: normalizeHex(
      src.accentSecondary,
      fallback.accentSecondary
    ),
    accentTertiary: normalizeHex(src.accentTertiary, fallback.accentTertiary),
  };
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizeThemeV3(rawThemeV3, legacyTheme) {
  if (isPlainObject(rawThemeV3)) {
    const candidate = isPlainObject(rawThemeV3.themeV3)
      ? rawThemeV3.themeV3
      : rawThemeV3;

    if (
      isPlainObject(candidate.light) ||
      isPlainObject(candidate.dark) ||
      typeof candidate.preset === "string"
    ) {
      const basePreset =
        typeof candidate.preset === "string" && THEME_PRESETS[candidate.preset]
          ? THEME_PRESETS[candidate.preset]
          : DEFAULT_THEME_V3;

      const preset =
        typeof candidate.preset === "string" &&
        (THEME_PRESETS[candidate.preset] || candidate.preset === "custom")
          ? candidate.preset
          : isPlainObject(candidate.light) || isPlainObject(candidate.dark)
            ? "custom"
            : DEFAULT_THEME_V3.preset;

      return {
        preset,
        light: normalizePalette(candidate.light, basePreset.light),
        dark: normalizePalette(candidate.dark, basePreset.dark),
      };
    }
  }

  if (isPlainObject(legacyTheme)) {
    const fallbackDark = DEFAULT_THEME_V3.dark;
    return {
      preset: "custom",
      light: { ...DEFAULT_THEME_V3.light },
      dark: {
        main: normalizeHex(legacyTheme.primary, fallbackDark.main),
        secondary: normalizeHex(legacyTheme.secondary, fallbackDark.secondary),
        accent: normalizeHex(legacyTheme.accent, fallbackDark.accent),
        accentSecondary: normalizeHex(
          legacyTheme["accent-secondary"],
          fallbackDark.accentSecondary
        ),
        accentTertiary: normalizeHex(
          legacyTheme["accent-tertiary"],
          fallbackDark.accentTertiary
        ),
      },
    };
  }

  return {
    preset: DEFAULT_THEME_V3.preset,
    light: { ...DEFAULT_THEME_V3.light },
    dark: { ...DEFAULT_THEME_V3.dark },
  };
}

function readCachedThemeV3() {
  const raw = safeGetStorage(THEME_V3_CACHE_KEY);
  if (!raw) {
    return normalizeThemeV3(DEFAULT_THEME_V3);
  }
  try {
    const parsed = JSON.parse(raw);
    return normalizeThemeV3(parsed);
  } catch {
    return normalizeThemeV3(DEFAULT_THEME_V3);
  }
}

function applyDocumentTheme(mode, tokens) {
  if (typeof document === "undefined" || !document.documentElement) {
    return;
  }
  const root = document.documentElement;
  if (root.dataset.theme !== mode) {
    root.dataset.theme = mode;
  }
  if (root.style.colorScheme !== mode) {
    root.style.colorScheme = mode;
  }

  for (const [prop, value] of Object.entries(tokens)) {
    if (root.style.getPropertyValue(prop) !== value) {
      root.style.setProperty(prop, value);
    }
  }
  if (
    tokens["--color-main"] &&
    root.style.getPropertyValue("--color-primary") !== tokens["--color-main"]
  ) {
    root.style.setProperty("--color-primary", tokens["--color-main"]);
  }
}

function resolveInitialModeState(initialMode) {
  if (initialMode === "light" || initialMode === "dark") {
    return { mode: initialMode, explicit: true };
  }
  const saved = safeGetStorage(THEME_MODE_KEY);
  if (saved === "light" || saved === "dark") {
    return { mode: saved, explicit: true };
  }
  return {
    mode: getSystemDarkPreference() ? "dark" : "light",
    explicit: false,
  };
}

/**
 * Provides dual-mode 60/30/10 theme state, OS dark-mode tracking, persistence, and caching.
 */
export function ThemeProvider({ children, initialThemeV3, initialMode }) {
  const initialModeInfo = resolveInitialModeState(initialMode);
  const [mode, setModeState] = useState(initialModeInfo.mode);
  const [hasExplicitPreference, setHasExplicitPreference] = useState(
    initialModeInfo.explicit
  );
  const [themeV3, setThemeV3] = useState(() =>
    initialThemeV3 ? normalizeThemeV3(initialThemeV3) : readCachedThemeV3()
  );

  const modeRef = useRef(mode);
  const themeV3Ref = useRef(themeV3);
  const hasExplicitRef = useRef(hasExplicitPreference);

  modeRef.current = mode;
  themeV3Ref.current = themeV3;
  hasExplicitRef.current = hasExplicitPreference;

  const tokens = useMemo(
    () => computeThemeTokens(themeV3[mode], mode),
    [themeV3, mode]
  );

  useEffect(() => {
    applyDocumentTheme(mode, tokens);
  }, [mode, tokens]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }

    const mediaQuery = window.matchMedia(DARK_MEDIA_QUERY);
    if (!mediaQuery) {
      return undefined;
    }

    const handleChange = (event) => {
      // Respect explicit user choice over subsequent OS color-scheme changes.
      const saved = safeGetStorage(THEME_MODE_KEY);
      if (hasExplicitRef.current || saved === "light" || saved === "dark") {
        return;
      }

      const nextMode = event.matches ? "dark" : "light";
      modeRef.current = nextMode;
      const nextTokens = computeThemeTokens(themeV3Ref.current[nextMode], nextMode);
      applyDocumentTheme(nextMode, nextTokens);
      setModeState(nextMode);
    };

    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }

    if (typeof mediaQuery.addListener === "function") {
      mediaQuery.addListener(handleChange);
      return () => mediaQuery.removeListener(handleChange);
    }

    return undefined;
  }, []);

  const setMode = useCallback((nextMode) => {
    const resolvedMode = nextMode === "dark" ? "dark" : "light";
    hasExplicitRef.current = true;
    modeRef.current = resolvedMode;
    safeSetStorage(THEME_MODE_KEY, resolvedMode);

    const nextTokens = computeThemeTokens(
      themeV3Ref.current[resolvedMode],
      resolvedMode
    );
    applyDocumentTheme(resolvedMode, nextTokens);
    setHasExplicitPreference(true);
    setModeState(resolvedMode);
  }, []);

  const toggleMode = useCallback(() => {
    const nextMode = modeRef.current === "dark" ? "light" : "dark";
    setMode(nextMode);
  }, [setMode]);

  const applyThemeV3 = useCallback((nextThemeV3, legacyTheme) => {
    const normalized = normalizeThemeV3(nextThemeV3, legacyTheme);
    const lightTokens = computeThemeTokens(normalized.light, "light");
    const darkTokens = computeThemeTokens(normalized.dark, "dark");

    themeV3Ref.current = normalized;
    const activeMode = modeRef.current;
    const activeTokens = activeMode === "dark" ? darkTokens : lightTokens;

    applyDocumentTheme(activeMode, activeTokens);
    safeSetStorage(
      THEME_V3_CACHE_KEY,
      JSON.stringify({
        themeV3: normalized,
        tokens: {
          light: lightTokens,
          dark: darkTokens,
        },
      })
    );

    setThemeV3(normalized);
    return normalized;
  }, []);

  const resetTheme = useCallback(() => {
    return applyThemeV3(DEFAULT_THEME_V3);
  }, [applyThemeV3]);

  const value = useMemo(
    () => ({
      mode,
      setMode,
      toggleMode,
      themeV3,
      tokens,
      applyThemeV3,
      resetTheme,
      hasExplicitPreference,
    }),
    [
      mode,
      setMode,
      toggleMode,
      themeV3,
      tokens,
      applyThemeV3,
      resetTheme,
      hasExplicitPreference,
    ]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
