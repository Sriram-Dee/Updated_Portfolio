import { Briefcase, Compass, Globe2, Layers } from "lucide-react";
import { computeYearsOfExperience } from "./shared/experienceDates";
import { renderSafeLines } from "./shared/safeText";
import { playTick } from "@/interactions/soundEngine";

export default function About({
  data,
  about = {},
  profile = {},
  experience = [],
  projects = [],
  headingId = "about-heading",
}) {
  const resolvedAbout = about && Object.keys(about).length > 0 ? about : data?.about || {};
  const resolvedProfile = profile && Object.keys(profile).length > 0 ? profile : data?.profile || {};
  const resolvedExp =
    Array.isArray(experience) && experience.length > 0
      ? experience
      : data?.experience || [];
  const resolvedProjects =
    Array.isArray(projects) && projects.length > 0
      ? projects
      : data?.projects || [];

  const summaryText =
    (typeof resolvedAbout?.summary === "string" && resolvedAbout.summary.trim()) ||
    (typeof resolvedProfile?.summary === "string" && resolvedProfile.summary.trim()) ||
    "Full-stack MERN developer and AI engineer building scalable web platforms and developer tools.";

  const languages = Array.isArray(resolvedAbout?.languages)
    ? resolvedAbout.languages.filter((item) => typeof item === "string" && item.trim())
    : [];

  const professionalSkills = Array.isArray(resolvedAbout?.professional_skills)
    ? resolvedAbout.professional_skills.filter(
        (item) => typeof item === "string" && item.trim()
      )
    : [];

  const experienceLabel = computeYearsOfExperience(resolvedExp);
  const experienceCompact = experienceLabel
    ? String(experienceLabel).replace(/\s*years/i, "").trim()
    : null;
  const shippedCount = Array.isArray(resolvedProjects)
    ? resolvedProjects.filter((p) => p?.enabled !== false).length
    : 0;

  return (
    <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      {/* Parallax Editorial Watermark */}
      <div
        aria-hidden="true"
        data-parallax-depth="0.45"
        className="pointer-events-none select-none absolute -top-2 right-4 sm:right-10 font-display text-[5rem] sm:text-[9rem] leading-none opacity-[0.06]"
        style={{ color: "var(--color-text-primary)" }}
      >
        01
      </div>

      {/* Landing Ledge Indicator where character touches down */}
      <div
        aria-hidden="true"
        data-landing-ledge="about"
        className="section-ledge-line mb-10 h-[2px] w-full rounded-full"
      />

      <div data-stagger-group="about" className="space-y-8">
        <div data-stagger-item className="max-w-3xl space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]"
              style={{
                backgroundColor: "var(--color-secondary)",
                borderColor: "var(--color-border)",
                color: "var(--color-accent)",
              }}
            >
              <Compass size={13} aria-hidden="true" />
              About · Stratum 01
            </span>

            {experienceLabel !== null && (
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold shadow-sm"
                style={{
                  backgroundColor: "var(--color-accent)",
                  color: "var(--color-on-accent)",
                }}
              >
                <Briefcase size={13} aria-hidden="true" />
                {experienceLabel} shipping software
              </span>
            )}
          </div>

          <h2
            id={headingId}
            className="font-display text-3xl sm:text-5xl tracking-tight"
            style={{ color: "var(--color-text-primary)" }}
          >
            Engineering from pixel to production.
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
          {/* Primary Narrative Bento */}
          <article
            data-stagger-item
            className="bento-glow lg:col-span-7 rounded-3xl border p-6 sm:p-8 shadow-sm transition-transform hover:-translate-y-1"
            style={{
              backgroundColor: "var(--color-secondary)",
              borderColor: "var(--color-border)",
            }}
          >
            <div className="mb-4 flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em]" style={{ color: "var(--color-accent)" }}>
              <span>01 / PROFILE BRIEF</span>
            </div>
            <div
              className="text-base sm:text-lg leading-relaxed"
              style={{ color: "var(--color-text-primary)" }}
            >
              {renderSafeLines(summaryText)}
            </div>
          </article>

          {/* Metrics & Languages / Competencies Staggered Stack */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Compact KPI Strip */}
            <div data-stagger-item className="grid grid-cols-2 gap-4">
              {experienceCompact !== null ? (
                <div
                  className="rounded-2xl border p-4 sm:p-5"
                  style={{
                    backgroundColor: "var(--color-surface-elevated)",
                    borderColor: "var(--color-border)",
                  }}
                >
                  <p
                    className="font-display text-2xl sm:text-3xl"
                    style={{ color: "var(--color-accent)" }}
                  >
                    {experienceCompact}
                  </p>
                  <p
                    className="mt-1 text-xs font-medium uppercase tracking-wider"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Years Exp
                  </p>
                </div>
              ) : (
                <div
                  className="rounded-2xl border p-4 sm:p-5"
                  style={{
                    backgroundColor: "var(--color-surface-elevated)",
                    borderColor: "var(--color-border)",
                  }}
                >
                  <p
                    className="font-display text-xl sm:text-2xl"
                    style={{ color: "var(--color-accent)" }}
                  >
                    MERN + AI
                  </p>
                  <p
                    className="mt-1 text-xs font-medium uppercase tracking-wider"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Core Focus
                  </p>
                </div>
              )}
              <div
                className="rounded-2xl border p-4 sm:p-5"
                style={{
                  backgroundColor: "var(--color-surface-elevated)",
                  borderColor: "var(--color-border)",
                }}
              >
                <p
                  className="font-display text-2xl sm:text-3xl"
                  style={{ color: "var(--color-accent-secondary, var(--color-accent))" }}
                >
                  {shippedCount || 6}+
                </p>
                <p
                  className="mt-1 text-xs font-medium uppercase tracking-wider"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  Live Builds
                </p>
              </div>
            </div>

            {languages.length > 0 && (
              <article
                data-stagger-item
                className="rounded-2xl border p-5"
                style={{
                  backgroundColor: "var(--color-secondary)",
                  borderColor: "var(--color-border)",
                }}
              >
                <div className="mb-3 flex items-center gap-2">
                  <Globe2 size={17} style={{ color: "var(--color-accent)" }} aria-hidden="true" />
                  <h3
                    className="font-display text-sm uppercase tracking-wider"
                    style={{ color: "var(--color-text-primary)" }}
                  >
                    Languages
                  </h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {languages.map((lang) => (
                    <span
                      key={lang}
                      onMouseEnter={() => playTick(1160)}
                      className="rounded-full border px-3.5 py-1.5 text-sm font-medium transition-transform hover:-translate-y-0.5"
                      style={{
                        backgroundColor: "var(--color-main)",
                        borderColor: "var(--color-border)",
                        color: "var(--color-text-secondary)",
                      }}
                    >
                      {lang}
                    </span>
                  ))}
                </div>
              </article>
            )}

            {professionalSkills.length > 0 && (
              <article
                data-stagger-item
                className="rounded-2xl border p-5"
                style={{
                  backgroundColor: "var(--color-secondary)",
                  borderColor: "var(--color-border)",
                }}
              >
                <div className="mb-3 flex items-center gap-2">
                  <Layers size={17} style={{ color: "var(--color-accent)" }} aria-hidden="true" />
                  <h3
                    className="font-display text-sm uppercase tracking-wider"
                    style={{ color: "var(--color-text-primary)" }}
                  >
                    Core Strengths
                  </h3>
                </div>
                <ul className="flex flex-wrap gap-2">
                  {professionalSkills.map((skill) => (
                    <li
                      key={skill}
                      onMouseEnter={() => playTick(1080)}
                      className="rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors"
                      style={{
                        backgroundColor: "var(--color-surface-elevated)",
                        borderColor: "var(--color-border)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      {skill}
                    </li>
                  ))}
                </ul>
              </article>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
