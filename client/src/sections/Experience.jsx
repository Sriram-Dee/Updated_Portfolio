import { Building2, Calendar, Database, MapPin } from "lucide-react";
import { sortExperienceNewestFirst } from "./shared/experienceDates";
import { renderSafeLines } from "./shared/safeText";
import { playTick } from "@/interactions/soundEngine";

export default function Experience({
  experience = [],
  data,
  headingId = "experience-heading",
}) {
  const source =
    Array.isArray(experience) && experience.length > 0
      ? experience
      : Array.isArray(data?.experience)
        ? data.experience
        : [];
  const stops = sortExperienceNewestFirst(source);

  if (stops.length === 0) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="space-y-4">
          <h2
            id={headingId}
            className="font-display text-3xl sm:text-5xl tracking-tight"
            style={{ color: "var(--color-text-primary)" }}
          >
            Experience
          </h2>
          <p
            className="rounded-2xl border p-6 text-sm"
            style={{
              backgroundColor: "var(--color-secondary)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-secondary)",
            }}
          >
            Experience entries will appear here once added.
          </p>
        </div>
      </div>
    );
  }

  const stopGap = 160;
  const viewHeight = Math.max(320, stops.length * stopGap + 80);
  const pathPoints = stops.map((_, idx) => {
    const x = idx % 2 === 0 ? 120 : 280;
    const y = 50 + idx * stopGap;
    return { x, y };
  });

  const dSegments = pathPoints.map((pt, i) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = pathPoints[i - 1];
    const midY = (prev.y + pt.y) / 2;
    return `C ${prev.x} ${midY}, ${pt.x} ${midY}, ${pt.x} ${pt.y}`;
  });
  const pathD = dSegments.join(" ");

  return (
    <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      {/* Parallax Index Watermark */}
      <div
        aria-hidden="true"
        data-parallax-depth="0.4"
        className="pointer-events-none select-none absolute -top-2 right-4 sm:right-10 font-display text-[5rem] sm:text-[9rem] leading-none opacity-[0.06]"
        style={{ color: "var(--color-text-primary)" }}
      >
        04
      </div>

      <div
        aria-hidden="true"
        data-landing-ledge="experience"
        className="section-ledge-line mb-10 h-[2px] w-full rounded-full"
      />

      <div data-stagger-group="experience" className="space-y-10">
        <div data-stagger-item className="max-w-2xl space-y-2">
          <span
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]"
            style={{
              backgroundColor: "var(--color-secondary)",
              borderColor: "var(--color-border)",
              color: "var(--color-accent)",
            }}
          >
            <Database size={13} aria-hidden="true" />
            Experience · Stratum 04
          </span>
          <h2
            id={headingId}
            className="font-display text-3xl sm:text-5xl tracking-tight"
            style={{ color: "var(--color-text-primary)" }}
          >
            Experience
          </h2>
          <p className="text-sm sm:text-base" style={{ color: "var(--color-text-secondary)" }}>
            Career trajectory &amp; milestones
          </p>
        </div>

        <div className="relative">
          {/* Scrubbed SVG timeline flight/data path for desktop viewports */}
          <svg
            aria-hidden="true"
            viewBox={`0 0 400 ${viewHeight}`}
            preserveAspectRatio="none"
            className="pointer-events-none hidden md:block absolute left-1/2 top-0 h-full w-64 -translate-x-1/2 opacity-60"
            fill="none"
          >
            <path
              d={pathD}
              stroke="var(--color-border)"
              strokeWidth="2"
              strokeDasharray="6 6"
            />
            <path
              data-experience-path="true"
              d={pathD}
              stroke="var(--color-accent)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {pathPoints.map((pt, idx) => (
              <circle
                key={`node-${idx}`}
                cx={pt.x}
                cy={pt.y}
                r="6"
                fill="var(--color-main)"
                stroke="var(--color-accent)"
                strokeWidth="3"
              />
            ))}
          </svg>

          <ol className="relative z-10 space-y-6 sm:space-y-8">
            {stops.map((entry, idx) => {
              const techs = Array.isArray(entry.technologies)
                ? entry.technologies.filter(Boolean)
                : [];
              const alignRight = idx % 2 === 1;

              return (
                <li
                  key={entry.id || `${entry.company}-${idx}`}
                  data-experience-stop={String(idx)}
                  data-stagger-item
                  onMouseEnter={() => playTick(960 + idx * 45)}
                  className={`transition-all duration-300 md:w-[46%] ${
                    alignRight ? "md:ml-auto" : "md:mr-auto"
                  }`}
                >
                  <article
                    className="bento-glow rounded-3xl border p-5 sm:p-6 shadow-sm transition-transform hover:-translate-y-1"
                    style={{
                      backgroundColor: "var(--color-secondary)",
                      borderColor: "var(--color-border)",
                    }}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span
                          className="font-mono text-[11px] uppercase tracking-[0.18em]"
                          style={{ color: "var(--color-accent)" }}
                        >
                          Stop 0{idx + 1}
                        </span>
                        <h3
                          className="mt-1 font-display text-xl"
                          style={{ color: "var(--color-text-primary)" }}
                        >
                          {entry.role}
                        </h3>
                      </div>
                      {entry.period && (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-medium"
                          style={{
                            backgroundColor: "var(--color-main)",
                            borderColor: "var(--color-border)",
                            color: "var(--color-accent)",
                          }}
                        >
                          <Calendar size={12} aria-hidden="true" />
                          {entry.period}
                        </span>
                      )}
                    </div>

                    <div
                      className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium"
                      style={{ color: "var(--color-text-secondary)" }}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 size={15} aria-hidden="true" />
                        {entry.company}
                      </span>
                      {entry.location && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin size={15} aria-hidden="true" />
                          {entry.location}
                        </span>
                      )}
                    </div>

                    {entry.description && (
                      <div
                        className="mt-4 text-sm leading-relaxed"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        {renderSafeLines(entry.description)}
                      </div>
                    )}

                    {techs.length > 0 && (
                      <ul className="mt-4 flex flex-wrap gap-1.5">
                        {techs.map((tech) => (
                          <li key={tech}>
                            <span
                              className="inline-block rounded-lg border px-2.5 py-1 font-mono text-[11px]"
                              style={{
                                backgroundColor: "var(--color-main)",
                                borderColor: "var(--color-border)",
                                color: "var(--color-text-secondary)",
                              }}
                            >
                              {tech}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}
