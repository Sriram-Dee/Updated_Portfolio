/* eslint-disable react-refresh/only-export-components */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playTick, playWhoosh } from "@/interactions/soundEngine";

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
 * Editorial Awwwards-inspired split-shutter intro curtain driven by GSAP + DrawSVGPlugin.
 * Dynamically imports GSAP/DrawSVGPlugin (0 KB added to initial JS bundle),
 * sweeps fluid minimalist signature curves across the canvas while masked Archivo Black
 * typography rises and floods cleanly before parting into the Hero section.
 */
export function IntroCurtain({ ownerName = "Sriram R", onComplete = null }) {
  const [visible, setVisible] = useState(() => {
    const show = shouldShowIntro();
    if (show) introActiveNow = true;
    return show;
  });

  const rootRef = useRef(null);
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

  const letters = useMemo(() => Array.from(firstWord), [firstWord]);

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
      .to([lockupRef.current, auraRef.current], {
        opacity: 0,
        y: -18,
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
    }, 3400);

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
          const silkPaths = rootRef.current.querySelectorAll('[data-intro-draw="silk"]');
          const chars = rootRef.current.querySelectorAll('[data-intro-char="true"]');
          const uiItems = rootRef.current.querySelectorAll('[data-intro-ui="true"]');
          const bars = rootRef.current.querySelectorAll('[data-intro-column="true"]');

          const tl = gsap.timeline({
            onComplete: () => {
              if (!cancelled) dismiss();
            },
          });
          timelineRef.current = tl;

          gsap.set(silkPaths, { drawSVG: "0%" });

          // Act I: Smooth radial glow & flowing DrawSVG silk curves across viewport
          tl.fromTo(
            auraRef.current,
            { opacity: 0, scale: 0.72 },
            { opacity: 0.9, scale: 1.04, duration: 1.05, ease: "power2.out" },
            0
          )
            .to(
              silkPaths,
              {
                drawSVG: "100%",
                duration: 1.05,
                stagger: 0.1,
                ease: "power3.inOut",
              },
              0.04
            )
            // Act II: Editorial masked Archivo Black typography sweeps upward cleanly
            .fromTo(
              chars,
              {
                yPercent: 118,
                rotateX: -44,
                skewY: 6,
                opacity: 0,
                transformOrigin: "50% 85% -36px",
              },
              {
                yPercent: 0,
                rotateX: 0,
                skewY: 0,
                opacity: 1,
                duration: 0.84,
                stagger: { each: 0.045, from: "center" },
                ease: "expo.out",
              },
              0.14
            )
            .fromTo(
              uiItems,
              { y: 14, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.55, stagger: 0.07, ease: "power3.out" },
              0.24
            )
            .to(
              counter,
              {
                val: 100,
                duration: 1.15,
                ease: "power2.inOut",
                onUpdate: () => {
                  if (progressRef.current) {
                    progressRef.current.textContent = `${String(
                      Math.round(counter.val)
                    ).padStart(2, "0")}`;
                  }
                },
              },
              0.08
            )
            // Act III: Fluid DrawSVG strokes whip out cleanly as shutter panels open to Hero
            .to(
              silkPaths,
              {
                drawSVG: "100% 100%",
                duration: 0.48,
                stagger: 0.05,
                ease: "power3.in",
                onStart: () => playWhoosh("open"),
              },
              1.3
            )
            .to(
              [lockupRef.current, auraRef.current],
              { opacity: 0, y: -28, duration: 0.34, ease: "power2.inOut" },
              1.38
            )
            .to(
              bars,
              {
                yPercent: -104,
                duration: 0.84,
                stagger: { each: 0.06, from: "center" },
                ease: "power4.inOut",
                onStart: () => {
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("portfolio:intro-done"));
                  }
                },
              },
              1.48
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
      {/* 5-column clean seamless backdrop shutters */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 grid grid-cols-5"
      >
        {CURTAIN_BARS.map((idx) => (
          <div
            key={idx}
            data-intro-column="true"
            className="h-full w-full will-change-transform"
            style={{
              background:
                "linear-gradient(180deg, var(--color-main) 0%, color-mix(in srgb, var(--color-secondary) 90%, var(--color-main)) 100%)",
            }}
          />
        ))}
      </div>

      {/* Atmospheric ambient radial bloom (responsive across mobile & desktop) */}
      <div
        ref={auraRef}
        aria-hidden="true"
        className="pointer-events-none absolute h-[74vw] w-[74vw] min-h-[280px] min-w-[280px] max-h-[560px] max-w-[560px] rounded-full blur-3xl will-change-transform"
        style={{
          opacity: 0,
          background:
            "radial-gradient(circle, color-mix(in srgb, var(--color-accent) 22%, transparent) 0%, color-mix(in srgb, var(--color-accent-secondary, var(--color-accent)) 10%, transparent) 48%, transparent 72%)",
        }}
      />

      {/* Responsive DrawSVG Flowing Silk Ribbons scaled cleanly for both mobile portrait and desktop */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 320"
        preserveAspectRatio="xMidYMid meet"
        className="pointer-events-none absolute inset-x-0 top-1/2 z-10 h-auto w-[108vw] sm:w-full max-w-[1440px] -translate-x-[4vw] sm:translate-x-0 -translate-y-1/2 overflow-visible"
      >
        <defs>
          <linearGradient id="intro-silk-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.18" />
            <stop offset="50%" stopColor="var(--color-accent-secondary, var(--color-accent))" stopOpacity="0.92" />
            <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0.22" />
          </linearGradient>
        </defs>
        <g fill="none" stroke="url(#intro-silk-grad)" strokeLinecap="round">
          <path
            data-intro-draw="silk"
            d="M 10 235 C 240 80, 460 275, 680 150 C 880 35, 1040 195, 1190 105"
            strokeWidth="3"
          />
          <path
            data-intro-draw="silk"
            d="M 20 115 C 260 250, 470 55, 700 185 C 895 290, 1050 115, 1185 215"
            strokeWidth="2"
            opacity="0.72"
          />
          <path
            data-intro-draw="silk"
            d="M 110 278 Q 600 190 1090 265"
            strokeWidth="1.6"
            opacity="0.48"
          />
        </g>
      </svg>

      {/* Clean Editorial Archivo Black Lockup spanning >= 75% viewport width on mobile & desktop */}
      <div
        ref={lockupRef}
        className="relative z-20 flex w-full flex-col items-center gap-3 sm:gap-4 px-2 sm:px-6 text-center"
      >
        <span
          data-intro-ui="true"
          className="font-mono text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] sm:tracking-[0.32em]"
          style={{ opacity: 0, color: "var(--color-accent)" }}
        >
          SRIRAM R · PORTFOLIO
        </span>

        <div className="flex w-full justify-center overflow-hidden px-5 sm:px-10 py-5" style={{ perspective: "900px" }}>
          <p
            aria-label={firstWord}
            className="flex items-center justify-center font-display uppercase whitespace-nowrap leading-[0.82] tracking-[-0.036em]"
            style={{
              fontSize: "clamp(3.2rem, min(18.6vw, 36vh), 16rem)",
              color: "var(--color-text-primary)",
            }}
          >
            {letters.map((char, idx) => (
              <span
                key={`${char}-${idx}`}
                data-intro-char="true"
                aria-hidden="true"
                className="inline-block will-change-transform"
                style={{ opacity: 0 }}
              >
                {char}
              </span>
            ))}
          </p>
        </div>

        <div data-intro-ui="true" className="mt-2 flex items-center gap-4" style={{ opacity: 0 }}>
          <span
            ref={progressRef}
            className="font-mono text-xs font-bold tabular-nums tracking-[0.26em]"
            style={{ color: "var(--color-text-secondary)" }}
          >
            00
          </span>
          <button
            type="button"
            onClick={smoothSkip}
            className="pointer-events-auto inline-flex min-h-[44px] min-w-[44px] items-center rounded-full border px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] transition-colors"
            style={{
              backgroundColor: "color-mix(in srgb, var(--color-secondary) 85%, transparent)",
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
