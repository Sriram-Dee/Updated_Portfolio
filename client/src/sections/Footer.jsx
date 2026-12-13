import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  ExternalLink,
  Github,
  Globe,
  Linkedin,
  Moon,
  Rocket,
  Sun,
  Twitter,
} from "lucide-react";
import { useTheme } from "@/theme/ThemeProvider";
import { sanitizeExternalUrl } from "./shared/urlUtils";

const FlappyRocket = lazy(() => import("@/interactions/FlappyRocket"));

function useOptionalTheme() {
  try {
    return useTheme();
  } catch {
    return null;
  }
}

function formatSiteLabel(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Portfolio Footer (`#footer`) completing the launchpad layer.
 * Renders an inner `<div>` when `embedded` is true (as mounted inside `PortfolioShell`'s `<footer>`),
 * or a `<footer>` landmark when rendered standalone.
 */
export default function Footer({
  profile,
  links,
  data,
  embedded = false,
}) {
  const resolvedProfile = profile ?? data?.profile ?? {};
  const resolvedLinks = links ?? data?.links ?? {};
  const theme = useOptionalTheme();
  const mode = theme?.mode ?? "dark";
  const toggleMode = theme?.toggleMode;

  const hasNativeIO =
    typeof window !== "undefined" &&
    typeof window.IntersectionObserver === "function" &&
    String(window.IntersectionObserver).includes("[native code]");

  const gameContainerRef = useRef(null);
  const [gameReady, setGameReady] = useState(() => !embedded || !hasNativeIO);

  useEffect(() => {
    if (gameReady || typeof window === "undefined") return undefined;
    if (!hasNativeIO || !gameContainerRef.current) {
      setGameReady(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setGameReady(true);
          obs.disconnect();
        }
      },
      { rootMargin: "800px 0px" }
    );
    obs.observe(gameContainerRef.current);
    return () => obs.disconnect();
  }, [gameReady, hasNativeIO]);

  const currentYear = new Date().getFullYear();

  const socialLinks = [
    {
      label: "GitHub",
      href: sanitizeExternalUrl(resolvedProfile.github),
      Icon: Github,
    },
    {
      label: "LinkedIn",
      href: sanitizeExternalUrl(resolvedProfile.linkedin),
      Icon: Linkedin,
    },
    {
      label: "Twitter",
      href: sanitizeExternalUrl(resolvedProfile.twitter),
      Icon: Twitter,
    },
    {
      label: "Website",
      href: sanitizeExternalUrl(resolvedProfile.website),
      Icon: Globe,
    },
  ].filter((item) => Boolean(item.href));

  const liveSites = [
    resolvedLinks.website_1,
    resolvedLinks.website_2,
  ]
    .map((rawUrl) => sanitizeExternalUrl(rawUrl))
    .filter(Boolean)
    .map((safeUrl) => ({
      href: safeUrl,
      label: formatSiteLabel(safeUrl),
    }));

  const content = (
    <div className="container py-14 md:py-20">
      <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
        <div className="space-y-8 lg:col-span-7">
          <div className="space-y-3">
            <p className="editorial-index inline-flex items-center gap-2">
              <Rocket size={14} aria-hidden="true" />
              <span>08 / Launchpad Arcade</span>
            </p>
            <h2
              className="editorial-h2"
              style={{ color: "var(--color-text-primary)" }}
            >
              {resolvedProfile.name || "Portfolio"}
            </h2>
            {resolvedProfile.tagline && (
              <p className="text-body max-w-lg">{resolvedProfile.tagline}</p>
            )}
          </div>

          {socialLinks.length > 0 && (
            <div>
              <p
                className="mb-3 text-xs font-semibold uppercase tracking-wider"
                style={{ color: "var(--color-text-muted)" }}
              >
                Social
              </p>
              <div className="flex flex-wrap gap-3">
                {socialLinks.map((social) => {
                  const IconComponent = social.Icon;
                  return (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-transform duration-200 hover:-translate-y-0.5"
                      style={{
                        backgroundColor: "var(--color-main)",
                        borderColor: "var(--color-border)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      <IconComponent size={16} aria-hidden="true" />
                      <span>{social.label}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {liveSites.length > 0 && (
            <div>
              <p
                className="mb-3 text-xs font-semibold uppercase tracking-wider"
                style={{ color: "var(--color-text-muted)" }}
              >
                Live sites
              </p>
              <div className="flex flex-wrap gap-3">
                {liveSites.map((site) => (
                  <a
                    key={site.href}
                    href={site.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-transform duration-200 hover:-translate-y-0.5"
                    style={{
                      backgroundColor: "var(--color-main)",
                      borderColor: "var(--color-border)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    <span>{site.label}</span>
                    <ExternalLink
                      size={14}
                      style={{ color: "var(--color-accent)" }}
                      aria-hidden="true"
                    />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <div
          ref={gameContainerRef}
          className="flex justify-start lg:col-span-5 lg:justify-end"
        >
          <div
            className="w-full max-w-[380px] rounded-3xl border p-3 shadow-xl"
            style={{
              backgroundColor: "var(--color-main)",
              borderColor: "var(--color-border)",
            }}
          >
            {gameReady ? (
              <Suspense
                fallback={
                  <div
                    role="status"
                    className="flex h-[240px] w-full items-center justify-center rounded-2xl border p-4 text-sm"
                    style={{
                      backgroundColor: "var(--color-surface-elevated)",
                      borderColor: "var(--color-border)",
                      color: "var(--color-text-secondary)",
                    }}
                  >
                    Loading launchpad game...
                  </div>
                }
              >
                <FlappyRocket />
              </Suspense>
            ) : (
              <div
                className="flex h-[240px] w-full items-center justify-center rounded-2xl border p-4 text-sm"
                style={{
                  backgroundColor: "var(--color-surface-elevated)",
                  borderColor: "var(--color-border)",
                  color: "var(--color-text-secondary)",
                }}
              >
                Scroll to load Flappy Rocket...
              </div>
            )}
          </div>
        </div>
      </div>

      <div
        className="mt-12 flex flex-col items-start justify-between gap-4 border-t pt-6 sm:flex-row sm:items-center"
        style={{ borderColor: "var(--color-border)" }}
      >
        <p className="text-small">
          &copy; {currentYear} {resolvedProfile.name || "Portfolio"}. All rights
          reserved.
        </p>

        <button
          type="button"
          onClick={() => toggleMode?.()}
          aria-label={
            mode === "dark" ? "Switch to light mode" : "Switch to dark mode"
          }
          aria-pressed={mode === "dark"}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition"
          style={{
            backgroundColor: "var(--color-main)",
            borderColor: "var(--color-border)",
            color: "var(--color-text-primary)",
          }}
        >
          {mode === "dark" ? (
            <>
              <Sun size={18} aria-hidden="true" />
              <span>Light mode</span>
            </>
          ) : (
            <>
              <Moon size={18} aria-hidden="true" />
              <span>Dark mode</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  if (embedded) {
    return <div>{content}</div>;
  }

  return (
    <footer
      id="footer"
      className="relative w-full overflow-x-clip border-t"
      style={{
        backgroundColor: "var(--color-secondary)",
        borderColor: "var(--color-border)",
      }}
    >
      {content}
    </footer>
  );
}
