import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { CodeXml, Menu, Moon, Sun, X } from "lucide-react";
import { cn } from "@/utils/helpers";
import { useTheme } from "@/theme/ThemeProvider";
import { usePortfolio } from "@/app/PortfolioContext";

const DEFAULT_NAV_SECTIONS = [
  { id: "hero", label: "Home" },
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "work", label: "Projects" },
  { id: "experience", label: "Experience" },
  { id: "education", label: "Education" },
  { id: "honors", label: "Honors" },
  { id: "contact", label: "Contact" },
];

const DEFAULT_LABELS = Object.fromEntries(
  DEFAULT_NAV_SECTIONS.map((item) => [item.id, item.label])
);

function useOptionalPortfolio() {
  try {
    return usePortfolio();
  } catch {
    return null;
  }
}

function useOptionalTheme() {
  try {
    return useTheme();
  } catch {
    return null;
  }
}

function scrollToTargetId(id) {
  const element = document.getElementById(id);
  if (element && typeof element.scrollIntoView === "function") {
    const prefersReduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "start",
    });
  }
}

/**
 * Primary navigation bar with cross-route `/#<sectionId>` scrolling,
 * accessible mobile drawer, theme toggle, and V3 60/30/10 tokens.
 */
const Navbar = ({ sections, activeSection }) => {
  const portfolio = useOptionalPortfolio();
  const theme = useOptionalTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileToggleRef = useRef(null);

  const mode = theme?.mode ?? "dark";
  const toggleMode = theme?.toggleMode;
  const settings = portfolio?.data?.settings;
  const brandName = portfolio?.data?.profile?.name || "Portfolio";

  const resolvedSections = useMemo(() => {
    if (Array.isArray(sections) && sections.length > 0) {
      return sections.map((item) =>
        typeof item === "string"
          ? { id: item, label: DEFAULT_LABELS[item] ?? item }
          : item
      );
    }

    const sectionFlags = settings?.sections ?? {};
    return DEFAULT_NAV_SECTIONS.filter(({ id }) => {
      if (id === "education" && settings?.showEducation === false) return false;
      if (id === "honors" && settings?.showAchievements === false) return false;
      if (sectionFlags[id] === false) return false;
      return true;
    });
  }, [sections, settings]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        mobileToggleRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const handleNavigateToSection = useCallback(
    (sectionId) => {
      setMobileMenuOpen(false);
      if (location.pathname === "/") {
        scrollToTargetId(sectionId);
        navigate(`/#${sectionId}`, { replace: true });
      } else {
        navigate(`/#${sectionId}`);
      }
    },
    [location.pathname, navigate]
  );

  return (
    <nav
      aria-label="Primary navigation"
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        scrolled ? "py-3" : "py-4"
      )}
    >
      <div className="container">
        <div
          className={cn(
            "flex items-center justify-between gap-3 px-4 sm:px-6 py-2 transition-all duration-300",
            scrolled
              ? "mx-auto max-w-5xl rounded-full border shadow-lg backdrop-blur-xl"
              : "mx-auto max-w-full rounded-2xl border border-transparent"
          )}
          style={
            scrolled
              ? {
                  backgroundColor:
                    "color-mix(in srgb, var(--color-secondary) 85%, transparent)",
                  borderColor: "var(--color-border)",
                }
              : undefined
          }
        >
          <a
            href="/#hero"
            onClick={(event) => {
              event.preventDefault();
              handleNavigateToSection("hero");
            }}
            className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2.5 rounded-full px-2 font-semibold transition-colors"
            style={{ color: "var(--color-text-primary)" }}
          >
            <span
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
              style={{
                backgroundColor: "var(--color-accent)",
                color: "var(--color-on-accent)",
              }}
            >
              <CodeXml size={20} aria-hidden="true" />
            </span>
            <span className="hidden sm:inline font-display tracking-tight text-base">
              {brandName}
            </span>
          </a>

          <div className="hidden md:flex items-center gap-1 lg:gap-2">
            {resolvedSections.map((section) => {
              const isActive = activeSection === section.id;
              return (
                <a
                  key={section.id}
                  href={`/#${section.id}`}
                  onClick={(event) => {
                    event.preventDefault();
                    handleNavigateToSection(section.id);
                  }}
                  aria-current={isActive ? "location" : undefined}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-2.5 lg:px-3 py-2 text-xs lg:text-sm font-medium transition-colors"
                  style={
                    isActive
                      ? {
                          backgroundColor: "var(--color-accent)",
                          color: "var(--color-on-accent)",
                        }
                      : {
                          color: "var(--color-text-secondary)",
                        }
                  }
                >
                  {section.label}
                </a>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleMode?.()}
              aria-label={
                mode === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
              aria-pressed={mode === "dark"}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border transition-colors"
              style={{
                backgroundColor: "var(--color-secondary)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            >
              {mode === "dark" ? (
                <Sun size={18} aria-hidden="true" />
              ) : (
                <Moon size={18} aria-hidden="true" />
              )}
            </button>

            <button
              ref={mobileToggleRef}
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              className="md:hidden inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border transition-colors"
              style={{
                backgroundColor: "var(--color-secondary)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            >
              {mobileMenuOpen ? (
                <X size={20} aria-hidden="true" />
              ) : (
                <Menu size={20} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          className="fixed inset-0 z-50 md:hidden flex justify-end backdrop-blur-sm"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.55)" }}
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="flex h-full w-72 max-w-[85vw] flex-col border-l p-6 shadow-2xl"
            style={{
              backgroundColor: "var(--color-main)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-primary)",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <span className="font-display text-lg">Menu</span>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  mobileToggleRef.current?.focus();
                }}
                aria-label="Close navigation menu"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border transition-colors"
                style={{
                  backgroundColor: "var(--color-secondary)",
                  borderColor: "var(--color-border)",
                  color: "var(--color-text-primary)",
                }}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-2 overflow-y-auto">
              {resolvedSections.map((section) => {
                const isActive = activeSection === section.id;
                return (
                  <a
                    key={section.id}
                    href={`/#${section.id}`}
                    onClick={(event) => {
                      event.preventDefault();
                      handleNavigateToSection(section.id);
                    }}
                    aria-current={isActive ? "location" : undefined}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-xl px-4 py-2.5 text-base font-medium transition-colors"
                    style={
                      isActive
                        ? {
                            backgroundColor: "var(--color-accent)",
                            color: "var(--color-on-accent)",
                          }
                        : {
                            backgroundColor: "var(--color-secondary)",
                            color: "var(--color-text-primary)",
                          }
                    }
                  >
                    {section.label}
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
