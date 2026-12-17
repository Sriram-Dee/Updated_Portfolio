import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "@/components/portfolio/Navbar";
import HeroSection from "../sections/Hero.jsx";
import { MagneticCursor } from "../interactions/MagneticCursor.jsx";
import {
  PortfolioErrorPanel,
  PortfolioRevalidateNotice,
  PortfolioSkeleton,
  usePortfolio,
} from "./PortfolioContext";

// eslint-disable-next-line react-refresh/only-export-components
export const SECTION_IDS = [
  "hero",
  "about",
  "skills",
  "work",
  "experience",
  "education",
  "honors",
  "contact",
];

const SECTION_META = {
  hero: {
    id: "hero",
    label: "Home",
    title: "Home",
    headingId: "hero-heading",
    layer: "browser",
    modulePath: "../sections/Hero.jsx",
    componentName: "Hero",
  },
  about: {
    id: "about",
    label: "About",
    title: "About",
    headingId: "about-heading",
    layer: "frontend",
    modulePath: "../sections/About.jsx",
    componentName: "About",
  },
  skills: {
    id: "skills",
    label: "Skills",
    title: "Skills",
    headingId: "skills-heading",
    layer: "tooling",
    modulePath: "../sections/Skills.jsx",
    componentName: "Skills",
  },
  work: {
    id: "work",
    label: "Projects",
    title: "Projects",
    headingId: "work-heading",
    layer: "api",
    modulePath: "../sections/Projects.jsx",
    componentName: "Projects",
  },
  experience: {
    id: "experience",
    label: "Experience",
    title: "Experience",
    headingId: "experience-heading",
    layer: "database",
    modulePath: "../sections/Experience.jsx",
    componentName: "Experience",
  },
  education: {
    id: "education",
    label: "Education",
    title: "Education",
    headingId: "education-heading",
    layer: "cloud",
    modulePath: "../sections/Education.jsx",
    componentName: "Education",
  },
  honors: {
    id: "honors",
    label: "Honors",
    title: "Honors & Awards",
    headingId: "honors-heading",
    layer: "cloud",
    modulePath: "../sections/Honors.jsx",
    componentName: "Honors",
  },
  contact: {
    id: "contact",
    label: "Contact",
    title: "Get in Touch",
    headingId: "contact-heading",
    layer: "launchpad",
    modulePath: "../sections/Contact.jsx",
    componentName: "Contact",
  },
};

// Keep Hero synchronous for LCP/FCP; lazy-load below-the-fold sections and GSAP descent.
const LazySectionComponents = {
  about: lazy(() => import("../sections/About.jsx")),
  skills: lazy(() => import("../sections/Skills.jsx")),
  work: lazy(() => import("../sections/Projects.jsx")),
  experience: lazy(() => import("../sections/Experience.jsx")),
  education: lazy(() => import("../sections/Education.jsx")),
  honors: lazy(() => import("../sections/Honors.jsx")),
  contact: lazy(() => import("../sections/Contact.jsx")),
  footer: lazy(() => import("../sections/Footer.jsx")),
};

const LazyDescentStage = lazy(() => import("../descent/DescentStage.jsx"));
const LazyStackLayer = lazy(() => import("../descent/StackLayer.jsx"));

/**
 * Computes ordered visible section IDs from portfolio settings flags.
 *
 * @param {Record<string, any> | undefined} settings
 * @returns {string[]}
 */
// eslint-disable-next-line react-refresh/only-export-components
export function getVisibleSections(settings) {
  const sectionFlags = settings?.sections ?? {};
  return SECTION_IDS.filter((id) => {
    if (id === "education" && settings?.showEducation === false) {
      return false;
    }
    if (id === "honors" && settings?.showAchievements === false) {
      return false;
    }
    if (sectionFlags[id] === false) {
      return false;
    }
    return true;
  });
}

function resolveSectionComponent(id, meta, overrides) {
  if (overrides) {
    if (overrides[id]) return overrides[id];
    if (meta?.componentName && overrides[meta.componentName]) {
      return overrides[meta.componentName];
    }
  }
  if (id === "hero") return HeroSection;
  return LazySectionComponents[id] ?? null;
}

function resolveDescentComponent(name, _modulePath, overrides) {
  if (overrides?.[name]) {
    return overrides[name];
  }
  if (name === "DescentStage") return LazyDescentStage;
  if (name === "StackLayer") return LazyStackLayer;
  return null;
}

function DefaultSectionContent({ id, meta, data }) {
  if (id === "hero") {
    return (
      <div className="container py-24 md:py-32">
        <h1 id={meta.headingId} className="text-h1">
          {data?.profile?.name || "Portfolio"}
        </h1>
        {data?.profile?.title && (
          <p className="mt-3 text-h3 text-secondary">{data.profile.title}</p>
        )}
        {data?.profile?.tagline && (
          <p className="mt-2 text-body">{data.profile.tagline}</p>
        )}
      </div>
    );
  }

  return (
    <div className="container py-20">
      <h2 id={meta.headingId} className="text-h2">
        {meta.title}
      </h2>
    </div>
  );
}

/**
 * Primary one-page portfolio layout shell with skip link, semantic landmarks,
 * ordered section shells, optional descent integration, and overlay slot.
 */
export default function PortfolioShell({
  sectionComponents,
  descentComponents,
  overlay = null,
  renderOutlet = true,
  children = null,
} = {}) {
  const { data, loading, error, refetch } = usePortfolio();
  const location = useLocation();
  const [activeSection, setActiveSection] = useState("hero");
  const [mountStage, setMountStage] = useState(() =>
    sectionComponents ? 4 : 0
  );
  const smootherRef = useRef(null);
  const hasInitialDeepLink =
    typeof window !== "undefined" &&
    Boolean(window.location.hash) &&
    window.location.hash !== "#hero";
  const [descentReady, setDescentReady] = useState(() =>
    Boolean(descentComponents) || hasInitialDeepLink
  );
  const [secondarySectionsReady, setSecondarySectionsReady] = useState(() =>
    Boolean(sectionComponents) || hasInitialDeepLink
  );

  useEffect(() => {
    if (loading || !data || mountStage >= 4 || typeof window === "undefined") {
      return undefined;
    }
    const id = window.setTimeout(() => setMountStage((prev) => prev + 1), 30);
    return () => window.clearTimeout(id);
  }, [loading, data, mountStage]);

  useEffect(() => {
    if (loading || !data || secondarySectionsReady || typeof window === "undefined") {
      return undefined;
    }
    const reveal = () => setSecondarySectionsReady(true);
    const autoTimer = window.setTimeout(reveal, 80);
    window.addEventListener("scroll", reveal, { passive: true, once: true });
    window.addEventListener("wheel", reveal, { passive: true, once: true });
    window.addEventListener("touchstart", reveal, { passive: true, once: true });
    window.addEventListener("pointerdown", reveal, { passive: true, once: true });
    window.addEventListener("keydown", reveal, { passive: true, once: true });
    return () => {
      window.clearTimeout(autoTimer);
      window.removeEventListener("scroll", reveal);
      window.removeEventListener("wheel", reveal);
      window.removeEventListener("touchstart", reveal);
      window.removeEventListener("pointerdown", reveal);
      window.removeEventListener("keydown", reveal);
    };
  }, [loading, data, secondarySectionsReady]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reducedMotion) return undefined;

    let rafId = 0;
    const syncScrollVar = () => {
      rafId = 0;
      document.documentElement.style.setProperty(
        "--sy",
        `${Math.round(window.scrollY)}px`
      );
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncScrollVar);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (loading || !data || typeof window === "undefined") return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      return undefined;
    }

    let cancelled = false;
    let smoother = null;
    const wrapperEl = document.getElementById("smooth-wrapper");

    const onWrapperScroll = () => {
      if (!wrapperEl || !wrapperEl.scrollTop) return;
      const offset = wrapperEl.scrollTop;
      wrapperEl.scrollTop = 0;
      const currentY =
        smootherRef.current?.scrollTop?.() ??
        (window.scrollY ?? window.pageYOffset ?? 0);
      const nextY = currentY + offset;
      if (smootherRef.current) {
        smootherRef.current.scrollTop(nextY);
      } else {
        window.scrollTo(0, nextY);
      }
    };
    wrapperEl?.addEventListener("scroll", onWrapperScroll, { passive: true });
    wrapperEl?.addEventListener("focusin", onWrapperScroll, true);
    wrapperEl?.addEventListener("pointerdown", onWrapperScroll, true);

    Promise.all([
      import("gsap"),
      import("gsap/ScrollTrigger"),
      import("gsap/ScrollSmoother"),
    ])
      .then(([{ default: gsap }, { ScrollTrigger }, { ScrollSmoother }]) => {
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger, ScrollSmoother);
        const contentEl = document.getElementById("smooth-content");
        if (!wrapperEl || !contentEl) return;

        ScrollSmoother.get()?.kill();
        smoother = ScrollSmoother.create({
          wrapper: wrapperEl,
          content: contentEl,
          smooth: 0.55,
          speed: 1,
          smoothTouch: 0.1,
          effects: false,
          ignoreMobileResize: true,
          onFocusIn: (_self, event) => {
            const target = event?.target;
            if (!target || typeof target.getBoundingClientRect !== "function") {
              return false;
            }
            const rect = target.getBoundingClientRect();
            const vh = window.innerHeight || 800;
            if (rect.bottom > 0 && rect.top < vh) {
              return false;
            }
            return true;
          },
        });
        smootherRef.current = smoother;
        const hasHashDeepLink =
          Boolean(window.location.hash) && window.location.hash !== "#hero";
        const hasRestoreScroll =
          typeof window.history.state?.usr?.restoreScrollY === "number";
        if (!hasHashDeepLink && !hasRestoreScroll) {
          wrapperEl.scrollTop = 0;
          smoother.scrollTop(0);
          window.scrollTo(0, 0);
        }
      })
      .catch(() => {});

    const handleHashLinkClick = (event) => {
      const anchor = event.target?.closest?.('a[href^="#"]');
      if (!anchor || anchor.getAttribute("href") === "#") return;
      const activeSmoother = smootherRef.current;
      if (!activeSmoother) return;

      const targetId = anchor.getAttribute("href").slice(1);
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;

      if (targetId !== "hero") {
        setSecondarySectionsReady(true);
        setDescentReady(true);
        setMountStage(4);
      }

      event.preventDefault();
      if (window.location.hash !== `#${targetId}`) {
        window.history.pushState(null, "", `#${targetId}`);
      }
      activeSmoother.scrollTo(targetEl, true, "top top");
    };
    document.addEventListener("click", handleHashLinkClick);

    return () => {
      cancelled = true;
      wrapperEl?.removeEventListener("scroll", onWrapperScroll);
      wrapperEl?.removeEventListener("focusin", onWrapperScroll, true);
      wrapperEl?.removeEventListener("pointerdown", onWrapperScroll, true);
      document.removeEventListener("click", handleHashLinkClick);
      smoother?.kill?.();
      if (smootherRef.current === smoother) {
        smootherRef.current = null;
      }
    };
  }, [loading, data]);

  useLayoutEffect(() => {
    if (loading || !data || typeof window === "undefined") return;
    const isOverlay = Boolean(location.pathname.startsWith("/projects/"));
    const applyState = (smoother) => {
      if (!smoother) return;
      if (isOverlay) {
        const targetY =
          typeof location.state?.scrollY === "number"
            ? location.state.scrollY
            : (window.scrollY ?? window.pageYOffset ?? 0);
        if (Math.abs((smoother.scrollTop?.() ?? 0) - targetY) > 2) {
          smoother.scrollTop(targetY);
        }
        smoother.paused(true);
        return;
      }

      smoother.paused(false);
      if (typeof location.state?.restoreScrollY === "number") {
        const restoreY = location.state.restoreScrollY;
        smoother.scrollTop(restoreY);
        window.scrollTo(0, restoreY);
      }
    };

    if (smootherRef.current) {
      applyState(smootherRef.current);
      return;
    }

    import("gsap/ScrollSmoother")
      .then(({ ScrollSmoother }) => applyState(ScrollSmoother.get()))
      .catch(() => {});
  }, [loading, data, location.pathname, location.state]);

  useEffect(() => {
    if (loading || !data || mountStage < 4 || typeof window === "undefined") return;
    if (smootherRef.current) {
      smootherRef.current.refresh?.();
      return;
    }
    import("gsap/ScrollSmoother")
      .then(({ ScrollSmoother }) => {
        ScrollSmoother.get()?.refresh?.();
      })
      .catch(() => {});
  }, [loading, data, mountStage, secondarySectionsReady]);

  useEffect(() => {
    if (loading || !data || descentReady || typeof window === "undefined") {
      return undefined;
    }

    const activate = () => setDescentReady(true);
    const autoTimer = window.setTimeout(activate, 80);

    window.addEventListener("scroll", activate, { passive: true, once: true });
    window.addEventListener("wheel", activate, { passive: true, once: true });
    window.addEventListener("touchstart", activate, { passive: true, once: true });
    window.addEventListener("pointerdown", activate, { passive: true, once: true });

    return () => {
      window.clearTimeout(autoTimer);
      window.removeEventListener("scroll", activate);
      window.removeEventListener("wheel", activate);
      window.removeEventListener("touchstart", activate);
      window.removeEventListener("pointerdown", activate);
    };
  }, [loading, data, descentReady]);

  const visibleSectionIds = useMemo(
    () => getVisibleSections(data?.settings),
    [data?.settings]
  );

  const navSections = useMemo(
    () =>
      visibleSectionIds.map((id) => ({
        id,
        label: SECTION_META[id].label,
      })),
    [visibleSectionIds]
  );

  useEffect(() => {
    if (data?.profile?.name) {
      document.title = `${data.profile.name} | Portfolio`;
    }
  }, [data?.profile?.name]);

  useEffect(() => {
    if (loading || !data || !location.hash) {
      return;
    }

    const targetId = location.hash.replace(/^#/, "");
    if (!targetId) {
      return;
    }

    if (targetId !== "hero" && !secondarySectionsReady) {
      setSecondarySectionsReady(true);
      setDescentReady(true);
      setMountStage(4);
      return;
    }

    const target = document.getElementById(targetId);
    if (target) {
      const prefersReduced =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      import("gsap/ScrollSmoother")
        .then(({ ScrollSmoother }) => {
          const smoother = ScrollSmoother.get();
          if (smoother) {
            smoother.scrollTo(target, !prefersReduced, "top top");
          } else if (typeof target.scrollIntoView === "function") {
            target.scrollIntoView({
              behavior: prefersReduced ? "auto" : "smooth",
              block: "start",
            });
          }
        })
        .catch(() => {
          if (typeof target.scrollIntoView === "function") {
            target.scrollIntoView({
              behavior: prefersReduced ? "auto" : "smooth",
              block: "start",
            });
          }
        });
    }
  }, [location.hash, loading, data, secondarySectionsReady]);

  useEffect(() => {
    if (loading || !data || visibleSectionIds.length === 0) {
      return undefined;
    }

    const computeActiveSection = () => {
      if (typeof window === "undefined") return;
      const scrollTop = window.scrollY ?? window.pageYOffset ?? 0;

      // Always anchor Hero as active near top-of-page, and clear stale section hashes left over from prior jumps
      if (scrollTop <= 48) {
        setActiveSection(visibleSectionIds[0]);
        if (
          window.location.hash &&
          window.location.hash !== "#hero" &&
          typeof window.history?.replaceState === "function"
        ) {
          window.history.replaceState(
            null,
            "",
            `${window.location.pathname}${window.location.search}`
          );
        }
        return;
      }

      const anchorY = (window.innerHeight || 800) * 0.36;
      let current = visibleSectionIds[0];

      for (const id of visibleSectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= anchorY) {
          current = id;
        } else {
          break;
        }
      }

      setActiveSection(current);
    };

    computeActiveSection();

    let rafId = 0;
    const handleScrollOrResize = () => {
      if (!rafId && typeof window.requestAnimationFrame === "function") {
        rafId = window.requestAnimationFrame(() => {
          rafId = 0;
          computeActiveSection();
        });
      } else if (!rafId) {
        computeActiveSection();
      }
    };

    window.addEventListener("scroll", handleScrollOrResize, { passive: true });
    window.addEventListener("resize", handleScrollOrResize, { passive: true });

    return () => {
      if (rafId && typeof window.cancelAnimationFrame === "function") {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener("scroll", handleScrollOrResize);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [loading, data, visibleSectionIds, secondarySectionsReady, mountStage]);

  if (loading && !data) {
    return <PortfolioSkeleton />;
  }

  if (error && !data) {
    return <PortfolioErrorPanel error={error} onRetry={refetch} />;
  }

  const DescentStage = resolveDescentComponent(
    "DescentStage",
    "../descent/DescentStage.jsx",
    descentComponents
  );
  const StackLayer = resolveDescentComponent(
    "StackLayer",
    "../descent/StackLayer.jsx",
    descentComponents
  );
  const FooterComponent = resolveSectionComponent(
    "footer",
    {
      modulePath: "../sections/Footer.jsx",
      componentName: "Footer",
    },
    sectionComponents
  );

  return (
    <div
      className="relative min-h-dvh w-full overflow-x-clip"
      style={{
        backgroundColor: "var(--color-main)",
        color: "var(--color-text-primary)",
      }}
    >
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <header className="relative z-40">
        <Navbar sections={navSections} activeSection={activeSection} />
      </header>

      <MagneticCursor />

      {descentReady && DescentStage && (
        <Suspense fallback={null}>
          <DescentStage
            visibleSections={visibleSectionIds}
            data={data}
            sectionsReady={secondarySectionsReady && mountStage >= 4}
          />
        </Suspense>
      )}

      <div id="smooth-wrapper">
        <div id="smooth-content">
          <main id="main-content" tabIndex={-1} className="relative outline-none">

        {visibleSectionIds.map((id) => {
          const meta = SECTION_META[id];
          const SectionComponent = resolveSectionComponent(
            id,
            meta,
            sectionComponents
          );
          const isTallSection =
            id === "work" || id === "experience";
          const sectionClassName =
            id === "hero"
              ? "relative min-h-[100dvh] w-full overflow-x-clip scroll-mt-24"
              : id === "skills"
                ? "relative md:min-h-[105dvh] w-full overflow-x-clip scroll-mt-24"
                : isTallSection
                  ? "relative md:min-h-[92dvh] w-full overflow-x-clip scroll-mt-24"
                  : "relative w-full overflow-x-clip scroll-mt-24";

          const renderedContent = SectionComponent ? (
            <SectionComponent
              data={data}
              profile={data?.profile}
              about={data?.about}
              skills={data?.skills}
              projects={data?.projects}
              experience={data?.experience}
              education={data?.education}
              achievements={data?.achievements}
              links={data?.links}
              settings={data?.settings}
              headingId={meta.headingId}
              sectionId={id}
            />
          ) : (
            <DefaultSectionContent id={id} meta={meta} data={data} />
          );

          const isDeferredSecondary =
            id === "experience" ||
            id === "education" ||
            id === "honors";
          const stageThreshold =
            id === "hero"
              ? 0
              : id === "about" || id === "skills"
                ? 1
                : id === "work"
                  ? 2
                  : 3;
          const canRenderSection =
            mountStage >= stageThreshold &&
            (!isDeferredSecondary || secondarySectionsReady);

          return (
            <section
              key={id}
              id={id}
              aria-labelledby={meta.headingId}
              className={sectionClassName}
            >
              {descentReady && StackLayer && (
                <Suspense fallback={null}>
                  <StackLayer sectionId={id} layer={meta.layer} />
                </Suspense>
              )}
              <div className="relative z-10 w-full">
                {id === "hero" ? (
                  renderedContent
                ) : canRenderSection ? (
                  <Suspense
                    fallback={<DefaultSectionContent id={id} meta={meta} data={data} />}
                  >
                    {renderedContent}
                  </Suspense>
                ) : (
                  <DefaultSectionContent id={id} meta={meta} data={data} />
                )}
              </div>
            </section>
          );
        })}
      </main>

      <footer
        id="footer"
        className="relative w-full overflow-x-clip border-t"
        style={{
          backgroundColor: "var(--color-secondary)",
          borderColor: "var(--color-border)",
        }}
      >
        {descentReady && StackLayer && (
          <Suspense fallback={null}>
            <StackLayer sectionId="footer" layer="launchpad" />
          </Suspense>
        )}
        <div className="relative z-10 w-full">
          {FooterComponent && mountStage >= 4 ? (
            <Suspense fallback={<div className="container py-12 text-small">&copy; {new Date().getFullYear()}</div>}>
              <FooterComponent
                data={data}
                profile={data?.profile}
                links={data?.links}
                settings={data?.settings}
                embedded
              />
            </Suspense>
          ) : (
            <div className="container py-12 text-small">
              <p>
                &copy; {new Date().getFullYear()}{" "}
                {data?.profile?.name || "Portfolio"}
              </p>
            </div>
          )}
        </div>
      </footer>
        </div>
      </div>

      <PortfolioRevalidateNotice />
      {overlay}
      {children}
      {renderOutlet ? <Outlet /> : null}
    </div>
  );
}
