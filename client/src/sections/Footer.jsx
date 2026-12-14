import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Moon, Play, Sun, Volume2, VolumeX } from "lucide-react";
import { useTheme } from "@/theme/ThemeProvider";
import { sanitizeExternalUrl } from "./shared/urlUtils";
import {
  CHARACTER_DIMENSIONS,
  CHARACTER_POSES,
  RUNNER_POSES,
} from "@/descent/characterContract";
import {
  isSoundEnabled,
  playLandingImpact,
  playThrust,
  playWhoosh,
  subscribeSound,
  toggleSound,
} from "@/interactions/soundEngine";

const CharacterRunner = lazy(() => import("@/interactions/CharacterRunner"));

function useOptionalTheme() {
  try {
    return useTheme();
  } catch {
    return null;
  }
}

export default function Footer({
  profile = {},
  data,
  embedded = false,
}) {
  const theme = useOptionalTheme();
  const mode = theme?.mode ?? "dark";
  const toggleMode = theme?.toggleMode;

  const resolvedProfile =
    profile && Object.keys(profile).length > 0 ? profile : data?.profile || {};

  const ownerName = resolvedProfile?.name || "Sriram R";
  const currentYear = new Date().getFullYear();

  const githubUrl = sanitizeExternalUrl(resolvedProfile?.github);
  const linkedinUrl = sanitizeExternalUrl(resolvedProfile?.linkedin);

  const runnerMountRef = useRef(null);
  const padRef = useRef(null);
  const hasNativeIO =
    typeof window !== "undefined" &&
    "IntersectionObserver" in window &&
    !/jsdom/i.test(navigator.userAgent || "");
  const [runnerPreloadReady, setRunnerPreloadReady] = useState(!hasNativeIO);
  const [runnerOpen, setRunnerOpen] = useState(false);
  const [autoStartSignal, setAutoStartSignal] = useState(0);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());

  // Touchdown state machine inside large [data-footer-landing-pad="true"]:
  // 'air' -> 'superhero' (3-pt landing + shockwave) -> 'idle' (large standing pose) -> 'jumping' (leaping into runner!)
  const [padPhase, setPadPhase] = useState(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return "idle";
    }
    return hasNativeIO ? "air" : "idle";
  });

  useEffect(() => subscribeSound(setSoundOn), []);

  // Preload CharacterRunner chunk & all runner sprite assets quietly when approaching Footer
  useEffect(() => {
    if (runnerPreloadReady) return undefined;
    const node = runnerMountRef.current || padRef.current;
    if (!node || !("IntersectionObserver" in window)) {
      setRunnerPreloadReady(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRunnerPreloadReady(true);
          if (typeof Image !== "undefined") {
            Object.values(RUNNER_POSES).forEach((src) => {
              const img = new Image();
              img.decoding = "async";
              img.src = src;
            });
          }
          io.disconnect();
        }
      },
      { rootMargin: "420px 0px" }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [runnerPreloadReady]);

  // Frame-synchronized Superhero Landing -> 1.45s Hold -> Standing Idle
  // Listens to `portfolio:footer-land` / `portfolio:footer-air` from `useDescentChoreography`
  // plus fallback IntersectionObserver so direct rapid jumps always trigger cleanly.
  useEffect(() => {
    const pad = padRef.current;
    if (!pad || typeof window === "undefined") return undefined;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setPadPhase("idle");
      return undefined;
    }

    let morphTimer = null;
    const triggerTouchdown = () => {
      window.dispatchEvent(new CustomEvent("portfolio:footer-hide-stage"));
      setPadPhase((prev) => {
        if (prev === "air") {
          playLandingImpact();
          if (morphTimer) window.clearTimeout(morphTimer);
          morphTimer = window.setTimeout(() => {
            setPadPhase((curr) => (curr === "superhero" ? "idle" : curr));
          }, 1450);
          return "superhero";
        }
        return prev;
      });
    };

    const resetToAir = () => {
      if (morphTimer) window.clearTimeout(morphTimer);
      setPadPhase("air");
    };

    window.addEventListener("portfolio:footer-land", triggerTouchdown);
    window.addEventListener("portfolio:footer-air", resetToAir);

    let io = null;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          if (!entry.isIntersecting) {
            resetToAir();
          } else if (entry.intersectionRatio >= 0.72) {
            triggerTouchdown();
          }
        },
        { threshold: [0.02, 0.72] }
      );
      io.observe(pad);
    }

    return () => {
      if (morphTimer) window.clearTimeout(morphTimer);
      window.removeEventListener("portfolio:footer-land", triggerTouchdown);
      window.removeEventListener("portfolio:footer-air", resetToAir);
      io?.disconnect();
    };
  }, []);

  const replayLanding = () => {
    if (runnerOpen) return;
    playLandingImpact();
    setPadPhase("air");
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        setPadPhase("superhero");
        window.setTimeout(() => {
          setPadPhase((curr) => (curr === "superhero" ? "idle" : curr));
        }, 1450);
      }, 90);
    });
  };

  const handleLaunchRunner = () => {
    playThrust();
    setRunnerPreloadReady(true);
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      setRunnerOpen(true);
      setAutoStartSignal((n) => n + 1);
      return;
    }

    // Animate Idle character jumping down-left INTO the Runner track, then reveal & start!
    setPadPhase("jumping");
    window.setTimeout(() => {
      setRunnerOpen(true);
      setAutoStartSignal((n) => n + 1);
    }, 340);
  };

  const handleExitRunner = () => {
    setRunnerOpen(false);
    setPadPhase("idle");
  };

  const Wrapper = embedded ? "div" : "footer";

  return (
    <Wrapper
      id={embedded ? undefined : "footer"}
      className="relative w-full border-t"
      style={{
        backgroundColor: "var(--color-secondary)",
        borderColor: "var(--color-border)",
        color: "var(--color-text-primary)",
      }}
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
        {/* Large Heroic Superhero Landing -> Standing Idle Touchdown Showcase (shown before runner starts) */}
        <div
          className={`transition-all duration-500 overflow-hidden ${
            runnerOpen ? "max-h-0 opacity-0 pointer-events-none" : "max-h-[760px] opacity-100"
          }`}
        >
          <div
            className="relative grid grid-cols-1 md:grid-cols-12 items-center gap-8 rounded-3xl border p-6 sm:p-10"
            style={{
              backgroundColor: "var(--color-main)",
              borderColor: "var(--color-border)",
            }}
          >
            <div className="md:col-span-7 space-y-4">
              <span
                className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.22em]"
                style={{ color: "var(--color-accent)" }}
              >
                Sprint Arena · Touchdown Complete
              </span>
              <p
                className="font-display text-3xl sm:text-5xl tracking-tight"
                style={{ color: "var(--color-text-primary)" }}
              >
                Landed at base. Ready to sprint?
              </p>
              <p
                className="max-w-lg text-sm sm:text-base leading-relaxed"
                style={{ color: "var(--color-text-secondary)" }}
              >
                Sriram completed the descent with a superhero touchdown. Tap below to
                make him leap into the full-width endless runner track, dodge 404s, and set a high score.
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleLaunchRunner}
                  data-testid="launch-runner-btn"
                  className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full px-6 py-3 text-sm sm:text-base font-semibold shadow-md transition-transform hover:-translate-y-0.5"
                  style={{
                    backgroundColor: "var(--color-accent)",
                    color: "var(--color-on-accent)",
                  }}
                >
                  <Play size={18} aria-hidden="true" />
                  <span>Start Run · Jump Into Track</span>
                </button>
              </div>
            </div>

            {/* Large Prominent Superhero -> Idle Touchdown Platform */}
            <div
              ref={padRef}
              data-footer-landing-pad="true"
              data-landing-phase={padPhase}
              onClick={replayLanding}
              title="Click to replay superhero landing"
              aria-hidden="true"
              className="md:col-span-5 relative mx-auto flex h-72 sm:h-80 w-64 sm:w-72 cursor-pointer flex-col items-center justify-end overflow-visible rounded-3xl border border-dashed p-4 transition-all duration-300"
              style={{
                backgroundColor:
                  padPhase === "superhero"
                    ? "color-mix(in srgb, var(--color-accent) 14%, var(--color-secondary))"
                    : "color-mix(in srgb, var(--color-secondary) 55%, transparent)",
                borderColor:
                  padPhase === "superhero"
                    ? "var(--color-accent)"
                    : "color-mix(in srgb, var(--color-accent) 45%, var(--color-border))",
                boxShadow:
                  padPhase === "superhero"
                    ? "0 0 36px -6px color-mix(in srgb, var(--color-accent) 45%, transparent)"
                    : "none",
              }}
            >
              <div
                className={`pointer-events-none relative -mb-1 h-64 sm:h-72 w-52 sm:w-56 transition-all duration-500 ease-[cubic-bezier(0.22,1.15,0.36,1)] ${
                  padPhase === "air"
                    ? "-translate-y-36 opacity-0 scale-110"
                    : padPhase === "jumping"
                      ? "-translate-x-28 -translate-y-12 scale-90 -rotate-12 opacity-0"
                      : "translate-y-0 opacity-100 scale-100"
                }`}
              >
                <div
                  className={`landing-shockwave-ring pointer-events-none absolute inset-x-2 bottom-2 h-8 transition-opacity duration-300 ${
                    padPhase === "superhero"
                      ? "landing-shockwave-active opacity-100"
                      : "opacity-0"
                  }`}
                />
                <img
                  src={CHARACTER_POSES.landed}
                  alt=""
                  width={CHARACTER_DIMENSIONS.width}
                  height={CHARACTER_DIMENSIONS.height}
                  loading="lazy"
                  decoding="async"
                  className={`absolute inset-0 h-full w-full object-contain drop-shadow-[0_20px_30px_rgba(11,18,32,0.36)] transition-all duration-500 ${
                    padPhase === "superhero"
                      ? "opacity-100 scale-105"
                      : "opacity-0 scale-95 translate-y-2"
                  }`}
                />
                <img
                  src={CHARACTER_POSES.idle}
                  alt=""
                  width={CHARACTER_DIMENSIONS.width}
                  height={CHARACTER_DIMENSIONS.height}
                  loading="lazy"
                  decoding="async"
                  className={`absolute inset-0 h-full w-full object-contain drop-shadow-[0_18px_28px_rgba(11,18,32,0.3)] transition-all duration-600 ease-out ${
                    padPhase === "idle"
                      ? "opacity-100 scale-100 translate-y-0"
                      : "opacity-0 translate-y-4 scale-95"
                  }`}
                />
                <img
                  src={CHARACTER_POSES.fall2}
                  alt=""
                  width={CHARACTER_DIMENSIONS.width}
                  height={CHARACTER_DIMENSIONS.height}
                  loading="lazy"
                  decoding="async"
                  className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-200 ${
                    padPhase === "jumping" ? "opacity-100" : "opacity-0"
                  }`}
                />
              </div>

              <div
                className="h-[3px] w-44 rounded-full transition-all duration-300"
                style={{
                  backgroundColor: "var(--color-accent)",
                  transform: padPhase === "superhero" ? "scaleX(1.12)" : "scaleX(1)",
                }}
              />
              <span
                className="mt-2 font-mono text-[11px] uppercase tracking-[0.2em]"
                style={{ color: padPhase === "superhero" ? "var(--color-accent)" : "var(--color-text-muted)" }}
              >
                {padPhase === "superhero"
                  ? "Superhero Impact!"
                  : padPhase === "idle"
                    ? "Standing Idle · Ready"
                    : "Touchdown Pad"}
              </span>
            </div>
          </div>
        </div>

        {/* Preloaded Full-Width Character Dino Runner (visually revealed only after user starts run!) */}
        <div
          ref={runnerMountRef}
          data-runner-revealed={String(runnerOpen)}
          className={`w-full transition-all duration-500 overflow-hidden ${
            runnerOpen
              ? "max-h-[540px] opacity-100 pointer-events-auto"
              : "max-h-0 opacity-0 pointer-events-none"
          }`}
        >
          {runnerPreloadReady && (
            <Suspense fallback={null}>
              <CharacterRunner
                isActive={runnerOpen}
                autoStartSignal={autoStartSignal}
                onExit={handleExitRunner}
              />
            </Suspense>
          )}
        </div>

        {/* Lower Launchpad Links & Controls Bar */}
        <div
          className="flex flex-col gap-5 border-t pt-6 md:flex-row md:items-center md:justify-between"
          style={{ borderColor: "var(--color-border)" }}
        >
          <div className="space-y-1.5">
            <p className="font-display text-lg">{ownerName}</p>
            <p className="text-xs sm:text-sm" style={{ color: "var(--color-text-muted)" }}>
              © {currentYear} {ownerName}. Crafted with interactive physics, procedural SFX &amp; MERN.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {githubUrl && (
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-full border px-4 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--color-main)",
                  borderColor: "var(--color-border)",
                  color: "var(--color-text-primary)",
                }}
              >
                GitHub
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            )}
            {linkedinUrl && (
              <a
                href={linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-full border px-4 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--color-main)",
                  borderColor: "var(--color-border)",
                  color: "var(--color-text-primary)",
                }}
              >
                LinkedIn
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            )}

            <button
              type="button"
              onClick={() => toggleSound()}
              aria-label={soundOn ? "Mute sound effects" : "Enable sound effects"}
              aria-pressed={soundOn}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border transition-colors"
              style={{
                backgroundColor: "var(--color-main)",
                borderColor: "var(--color-border)",
                color: soundOn ? "var(--color-accent)" : "var(--color-text-muted)",
              }}
            >
              {soundOn ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
            </button>

            <button
              type="button"
              onClick={() => {
                playWhoosh(mode === "dark" ? "open" : "close");
                toggleMode?.();
              }}
              aria-label={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-pressed={mode === "dark"}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border transition-colors"
              style={{
                backgroundColor: "var(--color-main)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            >
              {mode === "dark" ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </Wrapper>
  );
}
