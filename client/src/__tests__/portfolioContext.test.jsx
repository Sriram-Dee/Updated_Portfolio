import { StrictMode } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, useTheme } from "../theme/ThemeProvider";
import { THEME_PRESETS } from "../theme/presets";
import {
  MAX_AGE_MS,
  PORTFOLIO_CACHE_KEY,
  PortfolioErrorPanel,
  PortfolioProvider,
  PortfolioSkeleton,
  STALE_MS,
  usePortfolio,
} from "../app/PortfolioContext";

function makePortfolioPayload(overrides = {}) {
  return {
    profile: {
      name: "Sriram",
      title: "Full Stack Developer",
      tagline: "I build MERN apps and AI-assisted tools.",
    },
    about: {
      summary: "Building scalable web apps.",
      languages: ["English"],
      professional_skills: ["Problem Solving"],
    },
    skills: {
      Frontend: [{ name: "React", enabled: true }],
    },
    projects: [
      {
        id: "proj-1",
        name: "Portfolio V3",
        summary: "Interactive scroll portfolio",
        enabled: true,
        featured: true,
        sortOrder: 0,
      },
    ],
    experience: [],
    education: [],
    achievements: [],
    settings: {
      showEducation: true,
      showAchievements: true,
    },
    themeV3: {
      preset: "midnight-cyan",
      light: { ...THEME_PRESETS["midnight-cyan"].light },
      dark: { ...THEME_PRESETS["midnight-cyan"].dark },
    },
    ...overrides,
  };
}

function mockFetchJson(payload, { ok = true, status = 200 } = {}) {
  return vi.fn().mockResolvedValue({
    ok,
    status,
    json: async () => payload,
  });
}

function DualConsumerProbe() {
  const portfolio = usePortfolio();
  const theme = useTheme();

  if (portfolio.loading) {
    return <PortfolioSkeleton />;
  }

  if (portfolio.error && !portfolio.data) {
    return <PortfolioErrorPanel />;
  }

  return (
    <div>
      <span data-testid="profile-name">{portfolio.data?.profile?.name}</span>
      <span data-testid="revalidating">{String(portfolio.revalidating)}</span>
      <span data-testid="revalidate-error">
        {portfolio.revalidateError ? portfolio.revalidateError.message : ""}
      </span>
      <span data-testid="theme-preset">{theme.themeV3.preset}</span>
      <button type="button" onClick={portfolio.dismissRevalidateError}>
        Dismiss Notice
      </button>
      <button type="button" onClick={() => portfolio.refetch()}>
        Manual Refetch
      </button>
    </div>
  );
}

function SiblingConsumer() {
  const { data, loading } = usePortfolio();
  return (
    <span data-testid="sibling-name">
      {loading ? "loading" : data?.profile?.name}
    </span>
  );
}

describe("PortfolioContext & SWR cache (R3 / SH-02)", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    document.documentElement.removeAttribute("style");
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    document.documentElement.removeAttribute("style");
  });

  it("exports spec SWR timing constants (STALE_MS = 60s, MAX_AGE_MS = 600s)", () => {
    expect(PORTFOLIO_CACHE_KEY).toBe("portfolio-v3-cache");
    expect(STALE_MS).toBe(60_000);
    expect(MAX_AGE_MS).toBe(600_000);
  });

  it("issues a single shared GET /api/portfolio fetch on empty cache with no artificial 2000ms delay (AC-3.1)", async () => {
    const payload = makePortfolioPayload();
    let resolveFetch;
    const fetchSpy = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        })
    );
    globalThis.fetch = fetchSpy;

    render(
      <StrictMode>
        <ThemeProvider initialMode="light">
          <PortfolioProvider>
            <DualConsumerProbe />
            <SiblingConsumer />
          </PortfolioProvider>
        </ThemeProvider>
      </StrictMode>
    );

    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(screen.getByTestId("sibling-name")).toHaveTextContent("loading");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/portfolio",
      expect.objectContaining({
        credentials: "include",
      })
    );

    await act(async () => {
      resolveFetch({
        ok: true,
        status: 200,
        json: async () => payload,
      });
    });

    // Must render immediately without waiting for any 2000ms timer
    expect(screen.getByTestId("profile-name")).toHaveTextContent("Sriram");
    expect(screen.getByTestId("sibling-name")).toHaveTextContent("Sriram");
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const cached = JSON.parse(localStorage.getItem(PORTFOLIO_CACHE_KEY));
    expect(cached.data.profile.name).toBe("Sriram");
    expect(typeof cached.cachedAt).toBe("number");
  });

  it("renders immediately from fresh cache (age < 60s) with zero network requests (AC-3.2)", () => {
    const payload = makePortfolioPayload({
      profile: { name: "Cached Sriram", title: "Engineer" },
    });
    localStorage.setItem(
      PORTFOLIO_CACHE_KEY,
      JSON.stringify({
        data: payload,
        cachedAt: Date.now() - 30_000,
      })
    );

    const fetchSpy = mockFetchJson(makePortfolioPayload());
    globalThis.fetch = fetchSpy;

    render(
      <ThemeProvider initialMode="light">
        <PortfolioProvider>
          <DualConsumerProbe />
        </PortfolioProvider>
      </ThemeProvider>
    );

    expect(screen.getByTestId("profile-name")).toHaveTextContent(
      "Cached Sriram"
    );
    expect(screen.getByTestId("revalidating")).toHaveTextContent("false");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("renders stale cache immediately and runs 1 background revalidation when 60s <= age < 600s (AC-3.2)", async () => {
    const stalePayload = makePortfolioPayload({
      profile: { name: "Stale Name", title: "Engineer" },
    });
    const freshPayload = makePortfolioPayload({
      profile: { name: "Fresh Name", title: "Senior Engineer" },
    });

    localStorage.setItem(
      PORTFOLIO_CACHE_KEY,
      JSON.stringify({
        data: stalePayload,
        cachedAt: Date.now() - 120_000,
      })
    );

    let resolveFetch;
    const fetchSpy = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        })
    );
    globalThis.fetch = fetchSpy;

    render(
      <ThemeProvider initialMode="light">
        <PortfolioProvider>
          <DualConsumerProbe />
        </PortfolioProvider>
      </ThemeProvider>
    );

    expect(screen.getByTestId("profile-name")).toHaveTextContent("Stale Name");
    expect(screen.getByTestId("revalidating")).toHaveTextContent("true");
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveFetch({
        ok: true,
        status: 200,
        json: async () => freshPayload,
      });
    });

    expect(screen.getByTestId("profile-name")).toHaveTextContent("Fresh Name");
    expect(screen.getByTestId("revalidating")).toHaveTextContent("false");

    const updatedCache = JSON.parse(localStorage.getItem(PORTFOLIO_CACHE_KEY));
    expect(updatedCache.data.profile.name).toBe("Fresh Name");
  });

  it("ignores expired cache (age >= 600s) and fetches fresh data", async () => {
    localStorage.setItem(
      PORTFOLIO_CACHE_KEY,
      JSON.stringify({
        data: makePortfolioPayload({ profile: { name: "Expired Name" } }),
        cachedAt: Date.now() - 601_000,
      })
    );

    const fetchSpy = mockFetchJson(
      makePortfolioPayload({ profile: { name: "Renewed Name" } })
    );
    globalThis.fetch = fetchSpy;

    render(
      <ThemeProvider initialMode="light">
        <PortfolioProvider>
          <DualConsumerProbe />
        </PortfolioProvider>
      </ThemeProvider>
    );

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(screen.getByTestId("profile-name")).toHaveTextContent(
        "Renewed Name"
      );
    });
  });

  it("recovers cleanly when localStorage contains malformed cache JSON or invalid schema", async () => {
    localStorage.setItem(PORTFOLIO_CACHE_KEY, "{broken-json");

    const fetchSpy = mockFetchJson(
      makePortfolioPayload({ profile: { name: "Recovered Name" } })
    );
    globalThis.fetch = fetchSpy;

    render(
      <ThemeProvider initialMode="light">
        <PortfolioProvider>
          <DualConsumerProbe />
        </PortfolioProvider>
      </ThemeProvider>
    );

    expect(fetchSpy).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(screen.getByTestId("profile-name")).toHaveTextContent(
        "Recovered Name"
      );
    });

    const repaired = JSON.parse(localStorage.getItem(PORTFOLIO_CACHE_KEY));
    expect(repaired.data.profile.name).toBe("Recovered Name");
  });

  it("surfaces dismissible revalidateError without blanking cached data when background revalidation fails", async () => {
    localStorage.setItem(
      PORTFOLIO_CACHE_KEY,
      JSON.stringify({
        data: makePortfolioPayload({ profile: { name: "Cached Safe" } }),
        cachedAt: Date.now() - 90_000,
      })
    );

    globalThis.fetch = mockFetchJson({ error: "Server error" }, { ok: false, status: 500 });

    render(
      <ThemeProvider initialMode="light">
        <PortfolioProvider>
          <DualConsumerProbe />
        </PortfolioProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("revalidating")).toHaveTextContent("false");
    });

    expect(screen.getByTestId("profile-name")).toHaveTextContent("Cached Safe");
    expect(screen.getByTestId("revalidate-error").textContent).not.toBe("");

    fireEvent.click(screen.getByRole("button", { name: /dismiss notice/i }));
    expect(screen.getByTestId("revalidate-error")).toHaveTextContent("");
  });

  it("exposes error state on initial HTTP 500 failure and recovers when Retry / refetch() is triggered (AC-3.3)", async () => {
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ error: "Internal Server Error" }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () =>
          makePortfolioPayload({ profile: { name: "After Retry" } }),
      });

    globalThis.fetch = fetchSpy;

    render(
      <ThemeProvider initialMode="light">
        <PortfolioProvider>
          <DualConsumerProbe />
        </PortfolioProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    const retryButton = screen.getByRole("button", { name: /retry/i });
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    fireEvent.click(retryButton);

    await waitFor(() => {
      expect(screen.getByTestId("profile-name")).toHaveTextContent(
        "After Retry"
      );
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("syncs data.themeV3 into ThemeProvider on cache hydration and background revalidation", async () => {
    const ember = THEME_PRESETS.ember;
    const violet = THEME_PRESETS["violet-dusk"];

    localStorage.setItem(
      PORTFOLIO_CACHE_KEY,
      JSON.stringify({
        data: makePortfolioPayload({
          themeV3: {
            preset: "ember",
            light: { ...ember.light },
            dark: { ...ember.dark },
          },
        }),
        cachedAt: Date.now() - 120_000,
      })
    );

    let resolveFetch;
    globalThis.fetch = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        })
    );

    render(
      <ThemeProvider initialMode="light">
        <PortfolioProvider>
          <DualConsumerProbe />
        </PortfolioProvider>
      </ThemeProvider>
    );

    // Synced immediately from cached hydration
    await waitFor(() => {
      expect(screen.getByTestId("theme-preset")).toHaveTextContent("ember");
    });
    expect(
      document.documentElement.style.getPropertyValue("--color-main")
    ).toBe(ember.light.main);

    // Background revalidation updates themeV3 to violet-dusk
    await act(async () => {
      resolveFetch({
        ok: true,
        status: 200,
        json: async () =>
          makePortfolioPayload({
            themeV3: {
              preset: "violet-dusk",
              light: { ...violet.light },
              dark: { ...violet.dark },
            },
          }),
      });
    });

    expect(screen.getByTestId("theme-preset")).toHaveTextContent(
      "violet-dusk"
    );
    expect(
      document.documentElement.style.getPropertyValue("--color-main")
    ).toBe(violet.light.main);
    expect(
      document.documentElement.style.getPropertyValue("--color-accent")
    ).toBe(violet.light.accent);
  });

  it("falls back to legacy data.theme when data.themeV3 is absent", async () => {
    globalThis.fetch = mockFetchJson(
      makePortfolioPayload({
        themeV3: undefined,
        theme: {
          primary: "#111827",
          secondary: "#1F2937",
          accent: "#38BDF8",
        },
      })
    );

    render(
      <ThemeProvider initialMode="dark">
        <PortfolioProvider>
          <DualConsumerProbe />
        </PortfolioProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("profile-name")).toHaveTextContent("Sriram");
    });

    expect(screen.getByTestId("theme-preset")).toHaveTextContent("custom");
    expect(
      document.documentElement.style.getPropertyValue("--color-main")
    ).toBe("#111827");
    expect(
      document.documentElement.style.getPropertyValue("--color-accent")
    ).toBe("#38BDF8");
  });

  it("throws a helpful error when usePortfolio() is used outside PortfolioProvider", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    function BadConsumer() {
      usePortfolio();
      return null;
    }

    expect(() => render(<BadConsumer />)).toThrow(/PortfolioProvider/);
    errorSpy.mockRestore();
  });
});
