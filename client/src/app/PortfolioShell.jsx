import { useEffect, useMemo, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "@/components/portfolio/Navbar";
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

// eslint-disable-next-line react-refresh/only-export-components
export const SECTION_META = {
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

const sectionModules = import.meta.glob(
  "../sections/{Hero,About,Skills,Projects,Experience,Education,Honors,Contact,Footer}.jsx",
  { eager: true }
);

const descentModules = import.meta.glob(
  "../descent/{DescentStage,StackLayer}.jsx",
  { eager: true }
);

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
  const mod = meta?.modulePath ? sectionModules[meta.modulePath] : null;
  if (!mod) return null;
  return mod.default ?? (meta?.componentName ? mod[meta.componentName] : null) ?? null;
}

function resolveDescentComponent(name, modulePath, overrides) {
  if (overrides?.[name]) {
    return overrides[name];
  }
  const mod = descentModules[modulePath];
  if (!mod) return null;
  return mod.default ?? mod[name] ?? null;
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
  children = null,
} = {}) {
  const { data, loading, error, refetch } = usePortfolio();
  const location = useLocation();
  const [activeSection, setActiveSection] = useState("hero");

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

    const target = document.getElementById(targetId);
    if (target && typeof target.scrollIntoView === "function") {
      const prefersReduced =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        block: "start",
      });
    }
  }, [location.hash, loading, data]);

  useEffect(() => {
    if (loading || !data || visibleSectionIds.length === 0) {
      return undefined;
    }

    setActiveSection((prev) =>
      visibleSectionIds.includes(prev) ? prev : visibleSectionIds[0]
    );

    if (typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-35% 0px -50% 0px", threshold: [0, 0.25, 0.5] }
    );

    visibleSectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, [loading, data, visibleSectionIds]);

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

      <main id="main-content" tabIndex={-1} className="relative outline-none">
        {DescentStage && (
          <DescentStage visibleSections={visibleSectionIds} data={data} />
        )}

        {visibleSectionIds.map((id) => {
          const meta = SECTION_META[id];
          const SectionComponent = resolveSectionComponent(
            id,
            meta,
            sectionComponents
          );
          const isLaunchpad = id === "contact";
          const sectionClassName = isLaunchpad
            ? "relative min-h-[100dvh] w-full overflow-x-clip scroll-mt-24"
            : "relative min-h-[100dvh] md:min-h-[150dvh] w-full overflow-x-clip scroll-mt-24";

          return (
            <section
              key={id}
              id={id}
              aria-labelledby={meta.headingId}
              className={sectionClassName}
            >
              {StackLayer && <StackLayer sectionId={id} layer={meta.layer} />}
              <div className="relative z-10 w-full">
                {SectionComponent ? (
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
                )}
              </div>
            </section>
          );
        })}
      </main>

      <footer
        id="footer"
        className="relative min-h-[50dvh] w-full overflow-x-clip border-t"
        style={{
          backgroundColor: "var(--color-secondary)",
          borderColor: "var(--color-border)",
        }}
      >
        {StackLayer && <StackLayer sectionId="footer" layer="launchpad" />}
        <div className="relative z-10 w-full">
          {FooterComponent ? (
            <FooterComponent
              data={data}
              profile={data?.profile}
              links={data?.links}
              settings={data?.settings}
              embedded
            />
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

      <PortfolioRevalidateNotice />
      {overlay}
      {children}
      <Outlet />
    </div>
  );
}
