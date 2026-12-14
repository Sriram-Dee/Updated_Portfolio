import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowUpRight, FolderGit2, Layers, Sparkles } from "lucide-react";
import { buildCloudinarySrcSet, optimizeImage } from "./shared/optimizeImage";
import { playTick, playWhoosh } from "@/interactions/soundEngine";

function getSafeExcerpt(project) {
  const rawSummary =
    typeof project?.summary === "string" ? project.summary.trim() : "";
  if (rawSummary) return rawSummary;
  const rawDesc =
    typeof project?.description === "string" ? project.description : "";
  const cleaned = rawDesc.replace(/•/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return "Explore architecture details, tech stack, and build notes.";
  if (cleaned.length <= 160) return cleaned;
  return `${cleaned.slice(0, 157).trimEnd()}...`;
}

function getTechList(technologies) {
  if (Array.isArray(technologies)) {
    return technologies
      .map((item) => (typeof item === "string" ? item.trim() : ""))
      .filter(Boolean);
  }
  if (typeof technologies === "string") {
    return technologies
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function selectFeaturedProjects(projects = []) {
  if (!Array.isArray(projects)) return [];
  const enabled = projects.filter((p) => p && p.enabled !== false);
  const sortAsc = (a, b) =>
    (Number.isFinite(Number(a?.sortOrder)) ? Number(a.sortOrder) : 999) -
    (Number.isFinite(Number(b?.sortOrder)) ? Number(b.sortOrder) : 999);

  const featured = enabled.filter((p) => p.featured === true).sort(sortAsc);
  if (featured.length >= 3) return featured.slice(0, 3);

  const selectedIds = new Set(featured.map((p) => p.id));
  const backfill = enabled
    .filter((p) => !selectedIds.has(p.id))
    .sort(sortAsc)
    .slice(0, 3 - featured.length);

  return [...featured, ...backfill];
}

export default function Projects({
  projects,
  data,
  headingId = "work-heading",
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const list = Array.isArray(projects)
    ? projects
    : Array.isArray(data?.projects)
      ? data.projects
      : [];

  const showcase = selectFeaturedProjects(list);
  const totalCount = list.filter((p) => p && p.enabled !== false).length;

  const openProjectOverlay = (projectId) => {
    playWhoosh("open");
    navigate(`/projects/${projectId}`, {
      state: {
        scrollY:
          typeof window !== "undefined"
            ? window.scrollY + (document.getElementById("smooth-wrapper")?.scrollTop || 0)
            : 0,
        from: location.pathname || "/",
        triggerProjectId: projectId,
      },
    });
  };

  return (
    <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 md:pr-28 lg:pr-36">
      {/* Parallax Index Watermark */}
      <div
        aria-hidden="true"
        data-parallax-depth="0.4"
        className="pointer-events-none select-none absolute -top-2 right-4 sm:right-10 font-display text-[5rem] sm:text-[9rem] leading-none opacity-[0.06]"
        style={{ color: "var(--color-text-primary)" }}
      >
        03
      </div>

      <div
        aria-hidden="true"
        data-landing-ledge="work"
        className="section-ledge-line mb-10 h-[2px] w-full rounded-full"
      />

      <div data-stagger-group="work" className="space-y-10">
        <div
          data-stagger-item
          className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="space-y-2 max-w-2xl">
            <span
              className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]"
              style={{
                backgroundColor: "var(--color-secondary)",
                borderColor: "var(--color-border)",
                color: "var(--color-accent)",
              }}
            >
              <FolderGit2 size={13} aria-hidden="true" />
              Selected Work · Stratum 03
            </span>
            <h2
              id={headingId}
              className="font-display text-3xl sm:text-5xl tracking-tight"
              style={{ color: "var(--color-text-primary)" }}
            >
              Featured case studies
            </h2>
          </div>

          <Link
            to="/projects"
            onClick={() => playTick(960)}
            className="inline-flex min-h-[44px] w-fit items-center gap-2 rounded-full border px-5 py-2 text-sm font-semibold transition-transform hover:-translate-y-0.5"
            style={{
              backgroundColor: "var(--color-secondary)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-primary)",
            }}
          >
            <span>View all projects</span>
            {totalCount > 0 && (
              <span
                className="rounded-full px-2 py-0.5 font-mono text-xs"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--color-accent) 18%, transparent)",
                  color: "var(--color-accent)",
                }}
              >
                {totalCount}
              </span>
            )}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>

        {showcase.length === 0 ? (
          <div
            data-stagger-item
            className="rounded-3xl border p-8 text-center"
            style={{
              backgroundColor: "var(--color-secondary)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-secondary)",
            }}
          >
            No featured projects configured yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:pb-8">
            {showcase.map((project, index) => {
              const firstImg = Array.isArray(project.images) ? project.images[0] : "";
              const optimizedImg = optimizeImage(firstImg, {
                width: 640,
                height: 400,
                crop: "fill",
              });
              const srcSet = buildCloudinarySrcSet(firstImg, [400, 640, 960]);
              const techs = getTechList(project.technologies);
              const staggerShiftClass =
                index === 1
                  ? "md:translate-y-8"
                  : index === 2
                    ? "md:translate-y-4"
                    : "";

              return (
                <article
                  key={`${project.id || project.name || "proj"}-${index}`}
                  data-stagger-item
                  className={staggerShiftClass}
                >
                  <button
                    type="button"
                    data-project-card-id={project.id}
                    onClick={() => openProjectOverlay(project.id)}
                    onMouseEnter={() => playTick(1040)}
                    className="bento-glow group flex h-full w-full flex-col overflow-hidden rounded-3xl border text-left transition-all duration-300 hover:-translate-y-1.5"
                    style={{
                      backgroundColor: "var(--color-secondary)",
                      borderColor: "var(--color-border)",
                    }}
                  >
                    <div
                      className="relative aspect-[16/10] w-full overflow-hidden border-b"
                      style={{
                        backgroundColor: "var(--color-main)",
                        borderColor: "var(--color-border)",
                      }}
                    >
                      {optimizedImg ? (
                        <img
                          src={optimizedImg}
                          srcSet={srcSet || undefined}
                          sizes="(max-width: 767px) 92vw, 30vw"
                          alt={`${project.name} preview`}
                          width={640}
                          height={400}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6">
                          <Layers
                            size={28}
                            style={{ color: "var(--color-accent)" }}
                            aria-hidden="true"
                          />
                          <span
                            className="font-mono text-xs uppercase tracking-widest"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            Case Study 0{index + 1}
                          </span>
                        </div>
                      )}

                      <div className="absolute left-3 top-3 flex items-center gap-2">
                        <span
                          className="rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold backdrop-blur-md"
                          style={{
                            backgroundColor:
                              "color-mix(in srgb, var(--color-main) 82%, transparent)",
                            borderColor: "var(--color-border)",
                            color: "var(--color-accent)",
                          }}
                        >
                          0{index + 1}
                        </span>
                        {project.featured && (
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                            style={{
                              backgroundColor: "var(--color-accent)",
                              color: "var(--color-on-accent)",
                            }}
                          >
                            <Sparkles size={11} aria-hidden="true" />
                            Featured
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6">
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3
                            className="font-display text-xl leading-snug"
                            style={{ color: "var(--color-text-primary)" }}
                          >
                            {project.name}
                          </h3>
                          <ArrowUpRight
                            size={18}
                            aria-hidden="true"
                            className="mt-1 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            style={{ color: "var(--color-accent)" }}
                          />
                        </div>

                        {project.period && (
                          <p
                            className="font-mono text-xs"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            {project.period}
                          </p>
                        )}

                        <p
                          className="text-sm leading-relaxed line-clamp-3"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          {getSafeExcerpt(project)}
                        </p>
                      </div>

                      {techs.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-2">
                          {techs.slice(0, 4).map((tech, tIdx) => (
                            <span
                              key={`${tech}-${tIdx}`}
                              className="rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium"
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
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
