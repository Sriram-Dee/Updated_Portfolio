/* eslint-disable react-refresh/only-export-components */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playTick, playWhoosh } from "@/interactions/soundEngine";
import { buildVectorWordmarkLayout } from "./vectorWordmark";

const CURTAIN_BARS = [0, 1, 2, 3, 4];

// Module-level flags: replay cleanly on fresh page load/refresh (F5),
// while skipping intra-SPA route transitions (/projects -> /).
let introCompletedThisLoad = false;
let introActiveNow = false;

export function isIntroCurtainActive() {
  return introActiveNow;
}

function shouldShowIntro() {
  if (typeof window === "undefined" || introCompletedThisLoad) return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
    introCompletedThisLoad = true;
    return false;
  }
  return true;
}

/**
 * Immersive GSAP DrawSVGPlugin theatrical aperture intro curtain.
 * Dynamically imports `gsap` + `gsap/DrawSVGPlugin` (0 KB added to initial bundle)
 * to sketch architectural rings, corner viewfinders, circuit rays, and SRIRAM's
 * vector block-letter signature before parting 5 shutters synced to Hero DrawSVG.
 */
export function IntroCurtain({ ownerName = "Sriram R", onComplete = null }) {
  const [visible, setVisible] = useState(() => {
    const show = shouldShowIntro();
    if (show) introActiveNow = true;
    return show;
  });

  const rootRef = useRef(null);
  const stageSvgRef = useRef(null);
  const wordSvgRef = useRef(null);
  const progressRef = useRef(null);
  const auraRef = useRef(null);
  const lockupRef = useRef(null);
  const timelineRef = useRef(null);
  const gsapRef = useRef(null);

  const firstWord = useMemo(
    () =>
      String(ownerName || "Sriram R")
        .trim()
        .split(/\s+/)[0]
        .toUpperCase() || "SRIRAM",
    [ownerName]
  );

  const wordLayout = useMemo(
    () => buildVectorWordmarkLayout(firstWord, 12),
    [firstWord]
  );

  const dismiss = useCallback(() => {
    introCompletedThisLoad = true;
    introActiveNow = false;
    setVisible(false);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("portfolio:intro-done"));
    }
    onComplete?.();
  }, [onComplete]);

  const smoothSkip = useCallback(() => {
    playTick(920);
    if (!rootRef.current || !gsapRef.current) {
      timelineRef.current?.kill?.();
      dismiss();
      return;
    }
    timelineRef.current?.kill?.();
    const gsap = gsapRef.current;
    const bars = rootRef.current.querySelectorAll('[data-intro-column="true"]');
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("portfolio:intro-done"));
    }
    gsap
      .timeline({ onComplete: dismiss })
      .to([lockupRef.current, stageSvgRef.current], {
        opacity: 0,
        scale: 0.96,
        duration: 0.16,
        ease: "power2.out",
      })
      .to(
        bars,
        {
          yPercent: -104,
          duration: 0.34,
          stagger: { each: 0.03, from: "center" },
          ease: "power3.inOut",
        },
        0.03
      );
  }, [dismiss]);

  useEffect(() => {
    if (!visible || typeof window === "undefined") return undefined;

    introActiveNow = true;
    let cancelled = false;
    let ctx = null;
    const counter = { val: 0 };
    const safetyTimer = window.setTimeout(() => {
      if (!cancelled) dismiss();
    }, 3600);

    const handleKey = (event) => {
      if (event.key === "Escape" || event.key === "Enter" || event.key === " ") {
        smoothSkip();
      }
    };
    window.addEventListener("keydown", handleKey);

    Promise.all([import("gsap"), import("gsap/DrawSVGPlugin")])
      .then(([{ default: gsap }, { DrawSVGPlugin }]) => {
        if (cancelled || !rootRef.current) return;
        gsap.registerPlugin(DrawSVGPlugin);
        gsapRef.current = gsap;

        ctx = gsap.context(() => {
          const framePaths = rootRef.current.querySelectorAll('[data-intro-draw="frame"]');
          const rayPaths = rootRef.current.querySelectorAll('[data-intro-draw="rays"]');
          const orbitPaths = rootRef.current.querySelectorAll('[data-intro-draw="orbit"]');
          const ringProgress = rootRef.current.querySelector('[data-intro-draw="progress-ring"]');
          const glyphStrokes = rootRef.current.querySelectorAll('[data-intro-draw="glyph"]');
          const glyphFills = rootRef.current.querySelectorAll('[data-intro-fill="glyph"]');
          const uiItems = rootRef.current.querySelectorAll('[data-intro-ui="true"]');
          const bars = rootRef.current.querySelectorAll('[data-intro-column="true"]');

          const tl = gsap.timeline({
            onComplete: () => {
              if (!cancelled) dismiss();
            },
          });
          timelineRef.current = tl;

          // Act I: Blueprint aperture calibration (corner brackets, orbital HUD & laser rays)
          tl.fromTo(
            auraRef.current,
            { opacity: 0, scale: 0.65 },
            { opacity: 0.95, scale: 1.06, duration: 1.15, ease: "power2.out" },
            0
          )
            .fromTo(
              framePaths,
              { drawSVG: "0%" },
              { drawSVG: "100%", duration: 0.68, stagger: 0.06, ease: "power2.inOut" },
              0
            )
            .fromTo(
              orbitPaths,
              { drawSVG: "50% 50%" },
              { drawSVG: "0% 100%", duration: 0.92, stagger: 0.1, ease: "power3.inOut" },
              0.04
            )
            .fromTo(
              rayPaths,
              { drawSVG: "0%" },
              { drawSVG: "100%", duration: 0.8, stagger: 0.05, ease: "power2.out" },
              0.08
            )
            .fromTo(
              ringProgress,
              { drawSVG: "0%" },
              { drawSVG: "100%", duration: 1.32, ease: "power2.inOut" },
              0.08
            )
            .to(
              orbitPaths,
              { rotation: 18, transformOrigin: "600px 340px", duration: 1.45, ease: "power1.inOut" },
              0.05
            )
            // Act II: GSAP DrawSVG traces SRIRAM contours live, then fills solid display weight
            .fromTo(
              glyphStrokes,
              { drawSVG: "0%", opacity: 1 },
              {
                drawSVG: "100%",
                duration: 0.92,
                stagger: { each: 0.065, from: "center" },
                ease: "power2.inOut",
              },
              0.16
            )
            .fromTo(
              glyphFills,
              { opacity: 0 },
              {
                opacity: 1,
                duration: 0.42,
                stagger: { each: 0.045, from: "center" },
                ease: "power2.out",
              },
              0.86
            )
            .fromTo(
              uiItems,
              { y: 12, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.48, stagger: 0.06, ease: "power3.out" },
              0.18
            )
            .to(
              counter,
              {
                val: 100,
                duration: 1.28,
                ease: "power2.inOut",
                onUpdate: () => {
                  if (progressRef.current) {
                    progressRef.current.textContent = `${String(
                      Math.round(counter.val)
                    ).padStart(2, "0")}%`;
                  }
                },
              },
              0.08
            )
            // Act III: Vector rays whip outward cleanly & 5 theater shutters part to reveal Hero DrawSVG
            .to(
              [...rayPaths, ...framePaths, ...orbitPaths, ringProgress],
              {
                drawSVG: "100% 100%",
                duration: 0.45,
                stagger: 0.02,
                ease: "power3.in",
                onStart: () => playWhoosh("open"),
              },
              1.42
            )
            .to(
              [lockupRef.current, auraRef.current],
              { opacity: 0, scale: 0.94, duration: 0.35, ease: "power2.inOut" },
              1.5
            )
            .to(
              bars,
              {
                yPercent: -104,
                duration: 0.82,
                stagger: { each: 0.065, from: "center" },
                ease: "power4.inOut",
                onStart: () => {
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("portfolio:intro-done"));
                  }
                },
              },
              1.62
            );
        }, rootRef);
      })
      .catch(() => {
        if (!cancelled) dismiss();
      });

    return () => {
      cancelled = true;
      introActiveNow = false;
      window.clearTimeout(safetyTimer);
      window.removeEventListener("keydown", handleKey);
      ctx?.revert?.();
    };
  }, [dismiss, smoothSkip, visible]);

  if (!visible) return null;

  return (
    <div
      ref={rootRef}
      data-testid="gsap-intro-curtain"
      aria-label="Portfolio intro animation"
      className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center overflow-hidden"
    >
      {/* 5-column staggered theater shutter backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 grid grid-cols-5"
      >
        {CURTAIN_BARS.map((idx) => (
          <div
            key={idx}
            data-intro-column="true"
            className="relative h-full w-full border-r last:border-r-0 will-change-transform"
            style={{
              background:
                "linear-gradient(180deg, var(--color-main) 0%, color-mix(in srgb, var(--color-secondary) 88%, var(--color-main)) 100%)",
              borderColor:
                "color-mix(in srgb, var(--color-accent) 16%, transparent)",
            }}
          />
        ))}
      </div>

      {/* Radial spotlight aura */}
      <div
        ref={auraRef}
        aria-hidden="true"
        className="pointer-events-none absolute h-[580px] w-[580px] rounded-full blur-3xl will-change-transform"
        style={{
          opacity: 0,
          background:
            "radial-gradient(circle, color-mix(in srgb, var(--color-accent) 28%, transparent) 0%, color-mix(in srgb, var(--color-accent-secondary, var(--color-accent)) 12%, transparent) 46%, transparent 72%)",
        }}
      />

      {/* Fullscreen DrawSVG Architectural Blueprint & Orbital Aperture Rig */}
      <svg
        ref={stageSvgRef}
        aria-hidden="true"
        viewBox="0 0 1200 680"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      >
        <defs>
          <linearGradient id="intro-draw-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--color-accent)" />
            <stop offset="50%" stopColor="var(--color-accent-secondary, var(--color-accent))" />
            <stop offset="100%" stopColor="var(--color-accent)" />
          </linearGradient>
        </defs>

        {/* Corner Viewfinder L-Brackets */}
        <g fill="none" stroke="url(#intro-draw-grad)" strokeWidth="2" strokeLinecap="square" opacity="0.72">
          <path data-intro-draw="frame" d="M 48 110 L 48 48 L 110 48" />
          <path data-intro-draw="frame" d="M 1090 48 L 1152 48 L 1152 110" />
          <path data-intro-draw="frame" d="M 48 570 L 48 632 L 110 632" />
          <path data-intro-draw="frame" d="M 1090 632 L 1152 632 L 1152 570" />
        </g>

        {/* Precision Telemetry Axis Rays */}
        <g fill="none" stroke="var(--color-accent)" strokeWidth="1" opacity="0.35">
          <path data-intro-draw="rays" d="M 600 340 L 120 340" />
          <path data-intro-draw="rays" d="M 600 340 L 1080 340" />
          <path data-intro-draw="rays" d="M 600 340 L 210 110" />
          <path data-intro-draw="rays" d="M 600 340 L 990 110" />
          <path data-intro-draw="rays" d="M 600 340 L 210 570" />
          <path data-intro-draw="rays" d="M 600 340 L 990 570" />
        </g>

        {/* Concentric Orbital Rings & Real DrawSVG Progress Gauge */}
        <g fill="none">
          <circle
            data-intro-draw="orbit"
            cx="600"
            cy="340"
            r="272"
            stroke="var(--color-accent)"
            strokeWidth="1"
            strokeOpacity="0.28"
          />
          <circle
            data-intro-draw="orbit"
            cx="600"
            cy="340"
            r="196"
            stroke="var(--color-accent-secondary, var(--color-accent))"
            strokeWidth="1.2"
            strokeOpacity="0.38"
          />
          <circle
            data-intro-draw="progress-ring"
            cx="600"
            cy="340"
            r="234"
            stroke="url(#intro-draw-grad)"
            strokeWidth="2.5"
            strokeLinecap="round"
            transform="rotate(-90 600 340)"
          />
        </g>
      </svg>

      {/* Centerpiece DrawSVG Vector Wordmark Lockup */}
      <div
        ref={lockupRef}
        className="relative z-20 flex w-full max-w-2xl flex-col items-center gap-4 px-6 text-center"
      >
        <span
          data-intro-ui="true"
          className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.26em]"
          style={{
            opacity: 0,
            backgroundColor: "color-mix(in srgb, var(--color-secondary) 85%, transparent)",
            borderColor: "color-mix(in srgb, var(--color-accent) 40%, var(--color-border))",
            color: "var(--color-accent)",
          }}
        >
          <span
            aria-hidden="true"
            className="inline-block h-1.5 w-1.5 rounded-full animate-pulse"
            style={{ backgroundColor: "var(--color-accent)" }}
          />
          PORTFOLIO · DRAWSVG STUDIO
        </span>

        {/* DrawSVG traced SRIRAM vector glyph centerpiece */}
        <svg
          ref={wordSvgRef}
          aria-label={firstWord}
          viewBox={`-6 -6 ${wordLayout.width + 12} ${wordLayout.height + 12}`}
          className="h-auto w-[min(66vw,380px)] overflow-visible"
        >
          {wordLayout.letters.map((glyph) => (
            <g key={glyph.key} transform={`translate(${glyph.x}, 0)`}>
              {/* Solid display fill sweeping in once perimeter finishes tracing */}
              <path
                data-intro-fill="glyph"
                d={glyph.fillD}
                fill="var(--color-text-primary)"
                fillRule="evenodd"
                style={{ opacity: 0 }}
              />
              {/* Precision DrawSVG contour + counter strokes */}
              {glyph.strokes.map((dStr, sIdx) => (
                <path
                  key={sIdx}
                  data-intro-draw="glyph"
                  d={dStr}
                  fill="none"
                  stroke="url(#intro-draw-grad)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
            </g>
          ))}
        </svg>

        <p
          data-intro-ui="true"
          className="font-mono text-[11px] uppercase tracking-[0.24em]"
          style={{ opacity: 0, color: "var(--color-text-secondary)" }}
        >
          FULLSTACK &amp; MOTION ARCHITECTURE
        </p>

        <div data-intro-ui="true" className="mt-1 flex items-center gap-3.5" style={{ opacity: 0 }}>
          <span
            ref={progressRef}
            className="font-mono text-xs font-bold tabular-nums tracking-[0.22em]"
            style={{ color: "var(--color-accent)" }}
          >
            00%
          </span>
          <button
            type="button"
            onClick={smoothSkip}
            className="pointer-events-auto inline-flex min-h-[44px] min-w-[44px] items-center rounded-full border px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] transition-colors"
            style={{
              backgroundColor: "var(--color-secondary)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-primary)",
            }}
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  );
}

export default IntroCurtain;
