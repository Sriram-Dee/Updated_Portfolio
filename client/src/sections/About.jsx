import { Briefcase, Languages, Sparkles } from "lucide-react";
import { computeYearsOfExperience } from "./shared/experienceDates";
import { renderSafeLines } from "./shared/safeText";

function normalizeStringList(items) {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

/**
 * About section (`#about`) rendered inside PortfolioShell's `<section id="about">`.
 * Displays narrative summary, spoken languages, professional skills, and a dynamic
 * experience badge derived from the earliest enabled experience start date.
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
    <div className="container py-16 md:py-24">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p
            className="mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--color-accent) 10%, var(--color-surface))",
              borderColor:
                "color-mix(in srgb, var(--color-accent) 30%, var(--color-border))",
              color: "var(--color-text-secondary)",
            }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: "var(--color-accent)" }}
              aria-hidden="true"
            />
            Frontend Layer
          </p>
          <h2 id={headingId} className="text-h2 text-primary">
            About Me
          </h2>
        </div>

        {yearsBadge && (
          <div
            data-testid="experience-badge"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border px-4 py-2 text-sm font-semibold shadow-sm"
            style={{
              backgroundColor: "var(--color-surface)",
              borderColor:
                "color-mix(in srgb, var(--color-accent) 45%, var(--color-border))",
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
        <div
          className="rounded-2xl border p-6 text-body"
          style={{
            backgroundColor: "var(--color-surface)",
            borderColor: "var(--color-border)",
          }}
        >
          Profile details will appear here once configured.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {summaryText && (
            <div
              className="rounded-2xl border p-6 md:p-8 lg:col-span-7"
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: "var(--color-border)",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <h3 className="text-h3 mb-4 text-primary">Background</h3>
              <div className="text-body">
                {renderSafeLines(summaryText, { className: "text-body" })}
              </div>
            </div>
          )}

          {(languages.length > 0 || professionalSkills.length > 0) && (
            <div
              className={`flex flex-col gap-6 ${
                summaryText ? "lg:col-span-5" : "lg:col-span-12"
              }`}
            >
              {languages.length > 0 && (
                <div
                  className="rounded-2xl border p-6"
                  style={{
                    backgroundColor: "var(--color-surface)",
                    borderColor: "var(--color-border)",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <div className="mb-4 flex items-center gap-2.5">
                    <Languages
                      className="h-5 w-5 shrink-0"
                      style={{ color: "var(--color-accent)" }}
                      aria-hidden="true"
                    />
                    <h3 className="text-h3 text-primary">Languages</h3>
                  </div>
                  <ul className="flex flex-wrap gap-2.5" aria-label="Spoken languages">
                    {languages.map((lang) => (
                      <li
                        key={lang}
                        className="inline-flex items-center rounded-xl border px-3.5 py-1.5 text-sm font-medium"
                        style={{
                          backgroundColor: "var(--color-surface-elevated)",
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
                  className="rounded-2xl border p-6"
                  style={{
                    backgroundColor: "var(--color-surface)",
                    borderColor: "var(--color-border)",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <div className="mb-4 flex items-center gap-2.5">
                    <Sparkles
                      className="h-5 w-5 shrink-0"
                      style={{ color: "var(--color-accent-secondary)" }}
                      aria-hidden="true"
                    />
                    <h3 className="text-h3 text-primary">Core Strengths</h3>
                  </div>
                  <ul className="space-y-2.5" aria-label="Professional skills">
                    {professionalSkills.map((skill) => (
                      <li
                        key={skill}
                        className="flex items-start gap-2.5 text-sm md:text-base"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: "var(--color-accent)" }}
                        />
                        <span>{skill}</span>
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
