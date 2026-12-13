import { Briefcase, Cpu, Layers, Languages, ShieldCheck, Sparkles } from "lucide-react";
import { computeYearsOfExperience } from "./shared/experienceDates";
import { renderSafeLines } from "./shared/safeText";
import { playTick } from "@/interactions/soundEngine";

const ENGINEERING_PILLARS = [
  { label: "MERN Architecture", detail: "End-to-end APIs & state", Icon: Layers },
  { label: "AI & MCP Systems", detail: "Agent workflows & tooling", Icon: Cpu },
  { label: "Security & QA", detail: "RBAC, CSP, E2E + Axe", Icon: ShieldCheck },
];

function normalizeStringList(items) {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

/**
 * About section (`#about` frontend layer). Editorial unboxed architectural layout
 * leaving clean right-corridor breathing room for the descending character.
 */
export default function About({
  data,
  profile,
  about,
  experience,
  headingId = "about-heading",
}) {
  const resolvedProfile = profile ?? data?.profile;
  const resolvedAbout = about ?? data?.about;
  const resolvedExperience = data?.experience ?? experience;

  const summaryText =
    (typeof resolvedAbout?.summary === "string" &&
      resolvedAbout.summary.trim()) ||
    (typeof resolvedProfile?.summary === "string" &&
      resolvedProfile.summary.trim()) ||
    "";

  const languages = normalizeStringList(
    resolvedAbout?.languages ?? data?.languages
  );
  const professionalSkills = normalizeStringList(
    resolvedAbout?.professional_skills ?? data?.professional_skills
  );

  const yearsBadge = computeYearsOfExperience(resolvedExperience);
  const hasAnyContent =
    Boolean(summaryText) ||
    Boolean(yearsBadge) ||
    languages.length > 0 ||
    professionalSkills.length > 0;

  return (
    <div className="container py-20 md:py-28 lg:pr-44 xl:pr-52">
      <div
        className="mb-12 flex flex-wrap items-end justify-between gap-6 border-b pb-8"
        style={{ borderColor: "var(--color-border)" }}
      >
        <div>
          <p className="editorial-index mb-3">01 / Frontend Layer · Narrative</p>
          <h2 id={headingId} className="editorial-h2 text-primary">
            About Me
          </h2>
        </div>

        {yearsBadge && (
          <div
            data-testid="experience-badge"
            className="inline-flex min-h-[44px] items-center gap-3 border-b-2 pb-1 text-sm font-semibold"
            style={{
              borderColor: "var(--color-accent)",
              color: "var(--color-text-primary)",
            }}
          >
            <Briefcase
              className="h-4 w-4 shrink-0"
              style={{ color: "var(--color-accent)" }}
              aria-hidden="true"
            />
            <span>{yearsBadge} experience</span>
          </div>
        )}
      </div>

      {!hasAnyContent ? (
        <p className="text-body border-l-2 pl-5" style={{ borderColor: "var(--color-border)" }}>
          Profile details will appear here once configured.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Open Manifesto Narrative Column */}
          <div className="space-y-8 lg:col-span-7">
            {summaryText && (
              <div
                className="border-l-2 pl-6 sm:pl-8"
                style={{ borderColor: "var(--color-accent)" }}
              >
                <div className="mb-4 flex items-baseline justify-between gap-4">
                  <h3 className="text-h3 text-primary">Background</h3>
                  {yearsBadge && (
                    <span
                      className="font-display text-4xl tabular-nums sm:text-5xl"
                      style={{ color: "var(--color-accent)" }}
                      aria-hidden="true"
                    >
                      {yearsBadge.replace(/\s*years?/i, "")}
                    </span>
                  )}
                </div>
                <div
                  className="max-w-[62ch] space-y-4 text-base leading-relaxed sm:text-lg"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  {renderSafeLines(summaryText, {
                    className: "text-base sm:text-lg leading-relaxed",
                  })}
                </div>
              </div>
            )}

            <div
              className="grid grid-cols-1 divide-y border-y sm:grid-cols-3 sm:divide-x sm:divide-y-0"
              style={{ borderColor: "var(--color-border)" }}
            >
              {ENGINEERING_PILLARS.map(({ label, detail, Icon }, idx) => (
                <div
                  key={label}
                  onMouseEnter={() => playTick(1020 + idx * 60)}
                  className="py-4 sm:px-4 first:sm:pl-0 last:sm:pr-0"
                  style={{ borderColor: "var(--color-border)" }}
                >
                  <Icon
                    className="mb-2 h-4 w-4"
                    style={{ color: "var(--color-accent)" }}
                    aria-hidden="true"
                  />
                  <p
                    className="text-xs font-bold tracking-wide uppercase"
                    style={{ color: "var(--color-text-primary)" }}
                  >
                    {label}
                  </p>
                  <p
                    className="mt-1 text-xs"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    {detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Open Architectural Spec Ledger */}
          {(languages.length > 0 || professionalSkills.length > 0) && (
            <div
              className={`flex flex-col gap-8 ${
                summaryText ? "lg:col-span-5" : "lg:col-span-12"
              }`}
            >
              {languages.length > 0 && (
                <div
                  className="border-t pt-5"
                  style={{ borderColor: "var(--color-border)" }}
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Languages
                        className="h-4 w-4 shrink-0"
                        style={{ color: "var(--color-accent)" }}
                        aria-hidden="true"
                      />
                      <h3 className="text-h3 text-primary">Languages</h3>
                    </div>
                    <span className="editorial-index">
                      {String(languages.length).padStart(2, "0")}
                    </span>
                  </div>
                  <ul
                    className="flex flex-wrap gap-2"
                    aria-label="Spoken languages"
                  >
                    {languages.map((lang) => (
                      <li
                        key={lang}
                        onMouseEnter={() => playTick(1100)}
                        className="inline-flex items-center rounded-full border px-3.5 py-1 text-sm font-medium transition-colors"
                        style={{
                          borderColor: "var(--color-border)",
                          color: "var(--color-text-primary)",
                        }}
                      >
                        {lang}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {professionalSkills.length > 0 && (
                <div
                  className="border-t pt-5"
                  style={{ borderColor: "var(--color-border)" }}
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Sparkles
                        className="h-4 w-4 shrink-0"
                        style={{ color: "var(--color-accent)" }}
                        aria-hidden="true"
                      />
                      <h3 className="text-h3 text-primary">Core Strengths</h3>
                    </div>
                    <span className="editorial-index">
                      {String(professionalSkills.length).padStart(2, "0")}
                    </span>
                  </div>
                  <ul
                    className="flex flex-wrap gap-2"
                    aria-label="Professional skills"
                  >
                    {professionalSkills.map((skill) => (
                      <li
                        key={skill}
                        onMouseEnter={() => playTick(1040)}
                        className="inline-flex items-center rounded-full border px-3.5 py-1 text-sm font-medium transition-colors"
                        style={{
                          borderColor: "var(--color-border)",
                          color: "var(--color-text-secondary)",
                        }}
                      >
                        {skill}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
