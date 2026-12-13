import { useEffect, useState } from "react";
import { playTick } from "@/interactions/soundEngine";

const DEPTH_LABELS = {
  hero: { depth: "000M", stratum: "WORKSPACE" },
  about: { depth: "-220M", stratum: "FRONTEND" },
  skills: { depth: "-480M", stratum: "TOOLING" },
  work: { depth: "-760M", stratum: "API LAYER" },
  experience: { depth: "-1050M", stratum: "DATABASE" },
  education: { depth: "-1320M", stratum: "CLOUD" },
  honors: { depth: "-1510M", stratum: "RECORDS" },
  contact: { depth: "-1750M", stratum: "LAUNCHPAD" },
};

/**
 * Sticky desktop (`xl+`) elevation telemetry gauge showing scroll depth across
 * the developer stack and offering one-click stratum jump navigation.
 */
export function ParallaxRail({
  sections = [],
  activeSection = "hero",
}) {
  const [depthMeters, setDepthMeters] = useState(0);
  const [isDesktopXl, setIsDesktopXl] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(min-width: 1280px)").matches
      : false
  );

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const mq = window.matchMedia("(min-width: 1280px)");
    const onChange = () => setIsDesktopXl(mq.matches);
    onChange();
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  useEffect(() => {
    if (!isDesktopXl || typeof window === "undefined") return undefined;

    let rafId = 0;
    const syncDepth = () => {
      rafId = 0;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      setDepthMeters(Math.round(ratio * 1800));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(syncDepth);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [isDesktopXl]);

  if (!isDesktopXl || !Array.isArray(sections) || sections.length === 0) {
    return null;
  }

  const jumpTo = (id) => {
    playTick(920);
    const el = document.getElementById(id);
    if (!el || typeof el.scrollIntoView !== "function") return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  return (
    <aside
      aria-label="Stack depth telemetry navigation"
      className="fixed top-1/2 left-2.5 z-30 hidden -translate-y-1/2 flex-col gap-3 xl:flex 2xl:left-4"
    >
      <div
        className="rounded-2xl border px-2 py-2.5 shadow-sm 2xl:px-3 2xl:py-3"
        style={{
          backgroundColor: "color-mix(in srgb, var(--color-surface) 92%, transparent)",
          borderColor: "var(--color-border)",
        }}
      >
        <p
          className="mb-2 border-b pb-1.5 font-mono text-[9px] font-bold tracking-[0.14em] uppercase tabular-nums hidden 2xl:block"
          style={{
            borderColor: "var(--color-border)",
            color: "var(--color-accent)",
          }}
        >
          ALT -{String(depthMeters).padStart(4, "0")}M
        </p>

        <ol className="space-y-1.5">
          {sections.map((section) => {
            const isActive = activeSection === section.id;
            const meta = DEPTH_LABELS[section.id] || {
              depth: "---",
              stratum: section.label,
            };
            return (
              <li key={section.id}>
                <button
                  type="button"
                  onClick={() => jumpTo(section.id)}
                  onMouseEnter={() => playTick(1080)}
                  aria-current={isActive ? "location" : undefined}
                  aria-label={`Jump to ${section.label} (${meta.stratum})`}
                  className="group flex items-center gap-2 rounded-lg px-1.5 py-1 text-left transition-colors"
                >
                  <span
                    className="h-2 w-2 rounded-full transition-transform duration-200 group-hover:scale-125"
                    style={{
                      backgroundColor: isActive
                        ? "var(--color-accent)"
                        : "var(--color-border)",
                      boxShadow: isActive
                        ? "0 0 0 3px color-mix(in srgb, var(--color-accent) 24%, transparent)"
                        : "none",
                    }}
                  />
                  <span
                    className="hidden 2xl:inline font-mono text-[10px] font-semibold tracking-wider uppercase transition-colors"
                    style={{
                      color: isActive
                        ? "var(--color-text-primary)"
                        : "var(--color-text-muted)",
                    }}
                  >
                    {meta.stratum}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </aside>
  );
}

export default ParallaxRail;
