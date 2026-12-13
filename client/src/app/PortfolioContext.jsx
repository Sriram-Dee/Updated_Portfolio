import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTheme } from "../theme/ThemeProvider";

export const PORTFOLIO_CACHE_KEY = "portfolio-v3-cache";
export const STALE_MS = 60_000;
export const MAX_AGE_MS = 600_000;

const PortfolioContext = createContext(null);

let inFlightFetch = null;

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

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

function safeRemoveStorage(key) {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return false;
    }
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function readCachedPortfolio() {
  const raw = safeGetStorage(PORTFOLIO_CACHE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw);
    if (
      !isPlainObject(parsed) ||
      !isPlainObject(parsed.data) ||
      typeof parsed.cachedAt !== "number" ||
      !Number.isFinite(parsed.cachedAt) ||
      parsed.cachedAt <= 0
    ) {
      safeRemoveStorage(PORTFOLIO_CACHE_KEY);
      return null;
    }

    const now = Date.now();
    if (parsed.cachedAt > now + STALE_MS) {
      safeRemoveStorage(PORTFOLIO_CACHE_KEY);
      return null;
    }

    const age = Math.max(0, now - parsed.cachedAt);
    if (age >= MAX_AGE_MS) {
      return null;
    }

    return {
      data: parsed.data,
      cachedAt: parsed.cachedAt,
      isStale: age >= STALE_MS,
    };
  } catch {
    safeRemoveStorage(PORTFOLIO_CACHE_KEY);
    return null;
  }
}

function writeCachedPortfolio(data) {
  const entry = {
    data,
    cachedAt: Date.now(),
  };
  safeSetStorage(PORTFOLIO_CACHE_KEY, JSON.stringify(entry));
}

function fetchSharedPortfolio() {
  if (inFlightFetch) {
    return inFlightFetch;
  }

  inFlightFetch = (async () => {
    const response = await fetch("/api/portfolio", {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch portfolio (${response.status})`);
    }

    const payload = await response.json();
    if (!isPlainObject(payload)) {
      throw new Error("Invalid portfolio payload received");
    }

    writeCachedPortfolio(payload);
    return payload;
  })().finally(() => {
    inFlightFetch = null;
  });

  return inFlightFetch;
}

function useOptionalTheme() {
  try {
    return useTheme();
  } catch {
    return null;
  }
}

/**
 * Provides shared portfolio data fetching, SWR localStorage caching, and ThemeProvider synchronization.
 */
export function PortfolioProvider({ children }) {
  const themeContext = useOptionalTheme();
  const applyThemeV3 = themeContext?.applyThemeV3;

  const [initialSnapshot] = useState(() => readCachedPortfolio());
  const [data, setData] = useState(() => initialSnapshot?.data ?? null);
  const [loading, setLoading] = useState(() => !initialSnapshot);
  const [error, setError] = useState(null);
  const [revalidating, setRevalidating] = useState(() =>
    Boolean(initialSnapshot?.isStale)
  );
  const [revalidateError, setRevalidateError] = useState(null);

  const isMountedRef = useRef(true);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const syncTheme = useCallback(
    (payload) => {
      if (!applyThemeV3 || !payload) {
        return;
      }
      if (payload.themeV3 || payload.theme) {
        applyThemeV3(payload.themeV3 ?? null, payload.theme ?? null);
      }
    },
    [applyThemeV3]
  );

  const runFetch = useCallback(
    async ({ background = false } = {}) => {
      if (background) {
        setRevalidating(true);
        setRevalidateError(null);
      } else {
        setLoading(true);
        setError(null);
        setRevalidateError(null);
      }

      try {
        const freshData = await fetchSharedPortfolio();
        if (!isMountedRef.current) {
          return freshData;
        }
        dataRef.current = freshData;
        setData(freshData);
        setLoading(false);
        setRevalidating(false);
        setError(null);
        setRevalidateError(null);
        syncTheme(freshData);
        return freshData;
      } catch (err) {
        const normalizedError =
          err instanceof Error ? err : new Error("Failed to load portfolio");
        if (!isMountedRef.current) {
          return null;
        }
        if (background || dataRef.current) {
          setRevalidating(false);
          setRevalidateError(normalizedError);
        } else {
          setLoading(false);
          setError(normalizedError);
        }
        return null;
      }
    },
    [syncTheme]
  );

  useEffect(() => {
    let cancelled = false;

    if (initialSnapshot?.data) {
      syncTheme(initialSnapshot.data);
      if (!initialSnapshot.isStale) {
        return undefined;
      }
    }

    const isBackground = Boolean(initialSnapshot?.data);

    fetchSharedPortfolio()
      .then((freshData) => {
        if (cancelled || !isMountedRef.current) {
          return;
        }
        dataRef.current = freshData;
        setData(freshData);
        setLoading(false);
        setRevalidating(false);
        setError(null);
        setRevalidateError(null);
        syncTheme(freshData);
      })
      .catch((err) => {
        if (cancelled || !isMountedRef.current) {
          return;
        }
        const normalizedError =
          err instanceof Error ? err : new Error("Failed to load portfolio");
        if (isBackground || dataRef.current) {
          setRevalidating(false);
          setRevalidateError(normalizedError);
        } else {
          setLoading(false);
          setError(normalizedError);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialSnapshot, syncTheme]);

  const dismissRevalidateError = useCallback(() => {
    setRevalidateError(null);
  }, []);

  const refetch = useCallback(
    (options) => {
      const hasExplicitBackground =
        isPlainObject(options) && typeof options.background === "boolean";
      const background = hasExplicitBackground
        ? options.background
        : Boolean(dataRef.current);
      return runFetch({ background });
    },
    [runFetch]
  );

  const value = useMemo(
    () => ({
      data,
      loading,
      error,
      revalidating,
      revalidateError,
      dismissRevalidateError,
      refetch,
    }),
    [
      data,
      loading,
      error,
      revalidating,
      revalidateError,
      dismissRevalidateError,
      refetch,
    ]
  );

  return (
    <PortfolioContext.Provider value={value}>
      {children}
    </PortfolioContext.Provider>
  );
}

/**
 * Returns the shared portfolio context state and actions.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error("usePortfolio must be used within a PortfolioProvider");
  }
  return ctx;
}

/**
 * Accessible layout-preserving skeleton displayed while initial portfolio data loads.
 */
export function PortfolioSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="min-h-dvh w-full px-6 py-16 md:px-12"
      style={{
        backgroundColor: "var(--color-main, #0B1220)",
        color: "var(--color-text-primary, #F5F8FC)",
      }}
    >
      <span className="sr-only">Loading portfolio content...</span>
      <div className="mx-auto max-w-6xl space-y-10 animate-pulse">
        <div
          className="h-12 w-48 rounded-lg opacity-40"
          style={{ backgroundColor: "var(--color-secondary, #162033)" }}
        />
        <div className="grid gap-8 md:grid-cols-2 md:items-center min-h-[55dvh]">
          <div className="space-y-4">
            <div
              className="h-14 w-3/4 rounded-xl opacity-50"
              style={{ backgroundColor: "var(--color-secondary, #162033)" }}
            />
            <div
              className="h-6 w-2/3 rounded-lg opacity-40"
              style={{ backgroundColor: "var(--color-secondary, #162033)" }}
            />
            <div className="flex gap-3 pt-4">
              <div
                className="h-11 w-32 rounded-lg opacity-50"
                style={{ backgroundColor: "var(--color-secondary, #162033)" }}
              />
              <div
                className="h-11 w-32 rounded-lg opacity-40"
                style={{ backgroundColor: "var(--color-secondary, #162033)" }}
              />
            </div>
          </div>
          <div
            className="h-72 w-full rounded-2xl opacity-40"
            style={{ backgroundColor: "var(--color-secondary, #162033)" }}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Accessible error panel shown when initial portfolio loading fails with no cached data.
 */
export function PortfolioErrorPanel({ error: propError, onRetry }) {
  const ctx = useContext(PortfolioContext);
  const resolvedError = propError ?? ctx?.error;
  const handleRetry = onRetry ?? ctx?.refetch;

  return (
    <div
      role="alert"
      className="flex min-h-dvh w-full items-center justify-center px-6 py-16"
      style={{
        backgroundColor: "var(--color-main, #0B1220)",
        color: "var(--color-text-primary, #F5F8FC)",
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border p-8 text-center shadow-lg"
        style={{
          backgroundColor: "var(--color-secondary, #162033)",
          borderColor: "var(--color-border, rgba(255, 255, 255, 0.14))",
        }}
      >
        <h2 className="text-xl font-semibold">Unable to load portfolio</h2>
        <p
          className="mt-3 text-sm"
          style={{ color: "var(--color-text-secondary, #CBD5E1)" }}
        >
          {resolvedError?.message ||
            "A network error occurred while fetching portfolio data."}
        </p>
        {handleRetry && (
          <button
            type="button"
            onClick={() => handleRetry()}
            className="mt-6 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl px-6 py-2.5 text-sm font-semibold transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: "var(--color-accent, #22D3EE)",
              color: "var(--color-on-accent, #0B1220)",
            }}
          >
            Retry
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Non-blocking dismissible notice shown when background SWR revalidation fails.
 */
export function PortfolioRevalidateNotice() {
  const ctx = useContext(PortfolioContext);
  if (!ctx?.revalidateError) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg"
      style={{
        backgroundColor: "var(--color-secondary, #162033)",
        color: "var(--color-text-primary, #F5F8FC)",
        borderColor: "var(--color-border, rgba(255, 255, 255, 0.14))",
      }}
    >
      <span className="flex-1">
        Showing cached content. Refresh failed.
      </span>
      <button
        type="button"
        onClick={() => ctx.refetch({ background: true })}
        className="min-h-[44px] min-w-[44px] rounded-lg px-3 py-1 font-semibold"
        style={{ color: "var(--color-accent, #22D3EE)" }}
      >
        Retry
      </button>
      <button
        type="button"
        onClick={ctx.dismissRevalidateError}
        aria-label="Dismiss refresh notice"
        className="min-h-[44px] min-w-[44px] rounded-lg px-2 py-1"
      >
        Dismiss
      </button>
    </div>
  );
}
