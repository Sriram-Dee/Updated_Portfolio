import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, CodeXml } from "lucide-react";
import HeroCharacterSlot from "@/descent/HeroCharacterSlot";
import { isIntroCurtainActive } from "@/components/portfolio/IntroCurtain";
import { buildVectorWordmarkLayout } from "@/components/portfolio/vectorWordmark";
import { PhoneOnCable } from "@/interactions/PhoneOnCable";
import { playTick } from "@/interactions/soundEngine";
import { useTheme } from "@/theme/ThemeProvider";
import { buildCloudinarySrcSet, optimizeImage } from "./shared/optimizeImage";
import { renderSafeLines } from "./shared/safeText";
import { sanitizeExternalUrl } from "./shared/urlUtils";

const DEFAULT_TAGLINE = "I build MERN apps and AI-assisted tools.";

function useSafeThemeMode() {
  try {
    return useTheme()?.mode ?? "dark";
  } catch {
    return "dark";
  }
}

export default function Hero({ profile = {}, data, headingId = "hero-heading" }) {
  const mode = useSafeThemeMode();
  const isLight = mode === "light";

  const resolvedProfile =
    profile && Object.keys(profile).length > 0 ? profile : data?.profile || {};

  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const headingRef = useRef(null);

  const name = resolvedProfile?.name || "Sriram R";
  const parts = name.trim().split(/\s+/);
  const displayWord = (parts[0] || "SRIRAM").toUpperCase();
  const trailingWord = parts.slice(1).join(" ").toUpperCase();
  const heroWordLayout = useMemo(
    () => buildVectorWordmarkLayout(displayWord, 12),
    [displayWord]
  );
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const title = resolvedProfile?.title || "Software Developer & AI Engineer";
  const rawTagline =
    typeof resolvedProfile?.tagline === "string"
      ? resolvedProfile.tagline.trim()
      : "";
  const tagline = rawTagline || DEFAULT_TAGLINE;
  const avatarSrc = optimizeImage(resolvedProfile?.avatar, {
    width: 240,
    height: 240,
    crop: "fill",
  });
  const avatarSrcSet = buildCloudinarySrcSet(resolvedProfile?.avatar, [
    120,
    240,
    480,
  ]);

  const githubUrl = sanitizeExternalUrl(resolvedProfile?.github);
  const linkedinUrl = sanitizeExternalUrl(resolvedProfile?.linkedin);
  const twitterUrl = sanitizeExternalUrl(resolvedProfile?.twitter);

  useEffect(() => {
    setHeroImgFailed(false);
  }, [resolvedProfile?.avatar]);

  // Cinematic GSAP DrawSVG stroke-to-fill choreography on Hero vector name
  // Synchronized cleanly with IntroCurtain exit via portfolio:intro-done
  useEffect(() => {
    const root = headingRef.current;
    if (!root || typeof window === "undefined") return undefined;
    if (prefersReducedMotion) return undefined;

    let cancelled = false;
    let ctx = null;
    let triggerReveal = null;

    const handleIntroDone = () => {
      if (triggerReveal) triggerReveal();
    };
    window.addEventListener("portfolio:intro-done", handleIntroDone);

    const fillFallbackTimer = window.setTimeout(() => {
      if (cancelled || !headingRef.current) return;
      headingRef.current.querySelectorAll('[data-hero-fill="glyph"]').forEach((node) => {
        if (node.style.opacity === "0") node.style.opacity = "1";
      });
    }, 2600);

    Promise.all([import("gsap"), import("gsap/DrawSVGPlugin")])
      .then(([{ default: gsap }, { DrawSVGPlugin }]) => {
        if (cancelled || !headingRef.current) return;
        gsap.registerPlugin(DrawSVGPlugin);

        const outlineStrokes = headingRef.current.querySelectorAll('[data-hero-draw="glyph"]');
        const wingLines = headingRef.current.querySelectorAll('[data-hero-draw="wing"]');
        const pulseStrokes = headingRef.current.querySelectorAll('[data-hero-draw="pulse"]');
        const fillPaths = headingRef.current.querySelectorAll('[data-hero-fill="glyph"]');
        const badgeNodes = headingRef.current.querySelectorAll('[data-hero-badge="true"]');

        if (!outlineStrokes.length) return;

        ctx = gsap.context(() => {
          const pausedAtMount = isIntroCurtainActive();
          const tl = gsap.timeline({
            paused: pausedAtMount,
            delay: pausedAtMount ? 0.05 : 0.08,
          });

          // Ensure initial pre-draw state cleanly before reveal starts
          gsap.set([...outlineStrokes, ...wingLines], { drawSVG: "0%" });
          gsap.set(pulseStrokes, { drawSVG: "0% 18%", opacity: 0 });
          gsap.set(fillPaths, { opacity: 0 });
          gsap.set(badgeNodes, { opacity: 0, scale: 0.7 });

          // Act I: DrawSVG laser traces architectural wings and block glyph outlines center-out
          tl.to(wingLines, {
            drawSVG: "100%",
            duration: 0.72,
            stagger: 0.08,
            ease: "power2.inOut",
          })
            .to(
              outlineStrokes,
              {
                drawSVG: "100%",
                duration: 1.05,
                stagger: { each: 0.08, from: "center" },
                ease: "power2.inOut",
              },
              0.08
            )
            // Act II: Heavy architectural display fill sweeps into traced outlines
            .to(
              fillPaths,
              {
                opacity: 1,
                duration: 0.48,
                stagger: { each: 0.055, from: "center" },
                ease: "power2.out",
              },
              0.78
            )
            .to(
              outlineStrokes,
              {
                opacity: 0.34,
                duration: 0.5,
                ease: "power1.out",
              },
              1.05
            )
            .to(
              badgeNodes,
              {
                opacity: 0.88,
                scale: 1,
                duration: 0.4,
                ease: "back.out(1.7)",
              },
              1.02
            )
            // Act III: Dramatic DrawSVG laser sheen sweep that glides cleanly across the rim and settles
            .to(
              pulseStrokes,
              {
                opacity: 0.95,
                duration: 0.28,
                ease: "sine.inOut",
              },
              1.18
            )
            .fromTo(
              pulseStrokes,
              { drawSVG: "0% 18%" },
              {
                drawSVG: "100% 100%",
                duration: 1.15,
                stagger: { each: 0.1, from: "center" },
                ease: "power2.inOut",
              },
              1.18
            );

          triggerReveal = () => {
            if (tl.paused()) tl.play(0);
          };
          if (!isIntroCurtainActive() && tl.paused()) {
            tl.play(0);
          }
        }, headingRef);
      })
      .catch(() => {
        if (!cancelled && headingRef.current) {
          headingRef.current.querySelectorAll('[data-hero-fill="glyph"]').forEach((node) => {
            node.style.opacity = "1";
          });
        }
      });

    return () => {
      cancelled = true;
      window.clearTimeout(fillFallbackTimer);
      window.removeEventListener("portfolio:intro-done", handleIntroDone);
      ctx?.revert?.();
    };
  }, [displayWord, prefersReducedMotion, trailingWord]);

  const handleMouseMove = (event) => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    setMouseOffset({ x: nx * 18, y: ny * 12 });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setMouseOffset({ x: 0, y: 0 })}
      className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-hidden pt-[4.5rem] pb-4 sm:pt-20 sm:pb-6"
      style={{
        background: isLight
          ? "linear-gradient(180deg, #CFE6FF 0%, #E7F2FF 48%, var(--color-main) 100%)"
          : "linear-gradient(180deg, #071024 0%, #0D1B38 50%, var(--color-main) 100%)",
      }}
    >
      {/* Multi-plane Atmospheric Clouds / Stratosphere Parallax Horizon (GPU radial gradients — zero blur-filter TBT cost) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          data-parallax-depth="0.55"
          className="sky-cloud-slow absolute -top-8 left-[-8%] h-72 w-[64%] rounded-full"
          style={{
            opacity: isLight ? 0.85 : 0.28,
            background: isLight
              ? "radial-gradient(closest-side, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0) 100%)"
              : "radial-gradient(closest-side, rgba(56,189,248,0.2) 0%, rgba(56,189,248,0) 100%)",
            transform: `translate3d(${mouseOffset.x * 0.45}px, ${mouseOffset.y * 0.35}px, 0)`,
          }}
        />
        <div
          data-parallax-depth="0.7"
          className="sky-cloud-fast absolute top-[14%] right-[-10%] h-80 w-[68%] rounded-full"
          style={{
            opacity: isLight ? 0.88 : 0.26,
            background: isLight
              ? "radial-gradient(closest-side, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0) 100%)"
              : "radial-gradient(closest-side, rgba(251,191,36,0.14) 0%, rgba(251,191,36,0) 100%)",
            transform: `translate3d(${mouseOffset.x * -0.55}px, ${mouseOffset.y * 0.4}px, 0)`,
          }}
        />
        {/* Crisp Horizon Cloud Silhouette Band */}
        <svg
          viewBox="0 0 1440 340"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-[14%] h-44 w-full sm:h-64"
          style={{ opacity: isLight ? 0.72 : 0.16 }}
        >
          <path
            d="M0 240 C160 155, 290 215, 430 165 C570 115, 670 190, 840 135 C990 85, 1140 160, 1290 120 C1370 98, 1415 110, 1440 130 L1440 340 L0 340 Z"
            fill={isLight ? "#FFFFFF" : "var(--color-accent)"}
          />
        </svg>
      </div>

      {/* Minimal Editorial Telemetry Header Row */}
      <div data-hero-ui="true" className="container relative z-30 flex items-center justify-between pt-2">
        <span
          className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.22em]"
          style={{ color: "var(--color-text-secondary)" }}
        >
          <span
            aria-hidden="true"
            className="inline-block h-2 w-2 rounded-full animate-pulse"
            style={{ backgroundColor: "var(--color-accent)" }}
          />
          Available for impactful builds
        </span>

        <span
          className="hidden sm:inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em]"
          style={{ color: "var(--color-text-muted)" }}
        >
          {resolvedProfile?.location || "India · Remote"}
        </span>
      </div>

      {/* Main Centerpiece: Giant Edge-to-Edge Typography (z-10) Directly Behind Seated Character (z-20) */}
      <div className="relative z-10 my-auto flex w-full items-center justify-center px-2 sm:px-6 py-2">
        <div
          data-parallax-depth="0.45"
          className="pointer-events-none absolute inset-x-0 top-[40%] z-10 flex -translate-y-1/2 items-center justify-center overflow-hidden px-1 py-4 select-none"
          style={{
            transform: `translate3d(${mouseOffset.x * -0.45}px, ${mouseOffset.y * -0.25}px, 0)`,
          }}
        >
          <h1
            ref={headingRef}
            id={headingId}
            aria-label={name}
            className="font-display relative flex w-full items-center justify-center uppercase"
            style={{
              color: isLight ? "#0F172A" : "var(--color-text-primary)",
              filter: isLight
                ? "drop-shadow(0 20px 44px rgba(15, 23, 42, 0.12))"
                : "drop-shadow(0 20px 60px rgba(34, 211, 238, 0.18))",
            }}
          >
            <span className="sr-only">{name}</span>
            <svg
              aria-hidden="true"
              viewBox={`-26 -20 ${heroWordLayout.width + (trailingWord ? 64 : 52)} ${heroWordLayout.height + 44}`}
              className="block h-auto w-[92vw] sm:w-[86vw] md:w-[min(80vw,1040px)] max-h-[28vh] overflow-visible"
            >
              <defs>
                <linearGradient id="hero-draw-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="var(--color-accent)" />
                  <stop offset="50%" stopColor="var(--color-accent-secondary, var(--color-accent))" />
                  <stop offset="100%" stopColor="var(--color-accent)" />
                </linearGradient>
              </defs>

              {/* Architectural hairline baseline + framing ticks traced with DrawSVG */}
              <g fill="none" stroke="url(#hero-draw-grad)" strokeLinecap="round" opacity="0.55">
                <path
                  data-hero-draw="wing"
                  d={`M -18 134 L ${Math.round(heroWordLayout.width * 0.28)} 134`}
                  strokeWidth="2"
                />
                <path
                  data-hero-draw="wing"
                  d={`M ${heroWordLayout.width + 18} 134 L ${Math.round(heroWordLayout.width * 0.72)} 134`}
                  strokeWidth="2"
                />
                <path
                  data-hero-draw="wing"
                  d="M -18 14 L -18 -10 L 8 -10"
                  strokeWidth="1.8"
                />
              </g>

              {heroWordLayout.letters.map((glyph) => (
                <g key={glyph.key} transform={`translate(${glyph.x}, 0)`}>
                  <path
                    data-hero-fill="glyph"
                    d={glyph.fillD}
                    fill={isLight ? "#0F172A" : "var(--color-text-primary)"}
                    fillRule="evenodd"
                    style={{ opacity: prefersReducedMotion ? 1 : 0 }}
                  />
                  {glyph.strokes.map((dStr, sIdx) => (
                    <path
                      key={`outline-${sIdx}`}
                      data-hero-draw="glyph"
                      d={dStr}
                      fill="none"
                      stroke="url(#hero-draw-grad)"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                  {glyph.strokes.map((dStr, sIdx) => (
                    <path
                      key={`pulse-${sIdx}`}
                      data-hero-draw="pulse"
                      d={dStr}
                      fill="none"
                      stroke="var(--color-accent)"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ opacity: 0 }}
                    />
                  ))}
                </g>
              ))}

              {trailingWord ? (
                <text
                  data-hero-badge="true"
                  x={heroWordLayout.width + 12}
                  y="24"
                  fill={isLight ? "#0F172A" : "var(--color-text-primary)"}
                  fontSize="28"
                  fontWeight="900"
                  letterSpacing="2"
                  style={{ opacity: prefersReducedMotion ? 0.85 : 0 }}
                >
                  {trailingWord}
                </text>
              ) : null}
            </svg>
          </h1>
        </div>

        {/* Centered Seated Sriram Overlapping Giant Display Typography */}
        <div
          className="relative z-20 w-full flex justify-center"
          style={{
            transform: `translate3d(${mouseOffset.x * 0.25}px, ${mouseOffset.y * 0.18}px, 0)`,
          }}
        >
          <div
            className="relative w-full"
            style={{ width: "min(68vw, 40vh)", maxWidth: "355px" }}
          >
            <HeroCharacterSlot>
              <div className="-translate-x-1/2 -translate-y-1 pointer-events-auto">
                <PhoneOnCable
                  profileName={name}
                  width={136}
                  height={140}
                  anchorX={68}
                  anchorY={6}
                  restLength={46}
                  heroDetachControlled
                />
              </div>
            </HeroCharacterSlot>
            <div
              aria-hidden="true"
              className="pointer-events-none mx-auto -mt-4 h-5 w-52 sm:w-64 rounded-full blur-md"
              style={{
                background: isLight
                  ? "radial-gradient(ellipse at center, rgba(15,23,42,0.22) 0%, transparent 70%)"
                  : "radial-gradient(ellipse at center, rgba(0,0,0,0.55) 0%, transparent 72%)",
              }}
            />
          </div>
        </div>
      </div>

      {/* Editorial Lower Anchor Row: Left Role + CTAs, Right Profile Card + Links + Scroll Cue */}
      <div data-hero-ui="true" className="container relative z-30 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-3 max-w-md">
          <div className="inline-flex items-center gap-2 font-mono text-xs sm:text-sm font-semibold uppercase tracking-[0.18em]">
            <CodeXml size={16} style={{ color: "var(--color-accent)" }} aria-hidden="true" />
            <span style={{ color: "var(--color-text-primary)" }}>{title}</span>
          </div>

          <div
            className="text-sm sm:text-base leading-relaxed"
            style={{ color: "var(--color-text-secondary)" }}
          >
            {renderSafeLines(tagline)}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <a
              href="#work"
              onClick={() => playTick(980)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold shadow-sm transition-transform hover:-translate-y-0.5"
              style={{
                backgroundColor: "var(--color-accent)",
                color: "var(--color-on-accent)",
              }}
            >
              <span>Explore Work</span>
              <ArrowDownRight size={16} aria-hidden="true" />
            </a>
            <a
              href="#contact"
              onClick={() => playTick(880)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold backdrop-blur-md transition-colors"
              style={{
                backgroundColor: "color-mix(in srgb, var(--color-secondary) 80%, transparent)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            >
              <span>Get in touch</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
          {!heroImgFailed && avatarSrc ? (
            <div
              className="inline-flex items-center gap-2.5 rounded-full border p-1.5 pr-3.5 backdrop-blur-md"
              style={{
                backgroundColor: "color-mix(in srgb, var(--color-secondary) 82%, transparent)",
                borderColor: "var(--color-border)",
              }}
            >
              <img
                src={avatarSrc}
                srcSet={avatarSrcSet || undefined}
                sizes="44px"
                alt={`${name} portrait`}
                width={96}
                height={96}
                loading="eager"
                decoding="async"
                onError={() => setHeroImgFailed(true)}
                className="h-10 w-10 rounded-full object-cover"
              />
              <div className="leading-tight">
                <p
                  className="text-xs font-semibold"
                  style={{ color: "var(--color-text-primary)" }}
                >
                  {name}
                </p>
                <p
                  className="text-[11px]"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  Drag phone · Scroll to drop
                </p>
              </div>
            </div>
          ) : null}

          <div className="flex items-center gap-2">
            {githubUrl && (
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub profile"
                onClick={() => playTick(1120)}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-full border px-4 py-2 text-xs font-semibold backdrop-blur-md transition-colors"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--color-secondary) 80%, transparent)",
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
                aria-label="LinkedIn profile"
                onClick={() => playTick(1120)}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-full border px-4 py-2 text-xs font-semibold backdrop-blur-md transition-colors"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--color-secondary) 80%, transparent)",
                  borderColor: "var(--color-border)",
                  color: "var(--color-text-primary)",
                }}
              >
                LinkedIn
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            )}
            {twitterUrl && (
              <a
                href={twitterUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Twitter profile"
                onClick={() => playTick(1120)}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-full border px-4 py-2 text-xs font-semibold backdrop-blur-md transition-colors"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--color-secondary) 80%, transparent)",
                  borderColor: "var(--color-border)",
                  color: "var(--color-text-primary)",
                }}
              >
                Twitter
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            )}
          </div>

          <a
            href="#about"
            aria-label="Scroll down to About section"
            onClick={() => playTick(880)}
            className="hero-float-cue hidden lg:inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-mono uppercase tracking-[0.15em]"
            style={{
              backgroundColor: "var(--color-main)",
              borderColor: "var(--color-border)",
              color: "var(--color-accent)",
            }}
          >
            Jump ↓
          </a>
        </div>
      </div>
    </div>
  );
}
