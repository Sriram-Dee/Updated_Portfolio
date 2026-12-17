import fs from "node:fs";
import path from "node:path";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, useTheme } from "../theme/ThemeProvider";
import { DEFAULT_THEME_V3, THEME_PRESETS } from "../theme/presets";
import { computeThemeTokens } from "../theme/tokens";

const INDEX_HTML_PATH = path.resolve(process.cwd(), "index.html");

function createMatchMediaMock(initialDark = false) {
  let matches = initialDark;
  const listeners = new Set();

  const mql = {
    get matches() {
      return matches;
    },
    media: "(prefers-color-scheme: dark)",
    onchange: null,
    addEventListener: vi.fn((event, cb) => {
      if (event === "change") {
        listeners.add(cb);
      }
    }),
    removeEventListener: vi.fn((event, cb) => {
      if (event === "change") {
        listeners.delete(cb);
      }
    }),
    addListener: vi.fn((cb) => {
      listeners.add(cb);
    }),
    removeListener: vi.fn((cb) => {
      listeners.delete(cb);
    }),
    dispatchEvent: vi.fn(),
  };

  const matchMedia = vi.fn(() => mql);

  const setDark = (nextDark) => {
    matches = nextDark;
    const event = { matches: nextDark, media: mql.media };
    for (const cb of [...listeners]) {
      cb(event);
    }
  };

  return { matchMedia, setDark, mql };
}

function resetDocumentTheme() {
  delete document.documentElement.dataset.theme;
  document.documentElement.removeAttribute("style");
  localStorage.clear();
}

function extractInlineThemeScript(html) {
  const match = html.match(/<head[^>]*>[\s\S]*?<script>([\s\S]*?)<\/script>[\s\S]*?<\/head>/i);
  return match ? match[1] : null;
}

function ThemeConsumer({ onReady }) {
  const theme = useTheme();
  onReady?.(theme);
  return (
    <div>
      <span data-testid="mode">{theme.mode}</span>
      <span data-testid="preset">{theme.themeV3.preset}</span>
      <button type="button" onClick={theme.toggleMode}>
        Toggle Theme
      </button>
    </div>
  );
}

describe("Pre-paint inline script & head tags (client/index.html)", () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    resetDocumentTheme();
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
    resetDocumentTheme();
  });

  it("includes font preloads, preserves SH-01 meta tags, and embeds a synchronous inline script", () => {
    const html = fs.readFileSync(INDEX_HTML_PATH, "utf8");

    expect(html).toContain('name="robots" content="index, follow"');
    expect(html).toContain('rel="canonical"');
    expect(html).toContain('name="description"');
    expect(html).toContain('property="og:title"');
    expect(html).toContain('property="og:url"');
    expect(html).toContain(
      'href="/fonts/archivo-black-latin-400-normal.woff2"'
    );
    expect(html).toContain(
      'href="/fonts/instrument-sans-latin-400-normal.woff2"'
    );
    expect(html).toMatch(/rel="preload"[^>]*as="font"[^>]*type="font\/woff2"/);
    expect(html).not.toContain("fonts.googleapis.com");
    expect(html).not.toContain("fonts.gstatic.com");

    const scriptContent = extractInlineThemeScript(html);
    expect(scriptContent).toBeTruthy();
  });

  it("sets data-theme='dark' on first visit when OS prefers dark mode (AC-4.1)", () => {
    const { matchMedia } = createMatchMediaMock(true);
    window.matchMedia = matchMedia;

    const html = fs.readFileSync(INDEX_HTML_PATH, "utf8");
    const scriptContent = extractInlineThemeScript(html);
    expect(scriptContent).toBeTruthy();

    new Function(scriptContent)();

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
  });

  it("restores saved theme-mode before paint and applies cached theme-v3-cache tokens (AC-4.2, AC-4.3)", () => {
    const { matchMedia } = createMatchMediaMock(true);
    window.matchMedia = matchMedia;

    localStorage.setItem("theme-mode", "light");
    const ember = THEME_PRESETS.ember;
    const cached = {
      themeV3: { preset: "ember", light: ember.light, dark: ember.dark },
      tokens: {
        light: computeThemeTokens(ember.light, "light"),
        dark: computeThemeTokens(ember.dark, "dark"),
      },
    };
    localStorage.setItem("theme-v3-cache", JSON.stringify(cached));

    const html = fs.readFileSync(INDEX_HTML_PATH, "utf8");
    const scriptContent = extractInlineThemeScript(html);
    expect(scriptContent).toBeTruthy();

    new Function(scriptContent)();

    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.documentElement.style.colorScheme).toBe("light");
    expect(
      document.documentElement.style.getPropertyValue("--color-main")
    ).toBe(ember.light.main);
    expect(
      document.documentElement.style.getPropertyValue("--color-accent")
    ).toBe(ember.light.accent);
    expect(
      document.documentElement.style.getPropertyValue("--color-text-primary")
    ).toBe(cached.tokens.light["--color-text-primary"]);
  });

  it("recovers gracefully in pre-paint script when theme-v3-cache is malformed or localStorage throws", () => {
    const { matchMedia } = createMatchMediaMock(true);
    window.matchMedia = matchMedia;
    localStorage.setItem("theme-v3-cache", "{broken-json");

    const html = fs.readFileSync(INDEX_HTML_PATH, "utf8");
    const scriptContent = extractInlineThemeScript(html);
    expect(scriptContent).toBeTruthy();

    expect(() => new Function(scriptContent)()).not.toThrow();
    expect(document.documentElement.dataset.theme).toBe("dark");

    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError: storage disabled");
    });

    delete document.documentElement.dataset.theme;
    expect(() => new Function(scriptContent)()).not.toThrow();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("applies raw themeV3 palette in pre-paint script when precomputed tokens wrapper is absent", () => {
    const { matchMedia } = createMatchMediaMock(false);
    window.matchMedia = matchMedia;

    const violet = THEME_PRESETS["violet-dusk"];
    localStorage.setItem(
      "theme-v3-cache",
      JSON.stringify({ preset: "violet-dusk", light: violet.light, dark: violet.dark })
    );

    const html = fs.readFileSync(INDEX_HTML_PATH, "utf8");
    const scriptContent = extractInlineThemeScript(html);
    new Function(scriptContent)();

    expect(document.documentElement.dataset.theme).toBe("light");
    expect(
      document.documentElement.style.getPropertyValue("--color-main")
    ).toBe(violet.light.main);
    expect(
      document.documentElement.style.getPropertyValue("--color-accent")
    ).toBe(violet.light.accent);
  });
});

describe("ThemeProvider & useTheme (R4)", () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    resetDocumentTheme();
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
    resetDocumentTheme();
  });

  it("follows OS dark mode on first visit and reacts to OS changes until user explicitly toggles", () => {
    const { matchMedia, setDark } = createMatchMediaMock(true);
    window.matchMedia = matchMedia;

    let latestTheme;
    render(
      <ThemeProvider>
        <ThemeConsumer
          onReady={(t) => {
            latestTheme = t;
          }}
        />
      </ThemeProvider>
    );

    expect(screen.getByTestId("mode")).toHaveTextContent("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("theme-mode")).toBeNull();

    act(() => {
      setDark(false);
    });
    expect(screen.getByTestId("mode")).toHaveTextContent("light");
    expect(document.documentElement.dataset.theme).toBe("light");

    act(() => {
      latestTheme.toggleMode();
    });
    expect(screen.getByTestId("mode")).toHaveTextContent("dark");
    expect(localStorage.getItem("theme-mode")).toBe("dark");

    // Once user explicitly toggles, OS preference changes should no longer override it
    act(() => {
      setDark(false);
    });
    expect(screen.getByTestId("mode")).toHaveTextContent("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("toggleMode() switches light <-> dark, saves theme-mode, and updates dataset.theme & CSS vars immediately", () => {
    const { matchMedia } = createMatchMediaMock(false);
    window.matchMedia = matchMedia;

    let latestTheme;
    render(
      <ThemeProvider>
        <ThemeConsumer
          onReady={(t) => {
            latestTheme = t;
          }}
        />
      </ThemeProvider>
    );

    expect(document.documentElement.dataset.theme).toBe("light");
    expect(
      document.documentElement.style.getPropertyValue("--color-main")
    ).toBe(DEFAULT_THEME_V3.light.main);

    act(() => {
      latestTheme.toggleMode();
    });

    expect(localStorage.getItem("theme-mode")).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(
      document.documentElement.style.getPropertyValue("--color-main")
    ).toBe(DEFAULT_THEME_V3.dark.main);
    expect(
      document.documentElement.style.getPropertyValue("--color-accent")
    ).toBe(DEFAULT_THEME_V3.dark.accent);

    act(() => {
      latestTheme.toggleMode();
    });

    expect(localStorage.getItem("theme-mode")).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(
      document.documentElement.style.getPropertyValue("--color-main")
    ).toBe(DEFAULT_THEME_V3.light.main);
  });

  it("applyThemeV3() applies computed 60/30/10 tokens and caches themeV3 in localStorage", () => {
    const { matchMedia } = createMatchMediaMock(false);
    window.matchMedia = matchMedia;

    let latestTheme;
    render(
      <ThemeProvider>
        <ThemeConsumer
          onReady={(t) => {
            latestTheme = t;
          }}
        />
      </ThemeProvider>
    );

    const customThemeV3 = {
      preset: "forest-mint",
      light: { ...THEME_PRESETS["forest-mint"].light },
      dark: { ...THEME_PRESETS["forest-mint"].dark },
    };

    act(() => {
      latestTheme.applyThemeV3(customThemeV3);
    });

    const expectedLightTokens = computeThemeTokens(
      customThemeV3.light,
      "light"
    );
    expect(screen.getByTestId("preset")).toHaveTextContent("forest-mint");
    expect(
      document.documentElement.style.getPropertyValue("--color-main")
    ).toBe(expectedLightTokens["--color-main"]);
    expect(
      document.documentElement.style.getPropertyValue("--color-accent")
    ).toBe(expectedLightTokens["--color-accent"]);
    expect(
      document.documentElement.style.getPropertyValue("--color-on-accent")
    ).toBe(expectedLightTokens["--color-on-accent"]);
    expect(
      document.documentElement.style.getPropertyValue("--color-text-primary")
    ).toBe(expectedLightTokens["--color-text-primary"]);

    const rawCache = localStorage.getItem("theme-v3-cache");
    expect(rawCache).toBeTruthy();
    const parsedCache = JSON.parse(rawCache);
    expect(parsedCache.themeV3.preset).toBe("forest-mint");
    expect(parsedCache.tokens.light).toEqual(expectedLightTokens);
    expect(parsedCache.tokens.dark).toEqual(
      computeThemeTokens(customThemeV3.dark, "dark")
    );

    // Switching to dark mode applies dark tokens of the applied themeV3
    act(() => {
      latestTheme.toggleMode();
    });
    const expectedDarkTokens = computeThemeTokens(customThemeV3.dark, "dark");
    expect(
      document.documentElement.style.getPropertyValue("--color-main")
    ).toBe(expectedDarkTokens["--color-main"]);
    expect(
      document.documentElement.style.getPropertyValue("--color-accent")
    ).toBe(expectedDarkTokens["--color-accent"]);
  });

  it("recovers gracefully to Midnight Cyan defaults on malformed JSON or throwing localStorage", () => {
    const { matchMedia } = createMatchMediaMock(false);
    window.matchMedia = matchMedia;

    localStorage.setItem("theme-v3-cache", "{not valid json!!!");

    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    );

    expect(screen.getByTestId("preset")).toHaveTextContent("midnight-cyan");
    expect(
      document.documentElement.style.getPropertyValue("--color-main")
    ).toBe(DEFAULT_THEME_V3.light.main);
    expect(
      document.documentElement.style.getPropertyValue("--color-accent")
    ).toBe(DEFAULT_THEME_V3.light.accent);

    // Now simulate throwing localStorage on both getItem and setItem
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    let latestTheme;
    expect(() =>
      render(
        <ThemeProvider>
          <ThemeConsumer
            onReady={(t) => {
              latestTheme = t;
            }}
          />
        </ThemeProvider>
      )
    ).not.toThrow();

    expect(
      document.documentElement.style.getPropertyValue("--color-main")
    ).toBe(DEFAULT_THEME_V3.light.main);

    expect(() => {
      act(() => {
        latestTheme.toggleMode();
      });
    }).not.toThrow();

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(
      document.documentElement.style.getPropertyValue("--color-main")
    ).toBe(DEFAULT_THEME_V3.dark.main);
  });

  it("restores persisted theme-mode across reload even when OS prefers opposite mode (AC-4.2)", () => {
    const { matchMedia } = createMatchMediaMock(true);
    window.matchMedia = matchMedia;

    localStorage.setItem("theme-mode", "light");
    const { unmount } = render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    );

    expect(screen.getByTestId("mode")).toHaveTextContent("light");
    expect(document.documentElement.dataset.theme).toBe("light");

    unmount();
    delete document.documentElement.dataset.theme;

    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    );

    expect(screen.getByTestId("mode")).toHaveTextContent("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("falls back to legacy theme object when themeV3 is null", () => {
    const { matchMedia } = createMatchMediaMock(true);
    window.matchMedia = matchMedia;

    let latestTheme;
    render(
      <ThemeProvider>
        <ThemeConsumer
          onReady={(t) => {
            latestTheme = t;
          }}
        />
      </ThemeProvider>
    );

    act(() => {
      latestTheme.applyThemeV3(null, {
        primary: "#101827",
        secondary: "#1E293B",
        accent: "#38BDF8",
      });
    });

    expect(screen.getByTestId("preset")).toHaveTextContent("custom");
    expect(
      document.documentElement.style.getPropertyValue("--color-main")
    ).toBe("#101827");
    expect(
      document.documentElement.style.getPropertyValue("--color-accent")
    ).toBe("#38BDF8");
  });

  it("throws a helpful error when useTheme() is called outside ThemeProvider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ThemeConsumer />)).toThrow(
      /ThemeProvider/
    );
    spy.mockRestore();
  });
});
