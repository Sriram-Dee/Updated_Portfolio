import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Github,
  Layers,
} from "lucide-react";
import Navbar from "../components/portfolio/Navbar";
import {
  PortfolioErrorPanel,
  PortfolioSkeleton,
  usePortfolio,
} from "../app/PortfolioContext";
import { buildCloudinarySrcSet, optimizeImage } from "./shared/optimizeImage";
import { sanitizeExternalUrl } from "./shared/urlUtils";

const PAGE_SIZE = 24;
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

function persistScrollState(scrollY, from, returnFocusId) {
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      window.sessionStorage.setItem(
        SCROLL_RESTORE_KEY,
        JSON.stringify({ scrollY, from, returnFocusId })
      );
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Dedicated `/projects` route displaying all enabled projects, interactive technology
 * tag filters, and accessible pagination when more than 24 projects match.
 */
export default function ProjectsGrid() {
  const { data, loading, error, refetch } = usePortfolio();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTag, setActiveTag] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);

  const enabledProjects = useMemo(() => {
    const raw = data?.projects;
    if (!Array.isArray(raw)) return [];

    return raw
      .map((project, originalIndex) => ({
        project,
        originalIndex,
        sortOrder:
          typeof project?.sortOrder === "number" &&
          Number.isFinite(project.sortOrder)
            ? project.sortOrder
            : originalIndex,
        techList: normalizeTechnologies(project?.technologies),
      }))
      .filter(
        ({ project }) =>
          project && typeof project === "object" && project.enabled !== false
      )
      .sort((a, b) => {
        if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
        return a.originalIndex - b.originalIndex;
      });
  }, [data?.projects]);

  const availableTags = useMemo(() => {
    const seen = new Map();
    for (const entry of enabledProjects) {
      for (const tag of entry.techList) {
        const key = tag.toLowerCase();
        if (!seen.has(key)) {
          seen.set(key, tag);
        }
      }
    }
    return ["All", ...Array.from(seen.values())];
  }, [enabledProjects]);

  const filteredProjects = useMemo(() => {
    if (activeTag === "All") return enabledProjects;
    const target = activeTag.toLowerCase();
    return enabledProjects.filter((entry) =>
      entry.techList.some((tag) => tag.toLowerCase() === target)
    );
  }, [activeTag, enabledProjects]);

  const totalPages = Math.max(1, Math.ceil(filteredProjects.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedProjects = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProjects.slice(start, start + PAGE_SIZE);
  }, [filteredProjects, safePage]);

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

  useEffect(() => {
    if (data?.profile?.name) {
      document.title = `Projects | ${data.profile.name}`;
    }
  }, [data?.profile?.name]);

  if (loading && !data) {
    return <PortfolioSkeleton />;
  }

  if (error && !data) {
    return <PortfolioErrorPanel error={error} onRetry={refetch} />;
  }

  const handleTagSelect = (tag) => {
    setActiveTag(tag);
    setCurrentPage(1);
  };

  const handleOpenProject = (projectId) => {
    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
    const returnFocusId = `grid-project-card-${projectId}`;
    persistScrollState(scrollY, "/projects", returnFocusId);

    navigate(`/projects/${encodeURIComponent(projectId)}`, {
      state: {
        scrollY,
        from: "/projects",
        returnFocusId,
      },
    });
  };

  return (
    <div
      className="min-h-dvh w-full overflow-x-clip"
      style={{
        backgroundColor: "var(--color-main)",
        color: "var(--color-text-primary)",
      }}
    >
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <header className="relative z-40">
        <Navbar activeSection="work" />
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="container pb-20 pt-28 outline-none md:pt-32"
      >
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors"
            style={{
              backgroundColor: "var(--color-surface)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-primary)",
            }}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Back to portfolio</span>
          </Link>

          <p className="text-sm font-medium text-muted">
            Showing {filteredProjects.length}{" "}
            {filteredProjects.length === 1 ? "project" : "projects"}
          </p>
        </div>

        <div className="mb-8">
          <h1 className="text-h1 mb-3 text-primary">All Projects</h1>
          <p className="max-w-2xl text-body">
            Explore full-stack applications, AI-assisted workflows, and
            production systems.
          </p>
        </div>

        {availableTags.length > 1 && (
          <div
            className="mb-8 flex flex-wrap gap-2"
            role="group"
            aria-label="Filter projects by technology"
          >
            {availableTags.map((tag) => {
              const isSelected = activeTag.toLowerCase() === tag.toLowerCase();
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleTagSelect(tag)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-4 py-2 text-sm font-semibold transition-colors"
                  style={
                    isSelected
                      ? {
                          backgroundColor: "var(--color-accent)",
                          borderColor: "var(--color-accent)",
                          color: "var(--color-on-accent)",
                        }
                      : {
                          backgroundColor: "var(--color-surface)",
                          borderColor: "var(--color-border)",
                          color: "var(--color-text-primary)",
                        }
                  }
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}

        {paginatedProjects.length === 0 ? (
          <div
            className="rounded-2xl border p-8 text-center"
            style={{
              backgroundColor: "var(--color-surface)",
              borderColor: "var(--color-border)",
            }}
          >
            <p className="mb-4 text-body">
              {enabledProjects.length === 0
                ? "No projects available yet."
                : `No projects found matching "${activeTag}".`}
            </p>
            {activeTag !== "All" && (
              <button
                type="button"
                onClick={() => handleTagSelect("All")}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold"
                style={{
                  backgroundColor: "var(--color-accent)",
                  color: "var(--color-on-accent)",
                }}
              >
                Reset filter
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {paginatedProjects.map(({ project, originalIndex, techList }) => {
              const projectId = getProjectId(project, originalIndex);
              const projectName =
                (typeof project.name === "string" && project.name.trim()) ||
                (typeof project.title === "string" && project.title.trim()) ||
                "Untitled Project";
              const summaryText = getProjectSummary(project);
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
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <button
                    type="button"
                    id={`grid-project-card-${projectId}`}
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
                        <h2 className="text-h3 text-primary group-hover:underline">
                          {projectName}
                        </h2>
                        <ArrowUpRight
                          className="mt-1 h-5 w-5 shrink-0"
                          style={{ color: "var(--color-accent)" }}
                          aria-hidden="true"
                        />
                      </div>

                      {project.period && (
                        <p className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                          <Calendar
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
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
                          className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold"
                          style={{ color: "var(--color-accent)" }}
                        >
                          <ExternalLink
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Live Demo</span>
                        </a>
                      )}
                      {safeGithubUrl && (
                        <a
                          href={safeGithubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold"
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

        {filteredProjects.length > PAGE_SIZE && (
          <nav
            aria-label="Projects pagination"
            className="mt-10 flex flex-wrap items-center justify-center gap-4"
          >
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </button>

            <span
              aria-live="polite"
              className="text-sm font-semibold text-secondary"
            >
              Page {safePage} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </nav>
        )}
      </main>
    </div>
  );
}
