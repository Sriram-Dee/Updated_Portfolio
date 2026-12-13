import { useState } from "react";
import { Award, GraduationCap, MapPin } from "lucide-react";
import { buildCloudinarySrcSet, optimizeImage } from "./shared/optimizeImage";
import { renderSafeLines } from "./shared/safeText";

function InstitutionLogo({ logo, institution }) {
  const [hasError, setHasError] = useState(false);
  const logoSrc = optimizeImage(logo, { width: 128, height: 128 });
  const srcSet = buildCloudinarySrcSet(logo, [64, 128, 256]);
  const label = institution ? `${institution} logo` : "Institution logo";

  return (
    <div
      className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border"
      style={{
        backgroundColor: "var(--color-surface-elevated)",
        borderColor: "var(--color-border)",
        color: "var(--color-accent)",
      }}
    >
      {logoSrc && !hasError ? (
        <img
          src={logoSrc}
          srcSet={srcSet || undefined}
          sizes="64px"
          width={64}
          height={64}
          loading="lazy"
          decoding="async"
          alt={label}
          onError={() => setHasError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <GraduationCap size={28} aria-hidden="true" />
      )}
    </div>
  );
}

/**
 * Education section (`#education`) gated by `settings.showEducation === true`.
 * Wrapped in a `<section>` landmark by `PortfolioShell`, so renders an inner container
 * with `id={headingId}` on its `<h2>`.
 */
export default function Education({
  education,
  settings,
  data,
  headingId = "education-heading",
}) {
  const resolvedSettings = settings ?? data?.settings;
  if (resolvedSettings?.showEducation !== true) {
    return null;
  }

  const rawEntries = Array.isArray(education)
    ? education
    : Array.isArray(data?.education)
      ? data.education
      : [];

  const entries = rawEntries.filter(
    (entry) => entry && typeof entry === "object" && entry.enabled !== false
  );

  return (
    <div className="container py-20 md:py-28 lg:pr-44 xl:pr-52">
      <div
        className="mb-12 border-b pb-8"
        style={{ borderColor: "var(--color-border)" }}
      >
        <p className="editorial-index mb-3">05 / Cloud &amp; Deployment · Foundation</p>
        <h2
          id={headingId}
          className="editorial-h2"
          style={{ color: "var(--color-text-primary)" }}
        >
          Education
        </h2>
      </div>

      {entries.length === 0 ? (
        <p className="text-body mt-8">No education entries available.</p>
      ) : (
        <div
          className="divide-y border-t border-b"
          style={{ borderColor: "var(--color-border)" }}
        >
          {entries.map((edu, idx) => (
            <article
              key={edu.id || `${edu.institution || "edu"}-${idx}`}
              className="bento-glow flex flex-col gap-5 py-7 sm:flex-row sm:items-start sm:py-8"
              style={{ borderColor: "var(--color-border)" }}
            >
              <InstitutionLogo logo={edu.logo} institution={edu.institution} />

              <div className="min-w-0 flex-1">
                <h3
                  className="text-h3 break-words"
                  style={{ color: "var(--color-text-primary)" }}
                >
                  {edu.degree}
                </h3>

                {edu.institution && (
                  <p
                    className="mt-1 text-base font-medium break-words"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    {edu.institution}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  {edu.period && (
                    <span
                      className="inline-flex items-center rounded-full border px-3 py-1 font-semibold"
                      style={{
                        backgroundColor: "var(--color-surface-elevated)",
                        borderColor: "var(--color-border)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      {edu.period}
                    </span>
                  )}

                  {edu.location && (
                    <span
                      className="inline-flex items-center gap-1"
                      style={{ color: "var(--color-text-muted)" }}
                    >
                      <MapPin size={14} aria-hidden="true" />
                      <span>{edu.location}</span>
                    </span>
                  )}

                  {edu.grade && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full border px-3 py-1 font-medium"
                      style={{
                        borderColor: "var(--color-accent)",
                        color: "var(--color-accent)",
                      }}
                    >
                      <Award size={13} aria-hidden="true" />
                      <span>{edu.grade}</span>
                    </span>
                  )}
                </div>

                {edu.description &&
                  renderSafeLines(edu.description, {
                    className: "mt-4 text-sm text-[var(--color-text-secondary)]",
                  })}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
