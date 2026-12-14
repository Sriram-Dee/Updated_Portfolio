import { useEffect, useRef, useState } from "react";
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

  const name = resolvedProfile?.name || "Sriram R";
  const parts = name.trim().split(/\s+/);
  const displayWord = parts[0] || "SRIRAM";
  const trailingWord = parts.slice(1).join(" ");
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

  // Cinematic GSAP showreel reveal + center-out ambient breath (dynamically imported to preserve initial JS budget)
  useEffect(() => {
    const root = headingRef.current;
    if (!root || typeof window === "undefined") return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    let cancelled = false;
    let ctx = null;
    let triggerReveal = null;

    const handleIntroDone = () => {
      if (triggerReveal) triggerReveal();
    };
    window.addEventListener("portfolio:intro-done", handleIntroDone);

    import("gsap")
      .then(({ default: gsap }) => {
        if (cancelled || !headingRef.current) return;
        const chars = headingRef.current.querySelectorAll('[data-hero-char="true"]');
        if (!chars.length) return;

        ctx = gsap.context(() => {
          const pausedAtMount = isIntroCurtainActive();
          const tl = gsap.timeline({
            paused: pausedAtMount,
            delay: pausedAtMount ? 0.08 : 0.06,
          });

          tl.fromTo(
            chars,
            {
              yPercent: 112,
              rotateX: -48,
              skewY: 7,
              scale: 1.18,
              transformOrigin: "50% 80% -40px",
            },
            {
              yPercent: 0,
              rotateX: 0,
              skewY: 0,
              scale: 1,
              duration: 0.92,
              stagger: { each: 0.055, from: "center" },
              ease: "expo.out",
            }
          ).to(chars, {
            y: -7,
            scale: 1.02,
            duration: 2.3,
            stagger: { each: 0.14, from: "center", repeat: -1, yoyo: true },
            ease: "sine.inOut",
          });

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
            className="font-display text-center uppercase whitespace-nowrap leading-[0.8] tracking-[-0.058em]"
            style={{
              fontSize: "clamp(4.8rem, min(22.5vw, 29vh), 18.5rem)",
              color: isLight ? "#0F172A" : "var(--color-text-primary)",
              textShadow: isLight
                ? "0 20px 60px rgba(15, 23, 42, 0.1)"
                : "0 20px 70px rgba(34, 211, 238, 0.16)",
              perspective: "1000px",
            }}
          >
            {Array.from(displayWord).map((char, idx) => (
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
