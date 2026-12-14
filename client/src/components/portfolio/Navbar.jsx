import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, CodeXml, Menu, Moon, Sun, Volume2, VolumeX, X } from "lucide-react";
import { cn } from "@/utils/helpers";
import { useTheme } from "@/theme/ThemeProvider";
import { usePortfolio } from "@/app/PortfolioContext";
import {
  isSoundEnabled,
  playTick,
  playWhoosh,
  subscribeSound,
  toggleSound,
} from "@/interactions/soundEngine";

const DEFAULT_NAV_SECTIONS = [
  { id: "hero", label: "Home" },
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "work", label: "Work" },
  { id: "experience", label: "Experience" },
  { id: "education", label: "Education" },
  { id: "honors", label: "Honors" },
  { id: "contact", label: "Contact" },
];

const DEFAULT_LABELS = Object.fromEntries(
  DEFAULT_NAV_SECTIONS.map((item) => [item.id, item.label])
);
const PRIMARY_PILL_IDS = new Set(["about", "skills", "work", "contact"]);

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
 * Floating centered sky-glass pill navigation bar inspired by editorial Awwwards
 * hero compositions, synced with section scroll tracking, SFX mute, and theme mode.
 */
const Navbar = ({ sections, activeSection }) => {
  const portfolio = useOptionalPortfolio();
  const theme = useOptionalTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const mobileToggleRef = useRef(null);
  const moreMenuRef = useRef(null);

  useEffect(() => subscribeSound(setSoundOn), []);

  useEffect(() => {
    if (!moreMenuOpen) return undefined;
    const handleOutside = (event) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target)) {
        setMoreMenuOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === "Escape") setMoreMenuOpen(false);
    };
    window.addEventListener("pointerdown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      window.removeEventListener("pointerdown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [moreMenuOpen]);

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
    if (typeof window === "undefined") return undefined;
    let rafId = 0;
    const syncScroll = () => {
      rafId = 0;
      const y = window.scrollY;
      setScrolled(y > 24);
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(
        maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0
      );
    };
    const handleScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncScroll);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        mobileToggleRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const primaryDesktopSections = useMemo(
    () => resolvedSections.filter((s) => PRIMARY_PILL_IDS.has(s.id)),
    [resolvedSections]
  );
  const secondaryDesktopSections = useMemo(
    () =>
      resolvedSections.filter(
        (s) => s.id !== "hero" && !PRIMARY_PILL_IDS.has(s.id)
      ),
    [resolvedSections]
  );
  const isSecondaryActive = secondaryDesktopSections.some(
    (s) => s.id === activeSection
  );

  const handleNavigateToSection = useCallback(
    (sectionId) => {
      setMobileMenuOpen(false);
      setMoreMenuOpen(false);
      playTick(980);
      if (location.pathname === "/") {
        if (sectionId === "hero" && typeof window !== "undefined") {
          const prefersReduced =
            typeof window.matchMedia === "function" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          window.scrollTo({
            top: 0,
            behavior: prefersReduced ? "auto" : "smooth",
          });
          navigate("/", { replace: true });
          return;
        }
        scrollToTargetId(sectionId);
        navigate(`/#${sectionId}`, { replace: true });
      } else {
        navigate(sectionId === "hero" ? "/" : `/#${sectionId}`);
      }
    },
    [location.pathname, navigate]
  );

  return (
    <nav
      aria-label="Primary navigation"
      className={cn(
        "fixed top-0 left-0 right-0 z-50 pointer-events-none transition-all duration-300",
        scrolled ? "pt-2.5" : "pt-3.5 sm:pt-4"
      )}
    >
      <div className="container flex flex-col items-center">
        <div
          className="pointer-events-auto relative flex w-fit max-w-[95vw] items-center justify-between gap-1.5 sm:gap-2 rounded-full border px-2 sm:px-3 py-1 backdrop-blur-xl transition-all duration-300"
          style={{
            backgroundColor:
              mode === "dark"
                ? "color-mix(in srgb, var(--color-secondary) 80%, transparent)"
                : "color-mix(in srgb, #FFFFFF 78%, var(--color-secondary) 22%)",
            borderColor: scrolled
              ? "color-mix(in srgb, var(--color-accent) 36%, var(--color-border))"
              : "color-mix(in srgb, var(--color-border) 82%, transparent)",
            boxShadow: scrolled
              ? "0 18px 44px -18px rgba(0, 0, 0, 0.34)"
              : "0 10px 30px -16px rgba(15, 23, 42, 0.16)",
          }}
        >
          <div className="flex items-center gap-1.5">
            <a
              href="/#hero"
              aria-label={`${brandName} — Back to top`}
              aria-current={activeSection === "hero" ? "location" : undefined}
              onClick={(event) => {
                event.preventDefault();
                handleNavigateToSection("hero");
              }}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full px-1.5 font-semibold transition-transform hover:scale-[1.03]"
              style={{ color: "var(--color-text-primary)" }}
            >
              <span
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full shadow-sm"
                style={{
                  backgroundColor: "var(--color-accent)",
                  color: "var(--color-on-accent)",
                }}
              >
                <CodeXml size={16} aria-hidden="true" />
              </span>
              <span className="sm:hidden font-display tracking-tight text-xs pr-1">
                {brandName}
              </span>
            </a>

            <span
              aria-hidden="true"
              className="hidden md:inline-block h-4 w-px"
              style={{ backgroundColor: "var(--color-border)" }}
            />
          </div>

          <div className="hidden md:flex items-center gap-0.5">
            {primaryDesktopSections.map((section) => {
              const isActive = activeSection === section.id;
              return (
                <a
                  key={section.id}
                  href={`/#${section.id}`}
                  onClick={(event) => {
                    event.preventDefault();
                    handleNavigateToSection(section.id);
                  }}
                  onMouseEnter={() => playTick(1080)}
                  aria-current={isActive ? "location" : undefined}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-3 py-1.5 text-xs font-medium transition-all"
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

            {secondaryDesktopSections.length > 0 && (
              <div ref={moreMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    playTick(1020);
                    setMoreMenuOpen((prev) => !prev);
                  }}
                  aria-expanded={moreMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-all"
                  style={
                    isSecondaryActive
                      ? {
                          backgroundColor: "var(--color-accent)",
                          color: "var(--color-on-accent)",
                        }
                      : {
                          color: "var(--color-text-secondary)",
                        }
                  }
                >
                  <span>More</span>
                  <ChevronDown
                    size={13}
                    aria-hidden="true"
                    className={cn(
                      "transition-transform duration-200",
                      moreMenuOpen && "rotate-180"
                    )}
                  />
                </button>

                {moreMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full mt-2 flex min-w-[164px] flex-col gap-1 rounded-2xl border p-1.5 shadow-xl backdrop-blur-xl"
                    style={{
                      backgroundColor:
                        mode === "dark"
                          ? "color-mix(in srgb, var(--color-secondary) 94%, transparent)"
                          : "color-mix(in srgb, #FFFFFF 94%, var(--color-secondary) 6%)",
                      borderColor: "var(--color-border)",
                    }}
                  >
                    {secondaryDesktopSections.map((section) => {
                      const isActive = activeSection === section.id;
                      return (
                        <a
                          key={section.id}
                          role="menuitem"
                          href={`/#${section.id}`}
                          onClick={(event) => {
                            event.preventDefault();
                            handleNavigateToSection(section.id);
                          }}
                          aria-current={isActive ? "location" : undefined}
                          className="inline-flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2 text-xs font-medium transition-colors"
                          style={
                            isActive
                              ? {
                                  backgroundColor: "var(--color-accent)",
                                  color: "var(--color-on-accent)",
                                }
                              : {
                                  color: "var(--color-text-primary)",
                                }
                          }
                        >
                          <span>{section.label}</span>
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          <span
            aria-hidden="true"
            className="hidden md:inline-block h-4 w-px"
            style={{ backgroundColor: "var(--color-border)" }}
          />

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleSound()}
              onMouseEnter={() => playTick(1180)}
              aria-label={
                soundOn
                  ? "Mute interface sound effects"
                  : "Enable interface sound effects"
              }
              aria-pressed={soundOn}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full border px-2.5 transition-colors"
              style={{
                backgroundColor: "var(--color-main)",
                borderColor: soundOn
                  ? "color-mix(in srgb, var(--color-accent) 45%, var(--color-border))"
                  : "var(--color-border)",
                color: soundOn ? "var(--color-accent)" : "var(--color-text-muted)",
              }}
            >
              {soundOn ? (
                <>
                  <Volume2 size={15} aria-hidden="true" />
                  <span
                    aria-hidden="true"
                    className="hidden sm:inline-flex h-3 items-end gap-0.5"
                  >
                    <span className="sfx-bar w-0.5 h-3 rounded-full bg-current" />
                    <span className="sfx-bar w-0.5 h-2 rounded-full bg-current" />
                    <span className="sfx-bar w-0.5 h-3 rounded-full bg-current" />
                  </span>
                </>
              ) : (
                <VolumeX size={15} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playWhoosh(mode === "dark" ? "open" : "close");
                toggleMode?.();
              }}
              aria-label={
                mode === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
              aria-pressed={mode === "dark"}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border transition-colors"
              style={{
                backgroundColor: "var(--color-main)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            >
              {mode === "dark" ? (
                <Sun size={17} aria-hidden="true" />
              ) : (
                <Moon size={17} aria-hidden="true" />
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
                backgroundColor: "var(--color-main)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            >
              {mobileMenuOpen ? (
                <X size={19} aria-hidden="true" />
              ) : (
                <Menu size={19} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="mt-1 h-[2px] w-48 sm:w-64 overflow-hidden rounded-full opacity-75"
          style={{
            backgroundColor: "color-mix(in srgb, var(--color-border) 35%, transparent)",
          }}
        >
          <div
            className="h-full origin-left transition-transform duration-150 ease-out"
            style={{
              backgroundColor: "var(--color-accent)",
              transform: `scaleX(${scrollProgress})`,
            }}
          />
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          className="pointer-events-auto fixed inset-0 z-50 md:hidden flex justify-end backdrop-blur-sm"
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
