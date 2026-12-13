import { useEffect, useRef } from "react";
import {
  ArrowDownRight,
  Cpu,
  Github,
  Linkedin,
  Mail,
  MapPin,
  Sparkles,
  Twitter,
} from "lucide-react";
import { HeroCharacterSlot } from "@/descent/HeroCharacterSlot";
import { PhoneOnCable } from "@/interactions/PhoneOnCable";
import { playTick } from "@/interactions/soundEngine";
import { buildCloudinarySrcSet, optimizeImage } from "./shared/optimizeImage";
import { sanitizeExternalUrl } from "./shared/urlUtils";
import { getInitials } from "@/utils/helpers";

const DEFAULT_TAGLINE = "I build MERN apps and AI-assisted tools.";

const SOCIAL_ITEMS = [
  { key: "github", label: "GitHub", Icon: Github },
  { key: "linkedin", label: "LinkedIn", Icon: Linkedin },
  { key: "twitter", label: "Twitter", Icon: Twitter },
];

const MARQUEE_ITEMS = [
  "FULL-STACK MERN",
  "AI-NATIVE WORKFLOWS",
  "MODEL CONTEXT PROTOCOL",
  "CHARACTER DESCENT",
  "WEB AUDIO & PARALLAX",
  "SYSTEM ARCHITECTURE",
];

/**
 * Hero section (`#hero` browser layer). Open architectural studio horizon pairing
 * monumental typography on left with unboxed illuminated character workstation,
 * interactive holographic code ribbon, and spring-physics PhoneOnCable on right.
 */
export default function Hero({ profile = {}, headingId = "hero-heading" }) {
  const name = profile?.name || "Sriram R";
  const title = profile?.title || "Full Stack Developer";
  const tagline = profile?.tagline?.trim() || DEFAULT_TAGLINE;
  const optimizedAvatar = optimizeImage(profile?.avatar, { width: 384 });
  const avatarSrcSet = buildCloudinarySrcSet(profile?.avatar, [192, 384]);

  const stageTiltRef = useRef(null);
  const echoTextRef = useRef(null);

  const socialLinks = SOCIAL_ITEMS.map(({ key, label, Icon }) => ({
    key,
    label,
    Icon,
    href: sanitizeExternalUrl(profile?.[key]),
  })).filter((item) => Boolean(item.href));

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reducedMotion) return undefined;

    let rafId = 0;
    const syncEchoParallax = () => {
      rafId = 0;
      if (!echoTextRef.current) return;
      const offset = Math.min(56, window.scrollY * 0.16);
      echoTextRef.current.style.transform = `translate3d(${offset * 0.4}px, ${offset * 0.25}px, 0)`;
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncEchoParallax);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const handleStagePointerMove = (event) => {
    const el = stageTiltRef.current;
    if (!el || typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia?.("(pointer: coarse)").matches) return;

    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `perspective(1200px) rotateY(${(nx * 6.5).toFixed(2)}deg) rotateX(${(-ny * 5.5).toFixed(2)}deg)`;
  };

  const resetStageTilt = () => {
    if (stageTiltRef.current) {
      stageTiltRef.current.style.transform =
        "perspective(1200px) rotateY(0deg) rotateX(0deg)";
    }
  };

  return (
    <div className="relative flex min-h-[100dvh] flex-col justify-between overflow-x-clip">
      {/* Full-bleed blueprint coordinates and atmospheric horizon lighting */}
      <div
        aria-hidden="true"
        className="studio-grid-bg pointer-events-none absolute inset-0 opacity-30"
      />
      <div
        aria-hidden="true"
        className="studio-spotlight pointer-events-none absolute inset-0"
      />

      <div className="container relative flex flex-1 flex-col justify-center pt-20 pb-4 md:pt-28 md:pb-10">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-6">
          {/* Left Column: Monumental Display Identity & Hairline Metadata */}
          <div className="space-y-5 sm:space-y-7 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-4">
              {optimizedAvatar ? (
                <img
                  src={optimizedAvatar}
                  srcSet={avatarSrcSet || undefined}
                  sizes="(max-width: 768px) 80px, 96px"
                  width={96}
                  height={96}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  alt={`${name} portrait`}
                  className="h-20 w-20 rounded-2xl border-2 object-cover shadow-lg sm:h-24 sm:w-24"
                  style={{ borderColor: "var(--color-accent)" }}
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex h-20 w-20 items-center justify-center rounded-2xl border-2 text-xl font-bold shadow-lg sm:h-24 sm:w-24"
                  style={{
                    backgroundColor: "var(--color-secondary)",
                    borderColor: "var(--color-accent)",
                    color: "var(--color-accent)",
                  }}
                >
                  {getInitials(name)}
                </div>
              )}

              <div className="space-y-2">
                <span
                  className="inline-flex items-center gap-2 font-mono text-xs font-bold tracking-[0.16em] uppercase"
                  style={{ color: "var(--color-accent)" }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: "var(--color-accent)" }}
                  />
                  <span>{title}</span>
                </span>
                <div
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  {profile?.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={13} aria-hidden="true" />
                      <span>{profile.location}</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                    <Sparkles
                      size={12}
                      style={{ color: "var(--color-accent)" }}
                      aria-hidden="true"
                    />
                    <span>SCROLL-LED DESCENT</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="relative space-y-5">
              {/* Architectural outline depth echo */}
              <div
                ref={echoTextRef}
                aria-hidden="true"
                className="font-display editorial-display editorial-outline pointer-events-none absolute -top-3 left-1.5 hidden select-none opacity-45 will-change-transform sm:block"
              >
                {name}
              </div>

              <h1
                id={headingId}
                className="font-display editorial-display relative"
                style={{ color: "var(--color-text-primary)" }}
              >
                {name}
              </h1>

              <p
                className="max-w-xl text-lg leading-relaxed font-medium sm:text-2xl sm:leading-snug"
                style={{ color: "var(--color-text-secondary)" }}
              >
                {tagline}
              </p>
            </div>

            {/* Minimalist Hairline Telemetry Ledger (unboxed) */}
            <div
              className="grid max-w-lg grid-cols-3 border-y py-3"
              style={{ borderColor: "var(--color-border)" }}
            >
              {[
                { label: "01 // Stack", value: "MERN + AI" },
                { label: "02 // Protocol", value: "MCP Native" },
                { label: "03 // Mode", value: "Spatial UI" },
              ].map((stat, idx) => (
                <div
                  key={stat.label}
                  className={idx > 0 ? "border-l pl-3 sm:pl-4" : "pr-3"}
                  style={{ borderColor: "var(--color-border)" }}
                >
                  <p
                    className="font-mono text-[10px] tracking-[0.14em] uppercase"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    {stat.label}
                  </p>
                  <p
                    className="mt-0.5 text-xs font-bold sm:text-sm"
                    style={{ color: "var(--color-text-primary)" }}
                  >
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3.5">
              <a
                href="#work"
                data-cursor="EXPLORE"
                onMouseEnter={() => playTick(1080)}
                onClick={() => playTick(820)}
                className="group inline-flex min-h-[48px] items-center gap-2.5 rounded-full px-7 py-3 text-sm font-semibold shadow-md transition-transform duration-200 hover:-translate-y-0.5"
                style={{
                  backgroundColor: "var(--color-accent)",
                  color: "var(--color-on-accent)",
                }}
              >
                <span>View Projects</span>
                <ArrowDownRight
                  size={18}
                  aria-hidden="true"
                  className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                />
              </a>

              <a
                href="#contact"
                data-cursor="CONTACT"
                onMouseEnter={() => playTick(1020)}
                onClick={() => playTick(820)}
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full border px-6 py-3 text-sm font-semibold transition-transform duration-200 hover:-translate-y-0.5"
                style={{
                  backgroundColor: "transparent",
                  borderColor: "var(--color-border)",
                  color: "var(--color-text-primary)",
                }}
              >
                <Mail size={16} aria-hidden="true" />
                <span>Get in Touch</span>
              </a>

              {socialLinks.length > 0 && (
                <div className="flex items-center gap-2 pl-1">
                  {socialLinks.map(({ key, label, Icon, href }) => (
                    <a
                      key={key}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${label} profile`}
                      onMouseEnter={() => playTick(1160)}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border transition-transform duration-200 hover:-translate-y-0.5"
                      style={{
                        backgroundColor: "transparent",
                        borderColor: "var(--color-border)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      <Icon size={18} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Open Atmospheric Studio Horizon + Illuminated Character Desk + Swinging Phone */}
          <div className="relative lg:col-span-6">
            <div
              ref={stageTiltRef}
              onPointerMove={handleStagePointerMove}
              onPointerLeave={resetStageTilt}
              className="relative flex flex-col items-center justify-center py-4 transition-transform duration-200 ease-out will-change-transform"
            >
              {/* Atmospheric orbital blueprint arcs behind desk */}
              <svg
                viewBox="0 0 420 420"
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 opacity-40 sm:h-[420px] sm:w-[420px]"
              >
                <circle
                  cx="210"
                  cy="210"
                  r="190"
                  fill="none"
                  stroke="var(--color-border)"
                  strokeWidth="1"
                  strokeDasharray="4 8"
                />
                <circle
                  cx="210"
                  cy="210"
                  r="142"
                  fill="none"
                  stroke="var(--color-accent)"
                  strokeWidth="1"
                  strokeDasharray="10 6"
                  opacity="0.5"
                />
                <line x1="210" y1="0" x2="210" y2="36" stroke="var(--color-accent)" strokeWidth="1" />
                <line x1="210" y1="384" x2="210" y2="420" stroke="var(--color-accent)" strokeWidth="1" />
                <line x1="0" y1="210" x2="36" y2="210" stroke="var(--color-accent)" strokeWidth="1" />
                <line x1="384" y1="210" x2="420" y2="210" stroke="var(--color-accent)" strokeWidth="1" />
              </svg>

              {/* Floating translucent terminal coordinate ribbon */}
              <div
                aria-hidden="true"
                className="relative z-10 mb-2 inline-flex items-center gap-3 rounded-full border px-4 py-1.5 font-mono text-[11px] shadow-sm"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--color-main) 88%, transparent)",
                  borderColor: "var(--color-border)",
                  color: "var(--color-text-secondary)",
                }}
              >
                <Cpu size={13} style={{ color: "var(--color-accent)" }} />
                <span>ALT 000M // DESK.INIT(&quot;MERN+MCP&quot;)</span>
              </div>

              {/* Hero Character Seated + Hanging Phone Anchor */}
              <div data-cursor="DRAG" className="relative z-10 w-full">
                <HeroCharacterSlot className="max-w-[230px] sm:max-w-[320px] md:max-w-[400px]">
                  <div className="-translate-x-1/2 -translate-y-4">
                    <PhoneOnCable
                      profileName={name}
                      width={176}
                      height={180}
                      anchorX={88}
                      anchorY={16}
                      restLength={72}
                      heroDetachControlled
                    />
                  </div>
                </HeroCharacterSlot>
              </div>

              {/* Horizon ground hairline */}
              <div
                className="relative z-10 mt-1 flex w-full max-w-md items-center justify-between border-t pt-2.5 font-mono text-[11px]"
                style={{
                  borderColor: "var(--color-border)",
                  color: "var(--color-text-muted)",
                }}
              >
                <span>DRAG PHONE · SCROLL TO SKYDIVE</span>
                <span
                  className="font-bold"
                  style={{ color: "var(--color-accent)" }}
                >
                  ↓ DESCENT
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full-width pure-GPU kinetic marquee */}
      <div
        aria-hidden="true"
        className="marquee-host relative w-full overflow-hidden border-y py-3"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--color-secondary) 75%, transparent)",
          borderColor: "var(--color-border)",
        }}
      >
        <div className="marquee-track flex items-center gap-8">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map(
            (item, index) => (
              <span
                key={`${item}-${index}`}
                className="inline-flex shrink-0 items-center gap-8 font-mono text-xs font-semibold tracking-[0.2em] uppercase"
                style={{ color: "var(--color-text-secondary)" }}
              >
                <span>{item}</span>
                <span style={{ color: "var(--color-accent)" }}>✦</span>
              </span>
            )
          )}
        </div>
      </div>
    </div>
  );
}
