import { Briefcase, MapPin } from "lucide-react";
import { sortExperienceNewestFirst } from "./shared/experienceDates";
import { renderSafeLines } from "./shared/safeText";

/**
 * Generates a winding vertical SVG data path scaled dynamically to `stopCount`.
 */
function buildDataPathD(stopCount) {
  if (stopCount <= 1) {
    return "M 50 20 L 50 220";
  }
  const segmentHeight = 180;
  const commands = ["M 50 20"];
  for (let i = 0; i < stopCount - 1; i += 1) {
    const y1 = 20 + i * segmentHeight;
    const y2 = y1 + segmentHeight;
    const midY = (y1 + y2) / 2;
    const ctrlX = i % 2 === 0 ? 78 : 22;
    commands.push(`C ${ctrlX} ${midY}, ${ctrlX} ${midY}, 50 ${y2}`);
  }
  return commands.join(" ");
}

/**
 * Experience section (`#experience` database layer). Renders one stop per
 * enabled role dynamically along an SVG data path scrubbed by GSAP.
 */
export default function Experience({
  experience = [],
  headingId = "experience-heading",
}) {
  const stops = sortExperienceNewestFirst(experience);
  const viewBoxHeight = Math.max(240, stops.length * 180 + 40);
  const pathD = buildDataPathD(stops.length);

  return (
    <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mb-12">
        <p
          className="text-xs font-semibold uppercase tracking-widest"
          style={{ color: "var(--color-accent)" }}
        >
          Career Flight &amp; Data Path
        </p>
        <h2
          id={headingId}
          className="font-display mt-2 text-3xl sm:text-4xl"
          style={{ color: "var(--color-text-primary)" }}
        >
          Experience
        </h2>
      </div>

      {stops.length === 0 ? (
        <p
          className="rounded-2xl border p-6 text-sm"
          style={{
            backgroundColor: "var(--color-secondary)",
            borderColor: "var(--color-border)",
            color: "var(--color-text-secondary)",
          }}
        >
          Experience entries will appear here once enabled.
        </p>
      ) : (
        <div className="relative pl-10 sm:pl-14">
          {/* Dynamic SVG data path scrubbed by GSAP ScrollTrigger */}
          <svg
            aria-hidden="true"
            viewBox={`0 0 100 ${viewBoxHeight}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute top-0 left-0 h-full w-10 sm:w-14"
          >
            <path
              d={pathD}
              fill="none"
              stroke="var(--color-border)"
              strokeWidth="2"
              strokeDasharray="6 6"
            />
            <path
              data-experience-path="true"
              d={pathD}
              fill="none"
              stroke="var(--color-accent)"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>

          <ol className="space-y-8">
            {stops.map((exp, index) => {
              const techs = Array.isArray(exp.technologies)
                ? exp.technologies
                : String(exp.technologies || "")
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean);

              return (
                <li
                  key={exp.id || `${exp.company}-${exp.role}-${index}`}
                  data-experience-stop={index}
                  className="relative rounded-2xl border p-5 sm:p-6 shadow-sm"
                  style={{
                    backgroundColor: "var(--color-secondary)",
                    borderColor: "var(--color-border)",
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="absolute top-6 -left-[2.15rem] flex h-5 w-5 items-center justify-center rounded-full border-2 sm:-left-[2.9rem]"
                    style={{
                      backgroundColor: "var(--color-main)",
                      borderColor: "var(--color-accent)",
                    }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: "var(--color-accent)" }}
                    />
                  </span>

                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3
                        className="text-lg font-semibold"
                        style={{ color: "var(--color-text-primary)" }}
                      >
                        {exp.role}
                      </h3>
                      <p
                        className="mt-0.5 flex items-center gap-1.5 text-sm font-medium"
                        style={{ color: "var(--color-accent)" }}
                      >
                        <Briefcase size={15} aria-hidden="true" />
                        <span>{exp.company}</span>
                      </p>
                    </div>

                    <div className="text-left sm:text-right">
                      {exp.period && (
                        <span
                          className="inline-block rounded-full border px-3 py-1 text-xs font-medium"
                          style={{
                            backgroundColor: "var(--color-main)",
                            borderColor: "var(--color-border)",
                            color: "var(--color-text-secondary)",
                          }}
                        >
                          {exp.period}
                        </span>
                      )}
                      {exp.location && (
                        <p
                          className="mt-1 flex items-center gap-1 text-xs sm:justify-end"
                          style={{ color: "var(--color-text-muted)" }}
                        >
                          <MapPin size={12} aria-hidden="true" />
                          <span>{exp.location}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {exp.description && (
                    <div
                      className="mt-4 space-y-2 text-sm leading-relaxed"
                      style={{ color: "var(--color-text-secondary)" }}
                    >
                      {renderSafeLines(exp.description)}
                    </div>
                  )}

                  {techs.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {techs.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-lg border px-2.5 py-1 text-xs font-medium"
                          style={{
                            backgroundColor: "var(--color-main)",
                            borderColor: "var(--color-border)",
                            color: "var(--color-text-secondary)",
                          }}
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
