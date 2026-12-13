import { Calendar, GraduationCap, MapPin } from "lucide-react";
import { optimizeImage } from "./shared/optimizeImage";
import { renderSafeLines } from "./shared/safeText";
import { playTick } from "@/interactions/soundEngine";

export default function Education({
  education = [],
  settings = {},
  data,
  headingId = "education-heading",
}) {
  const resolvedSettings =
    settings && Object.keys(settings).length > 0 ? settings : data?.settings || {};
  if (resolvedSettings?.showEducation !== true) {
    return null;
  }

  const rawList =
    Array.isArray(education) && education.length > 0
      ? education
      : Array.isArray(data?.education)
        ? data.education
        : [];
  const enabledItems = rawList.filter((item) => item && item.enabled !== false);
  if (enabledItems.length === 0) return null;

  return (
    <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <div
        aria-hidden="true"
        data-parallax-depth="0.4"
        className="pointer-events-none select-none absolute -top-2 right-4 sm:right-10 font-display text-[5rem] sm:text-[9rem] leading-none opacity-[0.06]"
        style={{ color: "var(--color-text-primary)" }}
      >
        05
      </div>

      <div
        aria-hidden="true"
        data-landing-ledge="education"
        className="section-ledge-line mb-10 h-[2px] w-full rounded-full"
      />

      <div data-stagger-group="education" className="space-y-8">
        <div data-stagger-item className="max-w-2xl space-y-2">
          <span
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]"
            style={{
              backgroundColor: "var(--color-secondary)",
              borderColor: "var(--color-border)",
              color: "var(--color-accent)",
            }}
          >
            <GraduationCap size={13} aria-hidden="true" />
            Foundations · Stratum 05
          </span>
          <h2
            id={headingId}
            className="font-display text-3xl sm:text-5xl tracking-tight"
            style={{ color: "var(--color-text-primary)" }}
          >
            Education
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {enabledItems.map((item, idx) => {
            const logoUrl = optimizeImage(item.logo, {
              width: 120,
              height: 120,
              crop: "fit",
            });

            return (
              <article
                key={item.id || `${item.institution}-${idx}`}
                data-stagger-item
                onMouseEnter={() => playTick(1020 + idx * 40)}
                className="bento-glow flex flex-col gap-4 rounded-3xl border p-6 transition-transform hover:-translate-y-1"
                style={{
                  backgroundColor: "var(--color-secondary)",
                  borderColor: "var(--color-border)",
                }}
              >
                <div className="flex items-start gap-4">
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border p-1.5"
                    style={{
                      backgroundColor: "var(--color-main)",
                      borderColor: "var(--color-border)",
                    }}
                  >
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt={`${item.institution} logo`}
                        width={56}
                        height={56}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <GraduationCap
                        size={26}
                        style={{ color: "var(--color-accent)" }}
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <h3
                      className="font-display text-xl leading-snug"
                      style={{ color: "var(--color-text-primary)" }}
                    >
                      {item.degree}
                    </h3>
                    <p
                      className="text-sm font-semibold"
                      style={{ color: "var(--color-text-secondary)" }}
                    >
                      {item.institution}
                    </p>
                  </div>
                </div>

                <div
                  className="flex flex-wrap items-center gap-3 text-xs font-mono"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  {item.period && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar size={13} aria-hidden="true" />
                      {item.period}
                    </span>
                  )}
                  {item.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={13} aria-hidden="true" />
                      {item.location}
                    </span>
                  )}
                  {item.grade && (
                    <span
                      className="rounded-full px-2.5 py-0.5 font-semibold"
                      style={{
                        backgroundColor: "color-mix(in srgb, var(--color-accent) 18%, transparent)",
                        color: "var(--color-accent)",
                      }}
                    >
                      {item.grade}
                    </span>
                  )}
                </div>

                {item.description && (
                  <div
                    className="text-sm leading-relaxed"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    {renderSafeLines(item.description)}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
