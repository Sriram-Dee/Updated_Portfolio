import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Code2,
  ExternalLink,
  Github,
  Layers,
  X,
} from "lucide-react";
import { usePortfolio } from "../app/PortfolioContext";
import { playWhoosh } from "@/interactions/soundEngine";
import { buildCloudinarySrcSet, optimizeImage } from "./shared/optimizeImage";
import { renderSafeLines } from "./shared/safeText";
import { sanitizeExternalUrl } from "./shared/urlUtils";

const SCROLL_RESTORE_KEY = "portfolio-v3-project-scroll";
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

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

function readStoredScrollState() {
  try {
    if (typeof window === "undefined" || !window.sessionStorage) {
      return null;
    }
    const raw = window.sessionStorage.getItem(SCROLL_RESTORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function clearStoredScrollState() {
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      window.sessionStorage.removeItem(SCROLL_RESTORE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Accessible project detail modal overlay (`/projects/:id`).
 * Supports focus trapping, Escape/backdrop close, safe text rendering, validated links,
 * responsive optimized image gallery, and scroll/focus restoration on return.
 */
export default function ProjectOverlay() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { data, loading } = usePortfolio();

  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const previousFocusRef = useRef(
    typeof document !== "undefined" ? document.activeElement : null
  );

  const [activeImageIdx, setActiveImageIdx] = useState(0);

  const decodedId = useMemo(() => {
    if (typeof id !== "string") return "";
    try {
      return decodeURIComponent(id);
    } catch {
      return id;
    }
  }, [id]);

  const project = useMemo(() => {
    const list = data?.projects;
    if (!Array.isArray(list) || !decodedId) return null;

    for (let i = 0; i < list.length; i += 1) {
      const candidate = list[i];
      if (!candidate || typeof candidate !== "object") continue;
      if (candidate.enabled === false) continue;
      if (getProjectId(candidate, i) === decodedId) {
        return candidate;
      }
    }
    return null;
  }, [data?.projects, decodedId]);

  useEffect(() => {
    setActiveImageIdx(0);
  }, [decodedId]);

  const validImages = useMemo(() => {
    if (!Array.isArray(project?.images)) return [];
    return project.images
      .map((rawUrl) => {
        const optimized = optimizeImage(rawUrl, { width: 1200 });
        if (!optimized) return null;
        return {
          rawUrl,
          src: optimized,
          srcSet: buildCloudinarySrcSet(rawUrl, [400, 800, 1200]),
          thumbSrc: optimizeImage(rawUrl, { width: 240 }),
        };
      })
      .filter(Boolean);
  }, [project?.images]);

  const handleClose = useCallback(() => {
    playWhoosh("close");
    const stored = readStoredScrollState();
    const state = location.state || {};
    const originRoute =
      state.from === "/projects" || stored?.from === "/projects"
        ? "/projects"
        : "/";
    const savedScrollY =
      typeof state.scrollY === "number"
        ? state.scrollY
        : typeof stored?.scrollY === "number"
          ? stored.scrollY
          : 0;
    const returnFocusId = state.returnFocusId || stored?.returnFocusId || null;

    clearStoredScrollState();

    navigate(originRoute, {
      state: {
        restoreScrollY: savedScrollY,
        returnFocusId,
      },
    });

    if (typeof window !== "undefined") {
      window.scrollTo(0, savedScrollY);
    }

    const focusWithoutScroll = (el) => {
      if (!el || typeof el.focus !== "function") return;
      try {
        el.focus({ preventScroll: true });
      } catch {
        el.focus();
      }
    };

    const previousEl = previousFocusRef.current;
    if (
      previousEl &&
      previousEl !== document.body &&
      previousEl.isConnected
    ) {
      focusWithoutScroll(previousEl);
    } else if (returnFocusId && typeof document !== "undefined") {
      const fallbackTarget = document.getElementById(returnFocusId);
      focusWithoutScroll(fallbackTarget);
    }
  }, [location.state, navigate]);

  useEffect(() => {
    const target = closeButtonRef.current || dialogRef.current;
    if (target && typeof target.focus === "function") {
      target.focus();
    }
  }, [loading, project]);

  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleClose]);

  const handleDialogKeyDown = (event) => {
    if (event.key !== "Tab" || !dialogRef.current) return;

    const focusables = Array.from(
      dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
    ).filter((el) => el.getAttribute("aria-hidden") !== "true");

    if (focusables.length === 0) {
      event.preventDefault();
      dialogRef.current.focus();
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;

    if (event.shiftKey) {
      if (active === first || active === dialogRef.current) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  if (loading && !data) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
        style={{ backgroundColor: "rgba(0, 0, 0, 0.75)" }}
        onClick={handleClose}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="Loading project details"
          tabIndex={-1}
          onKeyDown={handleDialogKeyDown}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-lg rounded-2xl border p-8 text-center shadow-2xl"
          style={{
            backgroundColor: "var(--color-surface)",
            borderColor: "var(--color-border)",
            color: "var(--color-text-primary)",
          }}
        >
          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            aria-label="Close project details"
            className="absolute right-4 top-4 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border"
            style={{
              backgroundColor: "var(--color-surface-elevated)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-primary)",
            }}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <p className="py-6 text-body" role="status" aria-live="polite">
            Loading project details...
          </p>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
        style={{ backgroundColor: "rgba(0, 0, 0, 0.75)" }}
        onClick={handleClose}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-overlay-not-found"
          tabIndex={-1}
          onKeyDown={handleDialogKeyDown}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-lg rounded-2xl border p-8 text-center shadow-2xl"
          style={{
            backgroundColor: "var(--color-surface)",
            borderColor: "var(--color-border)",
            color: "var(--color-text-primary)",
          }}
        >
          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            aria-label="Close project details"
            className="absolute right-4 top-4 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border"
            style={{
              backgroundColor: "var(--color-surface-elevated)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-primary)",
            }}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <h2 id="project-overlay-not-found" className="text-h2 mb-3">
            Project not found
          </h2>
          <p className="mb-6 text-body">
            The requested project does not exist or is currently unavailable.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/projects"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold"
              style={{
                backgroundColor: "var(--color-accent)",
                color: "var(--color-on-accent)",
              }}
            >
              Browse all projects
            </Link>
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-5 py-2.5 text-sm font-semibold"
              style={{
                backgroundColor: "var(--color-surface-elevated)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            >
              Back to portfolio
            </button>
          </div>
        </div>
      </div>
    );
  }

  const projectName =
    (typeof project.name === "string" && project.name.trim()) ||
    (typeof project.title === "string" && project.title.trim()) ||
    "Untitled Project";
  const safeDemoUrl = sanitizeExternalUrl(project.demoUrl || project.link);
  const safeGithubUrl = sanitizeExternalUrl(project.github);
  const techList = normalizeTechnologies(project.technologies);
  const currentImg =
    validImages[activeImageIdx] ?? validImages[0] ?? null;

  return (
    <div
      data-testid="project-overlay-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 backdrop-blur-md"
      style={{ backgroundColor: "rgba(0, 0, 0, 0.78)" }}
      onClick={handleClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-overlay-title"
        tabIndex={-1}
        onKeyDown={handleDialogKeyDown}
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[90dvh] w-full max-w-5xl overflow-y-auto rounded-3xl border shadow-2xl"
        style={{
          backgroundColor: "var(--color-surface)",
          borderColor: "var(--color-border)",
          color: "var(--color-text-primary)",
        }}
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={handleClose}
          aria-label="Close project details"
          className="absolute right-4 top-4 z-20 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border transition-colors"
          style={{
            backgroundColor: "var(--color-surface-elevated)",
            borderColor: "var(--color-border)",
            color: "var(--color-text-primary)",
          }}
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div
            className="border-b p-5 sm:p-6 lg:col-span-7 lg:border-b-0 lg:border-r lg:p-8"
            style={{
              backgroundColor: "var(--color-secondary)",
              borderColor: "var(--color-border)",
            }}
          >
            <div
              className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border"
              style={{
                backgroundColor: "var(--color-main)",
                borderColor: "var(--color-border)",
              }}
            >
              {currentImg ? (
                <img
                  src={currentImg.src}
                  srcSet={currentImg.srcSet || undefined}
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  width={1200}
                  height={750}
                  alt={`${projectName} screenshot ${activeImageIdx + 1}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6">
                  <Layers
                    className="h-12 w-12"
                    style={{ color: "var(--color-accent)" }}
                    aria-hidden="true"
                  />
                  <span className="text-sm text-muted">
                    No preview image available
                  </span>
                </div>
              )}

              {validImages.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() =>
                      setActiveImageIdx(
                        (prev) =>
                          (prev - 1 + validImages.length) % validImages.length
                      )
                    }
                    className="absolute left-3 top-1/2 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full border"
                    style={{
                      backgroundColor: "var(--color-surface)",
                      borderColor: "var(--color-border)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() =>
                      setActiveImageIdx(
                        (prev) => (prev + 1) % validImages.length
                      )
                    }
                    className="absolute right-3 top-1/2 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full border"
                    style={{
                      backgroundColor: "var(--color-surface)",
                      borderColor: "var(--color-border)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {validImages.length > 1 && (
              <div
                className="mt-4 flex gap-2 overflow-x-auto pb-1"
                role="group"
                aria-label="Project gallery thumbnails"
              >
                {validImages.map((item, idx) => (
                  <button
                    key={`${item.src}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`View screenshot ${idx + 1}`}
                    aria-current={idx === activeImageIdx ? "true" : undefined}
                    className="min-h-[44px] min-w-[44px] shrink-0 overflow-hidden rounded-xl border-2 transition-opacity"
                    style={{
                      borderColor:
                        idx === activeImageIdx
                          ? "var(--color-accent)"
                          : "var(--color-border)",
                      opacity: idx === activeImageIdx ? 1 : 0.65,
                    }}
                  >
                    <img
                      src={item.thumbSrc}
                      width={80}
                      height={56}
                      loading="lazy"
                      alt=""
                      className="h-14 w-20 object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col p-5 sm:p-6 lg:col-span-5 lg:p-8">
            <div className="pr-12">
              <h2
                id="project-overlay-title"
                className="text-h2 mb-2 text-primary"
              >
                {projectName}
              </h2>
              {project.period && (
                <p className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted">
                  <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{project.period}</span>
                </p>
              )}
            </div>

            {(safeDemoUrl || safeGithubUrl) && (
              <div className="mb-6 flex flex-wrap gap-3">
                {safeDemoUrl && (
                  <a
                    href={safeDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
                    style={{
                      backgroundColor: "var(--color-accent)",
                      color: "var(--color-on-accent)",
                    }}
                  >
                    <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Live Demo</span>
                  </a>
                )}
                {safeGithubUrl && (
                  <a
                    href={safeGithubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold"
                    style={{
                      backgroundColor: "var(--color-surface-elevated)",
                      borderColor: "var(--color-border)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    <Github className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Source Code</span>
                  </a>
                )}
              </div>
            )}

            <div className="mb-6 flex-1">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
                Overview
              </h3>
              <div className="text-sm leading-relaxed text-secondary">
                {renderSafeLines(project.description, {
                  className: "text-sm text-secondary",
                }) || (
                  <p>{project.summary || "No additional description provided."}</p>
                )}
              </div>
            </div>

            {techList.length > 0 && (
              <div
                className="border-t pt-5"
                style={{ borderColor: "var(--color-border)" }}
              >
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
                  <Code2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Built With</span>
                </div>
                <ul className="flex flex-wrap gap-2">
                  {techList.map((tech) => (
                    <li
                      key={tech}
                      className="rounded-lg border px-3 py-1.5 text-xs font-medium"
                      style={{
                        backgroundColor: "var(--color-surface-elevated)",
                        borderColor: "var(--color-border)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      {tech}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
