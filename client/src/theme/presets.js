/**
 * Five WCAG AA-verified 60/30/10 theme presets (light & dark modes).
 * Default preset: "midnight-cyan".
 */
export const THEME_PRESETS = {
  "midnight-cyan": {
    id: "midnight-cyan",
    label: "Midnight Cyan",
    light: {
      main: "#F5F8FC",
      secondary: "#E2E9F3",
      accent: "#0E708A",
      accentSecondary: "#0F766E",
      accentTertiary: "#BE185D",
    },
    dark: {
      main: "#0B1220",
      secondary: "#162033",
      accent: "#22D3EE",
      accentSecondary: "#2DD4BF",
      accentTertiary: "#F472B6",
    },
  },
  ember: {
    id: "ember",
    label: "Ember",
    light: {
      main: "#FBF7F4",
      secondary: "#F0E4DC",
      accent: "#B83D0E",
      accentSecondary: "#B45309",
      accentTertiary: "#BE123C",
    },
    dark: {
      main: "#141010",
      secondary: "#261C1A",
      accent: "#FF7A45",
      accentSecondary: "#FBBF24",
      accentTertiary: "#FB7185",
    },
  },
  "forest-mint": {
    id: "forest-mint",
    label: "Forest Mint",
    light: {
      main: "#F4F9F6",
      secondary: "#DCEBE3",
      accent: "#046C4E",
      accentSecondary: "#0E7490",
      accentTertiary: "#B45309",
    },
    dark: {
      main: "#0D1512",
      secondary: "#17241F",
      accent: "#34D399",
      accentSecondary: "#22D3EE",
      accentTertiary: "#FBBF24",
    },
  },
  "violet-dusk": {
    id: "violet-dusk",
    label: "Violet Dusk",
    light: {
      main: "#F7F5FC",
      secondary: "#E6E0F5",
      accent: "#6D28D9",
      accentSecondary: "#0F766E",
      accentTertiary: "#BE185D",
    },
    dark: {
      main: "#12101C",
      secondary: "#1F1B33",
      accent: "#A78BFA",
      accentSecondary: "#2DD4BF",
      accentTertiary: "#F472B6",
    },
  },
  "slate-lime": {
    id: "slate-lime",
    label: "Slate Lime",
    light: {
      main: "#F6F7F8",
      secondary: "#E3E6EA",
      accent: "#3F6212",
      accentSecondary: "#0369A1",
      accentTertiary: "#C2410C",
    },
    dark: {
      main: "#0F1114",
      secondary: "#1C2026",
      accent: "#A3E635",
      accentSecondary: "#38BDF8",
      accentTertiary: "#FB923C",
    },
  },
};

export const PRESET_IDS = Object.keys(THEME_PRESETS);

export const DEFAULT_THEME_V3 = {
  preset: "midnight-cyan",
  light: { ...THEME_PRESETS["midnight-cyan"].light },
  dark: { ...THEME_PRESETS["midnight-cyan"].dark },
};
