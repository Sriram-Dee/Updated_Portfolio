import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, CodeXml } from "lucide-react";
import HeroCharacterSlot from "@/descent/HeroCharacterSlot";
import { isIntroCurtainActive } from "@/components/portfolio/IntroCurtain";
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
  const ribbonSvgRef = useRef(null);

  const name = resolvedProfile?.name || "Sriram R";
  const parts = name.trim().split(/\s+/);
  const displayWord = parts[0] || "SRIRAM";
  const trailingWord = parts.slice(1).join(" ");
  const displayLetters = useMemo(() => Array.from(displayWord), [displayWord]);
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

  // Editorial Awwwards masked Archivo Black letter reveal + flowing DrawSVG ribbon sweep
  useEffect(() => {
    const root = headingRef.current;
    if (!root || typeof window === "undefined") return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    let cancelled = false;
    let ctx = null;
    let io = null;
    let triggerReveal = null;

    const handleIntroDone = () => {
      if (triggerReveal) triggerReveal();
    };
    window.addEventListener("portfolio:intro-done", handleIntroDone);

    Promise.all([import("gsap"), import("gsap/DrawSVGPlugin")])
      .then(([{ default: gsap }, { DrawSVGPlugin }]) => {
        if (cancelled || !headingRef.current) return;
        gsap.registerPlugin(DrawSVGPlugin);

        const chars = headingRef.current.querySelectorAll('[data-hero-char="true"]');
        const ribbonPaths =
          ribbonSvgRef.current?.querySelectorAll('[data-hero-ribbon="true"]') || [];
        if (!chars.length) return;

        ctx = gsap.context(() => {
          const pausedAtMount = isIntroCurtainActive();
          const tl = gsap.timeline({
            paused: pausedAtMount,
            delay: pausedAtMount ? 0.04 : 0.06,
          });

          if (ribbonPaths.length) {
            gsap.set(ribbonPaths, { drawSVG: "0%", opacity: 0.85 });
          }

          tl.fromTo(
            chars,
            {
              yPercent: 112,
              rotateX: -42,
              skewY: 6,
              transformOrigin: "50% 80% -42px",
            },
            {
              yPercent: 0,
              rotateX: 0,
              skewY: 0,
              duration: 0.92,
              stagger: { each: 0.055, from: "center" },
              ease: "expo.out",
            },
            0
          );

          let ribbonLoop = null;
          let ribbonPulse = null;
          let isInView = true;

          if (ribbonPaths.length) {
            tl.to(
              ribbonPaths,
              {
                drawSVG: "100%",
                duration: 1.0,
                stagger: 0.1,
                ease: "power3.inOut",
              },
              0.08
            ).add(() => {
              if (cancelled) return;
              ribbonLoop = gsap.fromTo(
                ribbonPaths,
                { drawSVG: "6% 68%" },
                {
                  drawSVG: "32% 96%",
                  duration: 3.4,
                  stagger: 0.35,
                  repeat: -1,
                  yoyo: true,
                  ease: "sine.inOut",
                  paused: !isInView,
                }
              );
              ribbonPulse = gsap.fromTo(
                ribbonPaths,
                { opacity: 0.24 },
                {
                  opacity: 0.92,
                  duration: 2.3,
                  stagger: 0.3,
                  repeat: -1,
                  yoyo: true,
                  ease: "sine.inOut",
                  paused: !isInView,
                }
              );
            }, 1.08);
          }

          if (typeof IntersectionObserver !== "undefined" && headingRef.current) {
            io = new IntersectionObserver(
              (entries) => {
                isInView = Boolean(entries[0]?.isIntersecting);
                if (isInView) {
                  ribbonLoop?.resume();
                  ribbonPulse?.resume();
                } else {
                  ribbonLoop?.pause();
                  ribbonPulse?.pause();
                }
              },
              { threshold: 0.05 }
            );
            io.observe(headingRef.current);
          }

          triggerReveal = () => {
            if (tl.paused()) tl.play(0);
          };
          if (!isIntroCurtainActive() && tl.paused()) {
            tl.play(0);
          }
        }, headingRef);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      io?.disconnect();
      window.removeEventListener("portfolio:intro-done", handleIntroDone);
      ctx?.revert?.();
    };
  }, [displayWord, trailingWord]);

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
      {/* Multi-plane Atmospheric Clouds / Stratosphere Parallax Horizon */}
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
        {/* Rolling accent terrain ridge acting as the studio floor directly beneath the seated chair */}
        <svg
          viewBox="0 0 1440 380"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-[55%] w-full sm:h-[48%]"
          style={{
            opacity: isLight ? 0.78 : 0.24,
            maskImage:
              "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.85) 56%, rgba(0,0,0,0.22) 86%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.85) 56%, rgba(0,0,0,0.22) 86%, transparent 100%)",
          }}
        >
          <path
            d="M0 165 C220 122, 400 124, 540 96 C645 86, 685 88, 720 88 C755 88, 795 86, 900 96 C1040 124, 1220 122, 1440 140 L1440 380 L0 380 Z"
            fill={isLight ? "#FFFFFF" : "var(--color-accent)"}
          />
        </svg>
      </div>

      {/* Minimal Top-Right Location Stamp */}
      <div
        data-hero-ui="true"
        className="container relative z-30 hidden sm:flex items-center justify-end pt-2"
      >
        <span
          className="font-mono text-[10px] uppercase tracking-[0.22em]"
          style={{ color: "var(--color-text-muted)" }}
        >
          {resolvedProfile?.location || "India · Remote"}
        </span>
      </div>

      {/* Main Centerpiece: Giant Edge-to-Edge Archivo Black Typography (z-10) Directly Behind Seated Character (z-20) */}
      <div className="relative z-10 my-auto flex w-full items-center justify-center px-2 sm:px-6 pt-6 pb-2 sm:pt-10">
        {/* Outer wrapper owns exact vertical centering; inner wrappers isolate ScrollTrigger parallax & mouse offset so dragging phone never shifts heading Y */}
        <div
          data-hero-name-anchor="true"
          className="pointer-events-none absolute inset-x-0 top-[42%] z-10 -translate-y-1/2 select-none"
        >
          <div data-parallax-depth="0.45" className="flex w-full items-center justify-center overflow-hidden px-4 sm:px-8 py-6">
            <div
              className="relative flex w-full flex-col items-center justify-center"
              style={{
                transform: `translate3d(${mouseOffset.x * -0.45}px, ${mouseOffset.y * -0.25}px, 0)`,
              }}
            >
              {/* Subtle flowing DrawSVG calligraphy ribbons weaving smoothly behind display letters */}
              <svg
                ref={ribbonSvgRef}
                aria-hidden="true"
                viewBox="0 0 1200 220"
                preserveAspectRatio="xMidYMid meet"
                className="pointer-events-none absolute inset-x-0 top-1/2 h-auto w-[96vw] max-w-[1320px] -translate-y-1/2 overflow-visible"
              >
                <defs>
                  <linearGradient id="hero-ribbon-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.18" />
                    <stop offset="50%" stopColor="var(--color-accent-secondary, var(--color-accent))" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0.22" />
                  </linearGradient>
                </defs>
                <g fill="none" stroke="url(#hero-ribbon-grad)" strokeLinecap="round">
                  <path
                    data-hero-ribbon="true"
                    d="M 20 165 C 240 55, 480 210, 720 112 C 920 30, 1060 135, 1185 90"
                    strokeWidth="3"
                    style={{ opacity: 0 }}
                  />
                  <path
                    data-hero-ribbon="true"
                    d="M 70 192 Q 600 132 1130 188"
                    strokeWidth="2"
                    style={{ opacity: 0 }}
                  />
                </g>
              </svg>

              <h1
                ref={headingRef}
                id={headingId}
                aria-label={name}
                className="font-display relative z-10 text-center uppercase whitespace-nowrap leading-[0.8] tracking-[-0.036em]"
                style={{
                  fontSize: "clamp(3.5rem, min(18.8vw, 35vh), 17rem)",
                  color: isLight ? "#0F172A" : "var(--color-text-primary)",
                  textShadow: isLight
                    ? "0 20px 60px rgba(15, 23, 42, 0.1)"
                    : "0 20px 70px rgba(34, 211, 238, 0.16)",
                  perspective: "1000px",
                }}
              >
                {displayLetters.map((char, idx) => (
                  <span
                    key={`${char}-${idx}`}
                    data-hero-char="true"
                    aria-hidden="true"
                    className="inline-block will-change-transform"
                  >
                    {char}
                  </span>
                ))}
                {trailingWord ? (
                  <span
                    data-hero-char="true"
                    aria-hidden="true"
                    className="ml-1.5 inline-block align-top text-[0.2em] tracking-normal opacity-80"
                  >
                    {" "}
                    {trailingWord}
                  </span>
                ) : null}
              </h1>
            </div>
          </div>
        </div>

        {/* Centered Seated Sriram Resting Directly on the Curvy Accent Hill Floor */}
        <div className="relative z-20 w-full flex justify-center translate-y-4 sm:translate-y-5">
          <div
            className="relative w-full"
            style={{ width: "min(68vw, 40vh)", maxWidth: "355px" }}
          >
            {/* Crisp contact shadows directly kissing rear chair casters and front sneaker soles */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 bottom-[10.5%] z-10 h-3 w-[60%] -translate-x-1/2 rounded-full blur-[4px]"
              style={{
                background: isLight
                  ? "radial-gradient(ellipse at center, rgba(15,23,42,0.34) 0%, rgba(15,23,42,0.08) 65%, transparent 100%)"
                  : "radial-gradient(ellipse at center, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.28) 65%, transparent 100%)",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 bottom-[4.8%] z-10 h-3.5 w-[78%] -translate-x-1/2 rounded-full blur-[5px]"
              style={{
                background: isLight
                  ? "radial-gradient(ellipse at center, rgba(15,23,42,0.32) 0%, rgba(15,23,42,0.08) 62%, transparent 100%)"
                  : "radial-gradient(ellipse at center, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.25) 62%, transparent 100%)",
              }}
            />
            <div
              className="relative z-20"
              style={{
                transform: `translate3d(${mouseOffset.x * 0.22}px, 0, 0)`,
              }}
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
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Editorial Micro-Bar: Identity Left + Actions Right */}
      <div
        data-hero-ui="true"
        className="container relative z-30 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-1"
      >
        <div className="max-w-lg">
          <div
            className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em]"
            style={{ color: "var(--color-accent)" }}
          >
            <CodeXml size={13} aria-hidden="true" />
            <span>{title}</span>
          </div>
          <div
            className="mt-1 text-sm sm:text-base leading-snug line-clamp-1"
            style={{ color: "var(--color-text-secondary)" }}
          >
            {renderSafeLines(tagline)}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <a
              href="#work"
              onClick={() => playTick(960)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2 text-xs sm:text-sm font-semibold transition-transform hover:-translate-y-0.5"
              style={{
                backgroundColor: "var(--color-accent)",
                color: "var(--color-on-accent)",
                boxShadow: "0 10px 26px -10px var(--color-accent)",
              }}
            >
              <span>Explore Work</span>
              <ArrowDownRight size={15} aria-hidden="true" />
            </a>
            <a
              href="#contact"
              onClick={() => playTick(880)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold backdrop-blur-md transition-transform hover:-translate-y-0.5"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--color-secondary) 82%, transparent)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            >
              <span>Get in touch</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Minimalist Profile Chip + Social Links + Dive Prompt */}
        <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
          {avatarSrc && !heroImgFailed && (
            <div
              className="hidden sm:inline-flex items-center gap-2.5 rounded-full border pl-1.5 pr-3.5 py-1.5 backdrop-blur-md"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--color-secondary) 78%, transparent)",
                borderColor: "var(--color-border)",
              }}
            >
              <img
                src={avatarSrc}
                srcSet={avatarSrcSet || undefined}
                sizes="40px"
                alt={`${name} portrait`}
                width={96}
                height={96}
                decoding="async"
                fetchPriority="high"
                onError={() => setHeroImgFailed(true)}
                className="h-8 w-8 rounded-full object-cover"
              />
              <div className="text-left leading-tight">
                <p
                  className="text-xs font-semibold"
                  style={{ color: "var(--color-text-primary)" }}
                >
                  {name}
                </p>
                <p
                  className="text-[10px]"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  Drag phone · Scroll to drop
                </p>
              </div>
            </div>
          )}

          {githubUrl && (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub profile"
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-medium backdrop-blur-md transition-colors"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--color-secondary) 78%, transparent)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            >
              GitHub <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          )}
          {linkedinUrl && (
            <a
              href={linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn profile"
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-medium backdrop-blur-md transition-colors"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--color-secondary) 78%, transparent)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            >
              LinkedIn <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          )}
          {twitterUrl && (
            <a
              href={twitterUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Twitter profile"
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-medium backdrop-blur-md transition-colors"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--color-secondary) 78%, transparent)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            >
              X <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          )}

          <a
            href="#about"
            onClick={() => playTick(800)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] backdrop-blur-md transition-transform hover:translate-y-0.5"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--color-secondary) 78%, transparent)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-secondary)",
            }}
          >
            Jump
            <span aria-hidden="true" className="animate-bounce">
              ↓
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}
