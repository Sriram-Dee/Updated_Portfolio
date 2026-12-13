import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ExternalLink,
  Github,
  Layers,
} from "lucide-react";
import { buildCloudinarySrcSet, optimizeImage } from "./shared/optimizeImage";
import { sanitizeExternalUrl } from "./shared/urlUtils";

const SCROLL_RESTORE_KEY = "portfolio-v3-project-scroll";

function slugifyId(value, fallbackIndex) {
  if (typeof value === "string" && value.trim()) {
    const slug = value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (slug) return slug;
  }
  return `project-${fallbackIndex}`;
}

function getProjectId(project, fallbackIndex = 0) {
  if (
    project &&
    (typeof project.id === "string" || typeof project.id === "number") &&
    String(project.id).trim() !== ""
  ) {
    return String(project.id).trim();
  }
  return slugifyId(project?.name || project?.title, fallbackIndex);
}

function normalizeTechnologies(technologies) {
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

function getProjectSummary(project) {
  if (typeof project?.summary === "string" && project.summary.trim()) {
    return project.summary.trim();
  }
  if (typeof project?.description !== "string") {
    return "";
  }
  const plain = project.description
    .replace(/•/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= 160) return plain;
  return `${plain.slice(0, 159).trimEnd()}…`;
}

function selectFeaturedProjects(rawProjects, maxCount = 3) {
  if (!Array.isArray(rawProjects)) return [];

  const enabledEntries = rawProjects
    .map((project, originalIndex) => ({
      project,
      originalIndex,
      sortOrder:
        typeof project?.sortOrder === "number" &&
        Number.isFinite(project.sortOrder)
          ? project.sortOrder
          : originalIndex,
    }))
    .filter(
      ({ project }) =>
        project && typeof project === "object" && project.enabled !== false
    );

  const bySortOrder = (a, b) => {
    if (a.sortOrder !== b.sortOrder) {
      return a.sortOrder - b.sortOrder;
    }
    return a.originalIndex - b.originalIndex;
  };

  const featured = enabledEntries
    .filter(({ project }) => project.featured === true)
    .sort(bySortOrder)
    .slice(0, maxCount);

  if (featured.length >= maxCount) {
    return featured;
  }

  const remainingSlots = maxCount - featured.length;
  const nonFeatured = enabledEntries
    .filter(({ project }) => project.featured !== true)
    .sort(bySortOrder)
    .slice(0, remainingSlots);

  return [...featured, ...nonFeatured];
}

function persistScrollState(scrollY, from, returnFocusId) {
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      window.sessionStorage.setItem(
        SCROLL_RESTORE_KEY,
        JSON.stringify({ scrollY, from, returnFocusId })
      );
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

/**
 * Projects section (`#work`) rendered inside PortfolioShell's `<section id="work">`.
 * Displays up to 3 featured projects (backfilled by lowest sortOrder) and a link to `/projects`.
 */
export default function Projects({
  projects,
  data,
  headingId = "work-heading",
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const rawProjects = projects ?? data?.projects ?? [];
  const enabledCount = Array.isArray(rawProjects)
    ? rawProjects.filter(
        (p) => p && typeof p === "object" && p.enabled !== false
      ).length
    : 0;
  const featuredEntries = selectFeaturedProjects(rawProjects, 3);

  useEffect(() => {
    const state = location.state;
    if (!state) return;

    if (typeof state.restoreScrollY === "number" && typeof window !== "undefined") {
      window.scrollTo(0, state.restoreScrollY);
    }
    if (typeof state.returnFocusId === "string" && state.returnFocusId) {
      const target = document.getElementById(state.returnFocusId);
      if (target && typeof target.focus === "function") {
        target.focus();
      }
    }
  }, [location.state]);

  const handleOpenProject = (projectId) => {
    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
    const returnFocusId = `project-card-${projectId}`;
    const from = location.pathname || "/";
    persistScrollState(scrollY, from, returnFocusId);

    navigate(`/projects/${encodeURIComponent(projectId)}`, {
      state: {
        scrollY,
        from,
        returnFocusId,
      },
    });
  };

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
            API Layer
          </p>
          <h2 id={headingId} className="text-h2 text-primary">
            Featured Projects
          </h2>
        </div>

        {enabledCount > 0 && (
          <Link
            to="/projects"
            className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors"
            style={{
              backgroundColor: "var(--color-surface)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-primary)",
            }}
          >
            <span>View all projects</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        )}
      </div>

      {featuredEntries.length === 0 ? (
        <div
          className="rounded-2xl border p-6 text-body"
          style={{
            backgroundColor: "var(--color-surface)",
            borderColor: "var(--color-border)",
          }}
        >
          No projects available yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featuredEntries.map(({ project, originalIndex }) => {
            const projectId = getProjectId(project, originalIndex);
            const projectName =
              (typeof project.name === "string" && project.name.trim()) ||
              (typeof project.title === "string" && project.title.trim()) ||
              "Untitled Project";
            const summaryText = getProjectSummary(project);
            const techList = normalizeTechnologies(project.technologies);
            const primaryImage = Array.isArray(project.images)
              ? optimizeImage(project.images[0], { width: 800 })
              : "";
            const srcSet = primaryImage
              ? buildCloudinarySrcSet(project.images[0], [400, 800])
              : "";
            const safeDemoUrl = sanitizeExternalUrl(
              project.demoUrl || project.link
            );
            const safeGithubUrl = sanitizeExternalUrl(project.github);

            return (
              <article
                key={projectId}
                className="flex flex-col overflow-hidden rounded-2xl border transition-transform duration-200 hover:-translate-y-1"
                style={{
                  backgroundColor: "var(--color-surface)",
                  borderColor: "var(--color-border)",
                  boxShadow: "var(--shadow-md)",
                }}
              >
                <button
                  type="button"
                  id={`project-card-${projectId}`}
                  onClick={() => handleOpenProject(projectId)}
                  className="group flex flex-1 flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <div
                    className="relative aspect-[16/10] w-full overflow-hidden border-b"
                    style={{
                      backgroundColor: "var(--color-surface-elevated)",
                      borderColor: "var(--color-border)",
                    }}
                  >
                    {primaryImage ? (
                      <img
                        src={primaryImage}
                        srcSet={srcSet || undefined}
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 400px"
                        width={800}
                        height={500}
                        loading="lazy"
                        alt={`${projectName} preview`}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4">
                        <Layers
                          className="h-10 w-10"
                          style={{ color: "var(--color-accent)" }}
                          aria-hidden="true"
                        />
                        <span className="text-xs font-medium text-muted">
                          Preview unavailable
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <h3 className="text-h3 text-primary group-hover:underline">
                        {projectName}
                      </h3>
                      <ArrowUpRight
                        className="mt-1 h-5 w-5 shrink-0"
                        style={{ color: "var(--color-accent)" }}
                        aria-hidden="true"
                      />
                    </div>

                    {project.period && (
                      <p className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                        <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{project.period}</span>
                      </p>
                    )}

                    {summaryText && (
                      <p className="mb-4 line-clamp-3 text-sm leading-relaxed text-secondary">
                        {summaryText}
                      </p>
                    )}

                    {techList.length > 0 && (
                      <ul
                        className="mt-auto flex flex-wrap gap-1.5 pt-2"
                        aria-label={`${projectName} technologies`}
                      >
                        {techList.slice(0, 4).map((tech) => (
                          <li
                            key={tech}
                            className="rounded-lg border px-2.5 py-1 text-xs font-medium"
                            style={{
                              backgroundColor: "var(--color-surface-elevated)",
                              borderColor: "var(--color-border)",
                              color: "var(--color-text-primary)",
                            }}
                          >
                            {tech}
                          </li>
                        ))}
                        {techList.length > 4 && (
                          <li
                            className="rounded-lg border px-2.5 py-1 text-xs font-medium"
                            style={{
                              backgroundColor: "var(--color-surface-elevated)",
                              borderColor: "var(--color-border)",
                              color: "var(--color-text-muted)",
                            }}
                          >
                            +{techList.length - 4}
                          </li>
                        )}
                      </ul>
                    )}
                  </div>
                </button>

                {(safeDemoUrl || safeGithubUrl) && (
                  <div
                    className="flex items-center gap-2 border-t px-4 py-2.5"
                    style={{
                      backgroundColor: "var(--color-surface-elevated)",
                      borderColor: "var(--color-border)",
                    }}
                  >
                    {safeDemoUrl && (
                      <a
                        href={safeDemoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors"
                        style={{ color: "var(--color-accent)" }}
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Live Demo</span>
                      </a>
                    )}
                    {safeGithubUrl && (
                      <a
                        href={safeGithubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        <Github className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Source</span>
                      </a>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
