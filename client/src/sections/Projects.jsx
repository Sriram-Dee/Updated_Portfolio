import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ExternalLink,
  Github,
} from "lucide-react";
import { playTick, playWhoosh } from "@/interactions/soundEngine";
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
        try {
          target.focus({ preventScroll: true });
        } catch {
          target.focus();
        }
      }
    }
  }, [location.state]);

  const handleOpenProject = (projectId) => {
    playWhoosh("open");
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

  const handleCardPointerMove = (event) => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia?.("(pointer: coarse)").matches) return;
    const card = event.currentTarget;
    const rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `perspective(1100px) rotateY(${(nx * 5).toFixed(2)}deg) rotateX(${(-ny * 4.5).toFixed(2)}deg) translateY(-4px)`;
  };

  const resetCardTilt = (event) => {
    event.currentTarget.style.transform = "";
  };

  return (
    <div className="container py-20 md:py-28 lg:pr-44 xl:pr-52">
      <div
        className="mb-12 flex flex-wrap items-end justify-between gap-4 border-b pb-8"
        style={{ borderColor: "var(--color-border)" }}
      >
        <div>
          <p className="editorial-index mb-3">03 / API Layer · Selected Work</p>
          <h2 id={headingId} className="editorial-h2 text-primary">
            Featured Projects
          </h2>
        </div>

        {enabledCount > 0 && (
          <Link
            to="/projects"
            className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition-transform duration-200 hover:-translate-y-0.5"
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
        <div className="studio-card rounded-2xl p-6 text-body">
          No projects available yet.
        </div>
      ) : (
        <div
          className="grid grid-cols-1 gap-x-8 gap-y-12 border-t pt-10 lg:grid-cols-12"
          style={{ borderColor: "var(--color-border)" }}
        >
          {featuredEntries.map(({ project, originalIndex }, cardIndex) => {
            const isHeroPostcard = cardIndex === 0 && featuredEntries.length > 1;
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
                onPointerMove={handleCardPointerMove}
                onPointerLeave={resetCardTilt}
                className={`bento-glow flex flex-col border-b pb-8 will-change-transform ${
                  isHeroPostcard ? "lg:col-span-12" : "lg:col-span-6"
                }`}
                style={{ borderColor: "var(--color-border)" }}
              >
                <button
                  type="button"
                  id={`project-card-${projectId}`}
                  data-cursor="VIEW CASE"
                  onMouseEnter={() => playTick(1040)}
                  onClick={() => handleOpenProject(projectId)}
                  className={`group flex flex-1 gap-6 text-left focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    isHeroPostcard ? "flex-col lg:grid lg:grid-cols-12 lg:items-center lg:gap-10" : "flex-col"
                  }`}
                >
                  <div
                    className={`relative overflow-hidden rounded-2xl border shadow-lg ${
                      isHeroPostcard
                        ? "aspect-[16/10] lg:col-span-7 lg:aspect-[16/10] lg:min-h-[300px]"
                        : "aspect-[16/10] w-full"
                    }`}
                    style={{
                      backgroundColor: "var(--color-surface-elevated)",
                      borderColor: "var(--color-border)",
                    }}
                  >
                    {primaryImage ? (
                      <img
                        src={primaryImage}
                        srcSet={srcSet || undefined}
                        sizes={
                          isHeroPostcard
                            ? "(max-width: 1024px) 100vw, 700px"
                            : "(max-width: 768px) 100vw, 520px"
                        }
                        width={800}
                        height={500}
                        loading="lazy"
                        alt={`${projectName} preview`}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="studio-grid-bg relative flex h-full w-full flex-col justify-between p-6">
                        <div className="flex items-center justify-end gap-2 font-mono text-[10px] uppercase tracking-widest">
                          <span style={{ color: "var(--color-accent)" }}>
                            SYSTEM BLUEPRINT
                          </span>
                        </div>
                        <svg
                          viewBox="0 0 360 140"
                          aria-hidden="true"
                          className="my-auto h-28 w-full opacity-90"
                        >
                          <line
                            x1="48"
                            y1="70"
                            x2="180"
                            y2="34"
                            stroke="var(--color-accent)"
                            strokeWidth="1.5"
                            strokeDasharray="4 4"
                          />
                          <line
                            x1="48"
                            y1="70"
                            x2="180"
                            y2="106"
                            stroke="var(--color-border)"
                            strokeWidth="1.5"
                          />
                          <line
                            x1="180"
                            y1="34"
                            x2="312"
                            y2="70"
                            stroke="var(--color-accent)"
                            strokeWidth="1.5"
                          />
                          <line
                            x1="180"
                            y1="106"
                            x2="312"
                            y2="70"
                            stroke="var(--color-border)"
                            strokeWidth="1.5"
                            strokeDasharray="4 4"
                          />
                          <rect
                            x="14"
                            y="48"
                            width="68"
                            height="44"
                            rx="10"
                            fill="var(--color-surface)"
                            stroke="var(--color-accent)"
                            strokeWidth="1.5"
                          />
                          <rect
                            x="142"
                            y="14"
                            width="76"
                            height="40"
                            rx="10"
                            fill="var(--color-surface)"
                            stroke="var(--color-border)"
                            strokeWidth="1.5"
                          />
                          <rect
                            x="142"
                            y="86"
                            width="76"
                            height="40"
                            rx="10"
                            fill="var(--color-surface)"
                            stroke="var(--color-border)"
                            strokeWidth="1.5"
                          />
                          <rect
                            x="278"
                            y="48"
                            width="68"
                            height="44"
                            rx="10"
                            fill="var(--color-surface)"
                            stroke="var(--color-accent)"
                            strokeWidth="1.5"
                          />
                          <text
                            x="48"
                            y="74"
                            textAnchor="middle"
                            fontSize="10"
                            fontFamily="monospace"
                            fill="var(--color-text-primary)"
                          >
                            CLIENT
                          </text>
                          <text
                            x="180"
                            y="38"
                            textAnchor="middle"
                            fontSize="10"
                            fontFamily="monospace"
                            fill="var(--color-accent)"
                          >
                            ENGINE
                          </text>
                          <text
                            x="180"
                            y="110"
                            textAnchor="middle"
                            fontSize="10"
                            fontFamily="monospace"
                            fill="var(--color-text-secondary)"
                          >
                            STORE
                          </text>
                          <text
                            x="312"
                            y="74"
                            textAnchor="middle"
                            fontSize="10"
                            fontFamily="monospace"
                            fill="var(--color-text-primary)"
                          >
                            OUTPUT
                          </text>
                        </svg>
                        <div className="flex items-center justify-between font-mono text-[11px]">
                          <span style={{ color: "var(--color-text-secondary)" }}>
                            ARCH // {String(cardIndex + 1).padStart(2, "0")}
                          </span>
                          <span style={{ color: "var(--color-accent)" }}>
                            {techList.length || 1} MODULES
                          </span>
                        </div>
                      </div>
                    )}

                    <span
                      className="absolute top-4 left-4 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wider"
                      style={{
                        backgroundColor:
                          "color-mix(in srgb, var(--color-main) 92%, transparent)",
                        borderColor: "var(--color-border)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      POSTCARD // {String(cardIndex + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <div
                    className={`flex flex-1 flex-col ${
                      isHeroPostcard ? "lg:col-span-5 lg:justify-between" : ""
                    }`}
                  >
                    <div>
                      <div className="mb-2 flex items-start justify-between gap-3">
                        <h3 className="text-h3 text-primary group-hover:underline">
                          {projectName}
                        </h3>
                        <ArrowUpRight
                          className="mt-1 h-5 w-5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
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
                        <p className="mb-5 line-clamp-3 text-sm leading-relaxed text-secondary sm:text-base">
                          {summaryText}
                        </p>
                      )}
                    </div>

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
                              color: "var(--color-text-secondary)",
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
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    {safeDemoUrl && (
                      <a
                        href={safeDemoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition hover:opacity-90"
                        style={{
                          backgroundColor: "var(--color-main)",
                          borderColor: "var(--color-border)",
                          color: "var(--color-accent)",
                        }}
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
                        className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition hover:opacity-90"
                        style={{
                          backgroundColor: "var(--color-main)",
                          borderColor: "var(--color-border)",
                          color: "var(--color-text-primary)",
                        }}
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
