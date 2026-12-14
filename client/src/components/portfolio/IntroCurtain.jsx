/* eslint-disable react-refresh/only-export-components */
import { useCallback, useEffect, useRef, useState } from "react";
import { playTick, playWhoosh } from "@/interactions/soundEngine";

const CURTAIN_BARS = [0, 1, 2, 3, 4];

// Module-level flag: replays cleanly on every fresh page load/refresh (F5),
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
 * Theatrical GSAP-inspired split-shutter intro curtain.
 * Mounts immediately at t=0 on initial home page load/refresh, animates per-letter
 * masked typography with radial spotlight bloom and tabular scanline progress,
 * then parts 5 shutters in a silky center-out wave synced to Hero reveal.
 */
export function IntroCurtain({ ownerName = "Sriram R", onComplete = null }) {
  const [visible, setVisible] = useState(() => {
    const show = shouldShowIntro();
    if (show) introActiveNow = true;
    return show;
  });
  const rootRef = useRef(null);
  const progressRef = useRef(null);
  const barFillRef = useRef(null);
  const auraRef = useRef(null);
  const seamRef = useRef(null);
  const lockupRef = useRef(null);
  const timelineRef = useRef(null);
  const gsapRef = useRef(null);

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
    rootRef.current.style.pointerEvents = "none";
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("portfolio:intro-done"));
    }
    gsap
      .timeline({ onComplete: dismiss })
      .to(lockupRef.current, {
        opacity: 0,
        y: -20,
        duration: 0.18,
        ease: "power2.out",
      })
      .to(
        bars,
        {
          yPercent: -104,
          duration: 0.36,
          stagger: { each: 0.03, from: "center" },
          ease: "power3.inOut",
        },
        0.04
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
    }, 3200);

    const handleKey = (event) => {
      if (event.key === "Escape" || event.key === "Enter" || event.key === " ") {
        smoothSkip();
      }
    };
    window.addEventListener("keydown", handleKey);

    import("gsap")
      .then(({ default: gsap }) => {
        if (cancelled || !rootRef.current) return;
        gsapRef.current = gsap;

        ctx = gsap.context(() => {
          const badge = rootRef.current.querySelector('[data-intro-badge="true"]');
          const chars = rootRef.current.querySelectorAll('[data-intro-char="true"]');
          const subtitle = rootRef.current.querySelector('[data-intro-sub="true"]');
          const bars = rootRef.current.querySelectorAll('[data-intro-column="true"]');

          const tl = gsap.timeline({
            onComplete: () => {
              if (!cancelled) dismiss();
            },
          });
          timelineRef.current = tl;

          // Act I: Theatrical spotlight bloom + masked per-letter kinetic reveal
          tl.fromTo(
            auraRef.current,
            { opacity: 0, scale: 0.68 },
            { opacity: 0.92, scale: 1.06, duration: 1.15, ease: "power2.out" },
            0
          )
            .fromTo(
              badge,
              { yPercent: 120, opacity: 0 },
              { yPercent: 0, opacity: 1, duration: 0.55, ease: "power3.out" },
              0.08
            )
            .fromTo(
              chars,
              {
                yPercent: 125,
                rotateX: -55,
                skewY: 6,
                opacity: 0,
                transformOrigin: "50% 80% -30px",
              },
              {
                yPercent: 0,
                rotateX: 0,
                skewY: 0,
                opacity: 1,
                duration: 0.78,
                stagger: { each: 0.045, from: "center" },
                ease: "power4.out",
              },
              0.12
            )
            .fromTo(
              subtitle,
              { yPercent: 100, opacity: 0, letterSpacing: "0.34em" },
              {
                yPercent: 0,
                opacity: 1,
                letterSpacing: "0.24em",
                duration: 0.68,
                ease: "power3.out",
              },
              0.28
            )
            .fromTo(
              barFillRef.current,
              { scaleX: 0 },
              { scaleX: 1, duration: 1.12, ease: "power2.inOut" },
              0.08
            )
            .to(
              counter,
              {
                val: 100,
                duration: 1.12,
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
            // Act II: Center seam flashes across screen as lockup rises smoothly
            .fromTo(
              seamRef.current,
              { scaleX: 0, opacity: 0.9 },
              { scaleX: 1, opacity: 0, duration: 0.55, ease: "power3.inOut" },
              1.14
            )
            .to(
              lockupRef.current,
              {
                opacity: 0,
                y: -36,
                scale: 0.94,
                duration: 0.42,
                ease: "power3.inOut",
                onStart: () => {
                  playWhoosh("open");
                },
              },
              1.18
            )
            .to(
              auraRef.current,
              { opacity: 0, scale: 1.25, duration: 0.5, ease: "power2.out" },
              1.2
            )
            // Act III: 5 vertical shutters part with silky center-out easing while Hero rises
            .to(
              bars,
              {
                yPercent: -104,
                duration: 0.92,
                stagger: { each: 0.08, from: "center" },
                ease: "power4.inOut",
                onStart: () => {
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("portfolio:intro-done"));
                  }
                },
              },
              1.28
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

  const firstWord = String(ownerName || "Sriram R")
    .trim()
    .split(/\s+/)[0]
    .toUpperCase();

  return (
    <div
      ref={rootRef}
      data-testid="gsap-intro-curtain"
      aria-label="Portfolio intro animation"
      className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center overflow-hidden"
    >
      {/* 5-column staggered GSAP shutter backdrop with subtle cinematic sheen */}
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
                "linear-gradient(180deg, var(--color-main) 0%, color-mix(in srgb, var(--color-secondary) 86%, var(--color-main)) 100%)",
              borderColor:
                "color-mix(in srgb, var(--color-accent) 16%, transparent)",
            }}
          />
        ))}
      </div>

      {/* Subtle corner registration marks & ambient spotlight bloom */}
      <div
        ref={auraRef}
        aria-hidden="true"
        className="pointer-events-none absolute h-[520px] w-[520px] rounded-full blur-3xl will-change-transform"
        style={{
          opacity: 0,
          background:
            "radial-gradient(circle, color-mix(in srgb, var(--color-accent) 26%, transparent) 0%, color-mix(in srgb, var(--color-accent-secondary, var(--color-accent)) 10%, transparent) 45%, transparent 72%)",
        }}
      />

      {/* Illuminated center parting seam */}
      <div
        ref={seamRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 z-10 h-[2px] -translate-y-1/2 origin-center will-change-transform"
        style={{
          opacity: 0,
          background:
            "linear-gradient(90deg, transparent 0%, var(--color-accent) 30%, var(--color-accent-secondary, var(--color-accent)) 70%, transparent 100%)",
          boxShadow: "0 0 24px var(--color-accent)",
        }}
      />

      {/* Centered kinetic lockup + GSAP scanline bar */}
      <div
        ref={lockupRef}
        className="relative z-20 flex w-full max-w-lg flex-col items-center gap-4 px-6 text-center"
      >
        <div className="overflow-hidden">
          <span
            data-intro-badge="true"
            className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.26em]"
            style={{
              opacity: 0,
              backgroundColor: "color-mix(in srgb, var(--color-secondary) 85%, transparent)",
              borderColor: "color-mix(in srgb, var(--color-accent) 35%, var(--color-border))",
              color: "var(--color-accent)",
            }}
          >
            <span
              aria-hidden="true"
              className="inline-block h-1.5 w-1.5 rounded-full animate-pulse"
              style={{ backgroundColor: "var(--color-accent)" }}
            />
            PORTFOLIO · V3 ENGINE
          </span>
        </div>

        <div
          className="overflow-hidden py-1"
          style={{ perspective: "750px" }}
        >
          <p
            aria-label={firstWord}
            className="flex items-center justify-center font-display text-5xl sm:text-7xl md:text-8xl uppercase tracking-[-0.04em]"
            style={{ color: "var(--color-text-primary)" }}
          >
            {firstWord.split("").map((char, idx) => (
              <span
                key={`${char}-${idx}`}
                data-intro-char="true"
                className="inline-block will-change-transform"
                style={{ opacity: 0 }}
              >
                {char}
              </span>
            ))}
          </p>
        </div>

        <div className="overflow-hidden">
          <p
            data-intro-sub="true"
            className="font-mono text-[11px] uppercase tracking-[0.24em]"
            style={{ opacity: 0, color: "var(--color-text-secondary)" }}
          >
            FULLSTACK &amp; MOTION ARCHITECTURE
          </p>
        </div>

        {/* Sleek GSAP-style scan progress bar */}
        <div
          aria-hidden="true"
          className="h-[2px] w-52 overflow-hidden rounded-full"
          style={{ backgroundColor: "var(--color-border)" }}
        >
          <div
            ref={barFillRef}
            className="h-full w-full origin-left"
            style={{
              background:
                "linear-gradient(90deg, var(--color-accent), var(--color-accent-secondary, var(--color-accent)))",
            }}
          />
        </div>

        <div className="mt-1 flex items-center gap-3.5">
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
