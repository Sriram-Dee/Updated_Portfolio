import { ArrowDownRight, Github, Linkedin, Mail, Twitter } from "lucide-react";
import { HeroCharacterSlot } from "@/descent/HeroCharacterSlot";
import { PhoneOnCable } from "@/interactions/PhoneOnCable";
import { buildCloudinarySrcSet, optimizeImage } from "./shared/optimizeImage";
import { sanitizeExternalUrl } from "./shared/urlUtils";
import { getInitials } from "@/utils/helpers";

const DEFAULT_TAGLINE = "I build MERN apps and AI-assisted tools.";

const SOCIAL_ITEMS = [
  { key: "github", label: "GitHub", Icon: Github },
  { key: "linkedin", label: "LinkedIn", Icon: Linkedin },
  { key: "twitter", label: "Twitter", Icon: Twitter },
];

/**
 * Hero section (`#hero` browser layer). Renders owner identity, tagline,
 * optimized avatar, primary links, and the seated character + phone anchor.
 */
export default function Hero({ profile = {}, headingId = "hero-heading" }) {
  const name = profile?.name || "Sriram R";
  const title = profile?.title || "Full Stack Developer";
  const tagline = profile?.tagline?.trim() || DEFAULT_TAGLINE;
  const optimizedAvatar = optimizeImage(profile?.avatar, { width: 384 });
  const avatarSrcSet = buildCloudinarySrcSet(profile?.avatar, [192, 384]);

  const socialLinks = SOCIAL_ITEMS.map(({ key, label, Icon }) => ({
    key,
    label,
    Icon,
    href: sanitizeExternalUrl(profile?.[key]),
  })).filter((item) => Boolean(item.href));

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-5rem)] max-w-6xl flex-col justify-center px-4 pt-24 pb-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="flex items-center gap-4">
            {optimizedAvatar ? (
              <img
                src={optimizedAvatar}
                srcSet={avatarSrcSet || undefined}
                sizes="(max-width: 768px) 80px, 96px"
                width={96}
                height={96}
                loading="eager"
                decoding="async"
                alt={`${name} portrait`}
                className="h-20 w-20 rounded-2xl border-2 object-cover shadow-md sm:h-24 sm:w-24"
                style={{ borderColor: "var(--color-accent)" }}
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-20 w-20 items-center justify-center rounded-2xl border-2 text-xl font-bold sm:h-24 sm:w-24"
                style={{
                  backgroundColor: "var(--color-secondary)",
                  borderColor: "var(--color-accent)",
                  color: "var(--color-accent)",
                }}
              >
                {getInitials(name)}
              </div>
            )}

            <div>
              <p
                className="text-sm font-semibold uppercase tracking-wider"
                style={{ color: "var(--color-accent)" }}
              >
                {title}
              </p>
              {profile?.location && (
                <p
                  className="mt-0.5 text-xs"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  {profile.location}
                </p>
              )}
            </div>
          </div>

          <h1
            id={headingId}
            className="font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl md:text-6xl"
            style={{ color: "var(--color-text-primary)" }}
          >
            {name}
          </h1>

          <p
            className="max-w-2xl text-lg font-medium leading-relaxed sm:text-xl"
            style={{ color: "var(--color-text-secondary)" }}
          >
            {tagline}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#work"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition hover:opacity-90"
              style={{
                backgroundColor: "var(--color-accent)",
                color: "var(--color-on-accent)",
              }}
            >
              <span>View Projects</span>
              <ArrowDownRight size={17} aria-hidden="true" />
            </a>

            <a
              href="#contact"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold transition hover:opacity-90"
              style={{
                backgroundColor: "var(--color-secondary)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            >
              <Mail size={16} aria-hidden="true" />
              <span>Get in Touch</span>
            </a>
          </div>

          {socialLinks.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              {socialLinks.map(({ key, label, Icon, href }) => (
                <a
                  key={key}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${label} profile`}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-3 transition hover:opacity-85"
                  style={{
                    backgroundColor: "var(--color-secondary)",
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

        <div className="relative flex justify-center lg:col-span-5">
          <HeroCharacterSlot className="max-w-[240px] sm:max-w-[280px] md:max-w-[340px]">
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
      </div>
    </div>
  );
}
