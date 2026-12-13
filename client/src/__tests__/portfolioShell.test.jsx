import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "../theme/ThemeProvider";
import { THEME_PRESETS } from "../theme/presets";
import { PortfolioProvider } from "../app/PortfolioContext";
import PortfolioShell, {
  SECTION_IDS,
  getVisibleSections,
} from "../app/PortfolioShell";
import Navbar from "../components/portfolio/Navbar";

function makePortfolioPayload(overrides = {}) {
  return {
    profile: {
      name: "Sriram",
      title: "Full Stack Developer",
      tagline: "I build MERN apps and AI-assisted tools.",
      email: "sriram@example.com",
    },
    about: {
      summary: "Building scalable web apps.",
      languages: ["English"],
      professional_skills: ["Problem Solving"],
    },
    links: {
      website_1: "https://example.com",
      website_2: "https://example.org",
    },
    skills: {
      Frontend: [{ name: "React", enabled: true }],
    },
    projects: [
      {
        id: "proj-1",
        name: "Portfolio V3",
        summary: "Interactive scroll portfolio",
        description: "Full description",
        technologies: ["React"],
        featured: true,
        sortOrder: 0,
        enabled: true,
      },
    ],
    experience: [
      {
        id: "exp-1",
        role: "Software Engineer",
        company: "Acme",
        period: "Jan 2024 - Present",
        enabled: true,
      },
    ],
    education: [
      {
        id: "edu-1",
        degree: "B.Tech",
        institution: "State University",
        period: "2019 - 2023",
        enabled: true,
      },
    ],
    achievements: [
      {
        id: "ach-1",
        name: "Cloud Cert",
        issuer: "CloudOrg",
        date: "2024",
        type: "certification",
        enabled: true,
      },
    ],
    settings: {
      showEducation: true,
      showAchievements: true,
      sections: {
        hero: true,
        about: true,
        skills: true,
        work: true,
        experience: true,
        education: true,
        honors: true,
        contact: true,
      },
    },
    themeV3: {
      preset: "midnight-cyan",
      light: { ...THEME_PRESETS["midnight-cyan"].light },
      dark: { ...THEME_PRESETS["midnight-cyan"].dark },
    },
    ...overrides,
  };
}

function mockFetchOnce(payload, { ok = true, status = 200 } = {}) {
  return vi.fn().mockResolvedValue({
    ok,
    status,
    json: async () => payload,
  });
}

function createDeferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function LocationDisplay() {
  const location = useLocation();
  return (
    <div data-testid="location-display">
      {location.pathname}
      {location.hash}
    </div>
  );
}

function renderShell(
  {
    initialEntries = ["/"],
    sectionComponents,
    descentComponents,
    overlay,
  } = {}
) {
  return render(
    <ThemeProvider initialMode="dark">
      <PortfolioProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route
              path="/"
              element={
                <PortfolioShell
                  sectionComponents={sectionComponents}
                  descentComponents={descentComponents}
                  overlay={overlay}
                />
              }
            />
            <Route
              path="/projects/:id"
              element={
                <PortfolioShell
                  sectionComponents={sectionComponents}
                  descentComponents={descentComponents}
                  overlay={overlay}
                />
              }
            >
              <Route
                index
                element={
                  <div role="dialog" aria-label="Nested Project Overlay">
                    Nested Overlay
                  </div>
                }
              />
            </Route>
          </Routes>
          <LocationDisplay />
        </MemoryRouter>
      </PortfolioProvider>
    </ThemeProvider>
  );
}

describe("SH-04: PortfolioShell & Navbar", () => {
  const originalFetch = globalThis.fetch;
  const originalScrollIntoView = Element.prototype.scrollIntoView;

  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    document.documentElement.removeAttribute("style");
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    Element.prototype.scrollIntoView = originalScrollIntoView;
    vi.restoreAllMocks();
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    document.documentElement.removeAttribute("style");
  });

  describe("SECTION_IDS and getVisibleSections", () => {
    it("exports canonical SECTION_IDS in exact order", () => {
      expect(SECTION_IDS).toEqual([
        "hero",
        "about",
        "skills",
        "work",
        "experience",
        "education",
        "honors",
        "contact",
      ]);
    });

    it("filters sections according to showEducation, showAchievements, and settings.sections", () => {
      expect(getVisibleSections()).toEqual(SECTION_IDS);
      expect(getVisibleSections({ showEducation: false })).not.toContain(
        "education"
      );
      expect(getVisibleSections({ showAchievements: false })).not.toContain(
        "honors"
      );
      expect(
        getVisibleSections({
          sections: { about: false, work: false, contact: false },
        })
      ).toEqual(["hero", "skills", "experience", "education", "honors"]);
    });
  });

  describe("Loading and Error states", () => {
    it("renders PortfolioSkeleton with role=status while loading", async () => {
      const deferred = createDeferred();
      globalThis.fetch = vi.fn().mockReturnValue(deferred.promise);

      renderShell();

      expect(screen.getByRole("status")).toBeInTheDocument();
      expect(screen.queryByRole("main")).not.toBeInTheDocument();

      deferred.resolve({
        ok: true,
        status: 200,
        json: async () => makePortfolioPayload(),
      });

      await waitFor(() => {
        expect(screen.getByRole("main")).toBeInTheDocument();
      });
    });

    it("renders PortfolioErrorPanel and retries via refetch() on click", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          json: async () => ({ error: "Server error" }),
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => makePortfolioPayload(),
        });
      globalThis.fetch = fetchMock;

      renderShell();

      const retryButton = await screen.findByRole("button", { name: /retry/i });
      expect(screen.getByRole("alert")).toBeInTheDocument();

      fireEvent.click(retryButton);

      await waitFor(() => {
        expect(screen.getByRole("main")).toBeInTheDocument();
      });
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
  });

  describe("Semantic landmarks, skip link, and section ordering", () => {
    it("places Skip to content link as the first interactive element and exposes header/nav, main, and footer", async () => {
      globalThis.fetch = mockFetchOnce(makePortfolioPayload());

      const { container } = renderShell();

      const main = await screen.findByRole("main");
      expect(main).toHaveAttribute("id", "main-content");
      expect(main).toHaveAttribute("tabindex", "-1");

      const skipLink = screen.getByRole("link", { name: /skip to content/i });
      expect(skipLink).toHaveAttribute("href", "#main-content");
      expect(skipLink).toHaveClass("skip-link");

      const firstInteractive = container.querySelector(
        "a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1'])"
      );
      expect(firstInteractive).toBe(skipLink);

      const headers = container.querySelectorAll("header");
      expect(headers).toHaveLength(1);
      const nav = headers[0].querySelector(
        'nav[aria-label="Primary navigation"]'
      );
      expect(nav).toBeInTheDocument();

      const footers = container.querySelectorAll("footer");
      expect(footers).toHaveLength(1);
      expect(footers[0]).toHaveAttribute("id", "footer");
      expect(main.contains(footers[0])).toBe(false);
    });

    it("mounts all 8 section shells inside <main> in exact order followed by <footer id='footer'>", async () => {
      globalThis.fetch = mockFetchOnce(makePortfolioPayload());

      const { container } = renderShell();

      const main = await screen.findByRole("main");
      const sections = Array.from(main.querySelectorAll(":scope > section"));
      expect(sections.map((el) => el.id)).toEqual([
        "hero",
        "about",
        "skills",
        "work",
        "experience",
        "education",
        "honors",
        "contact",
      ]);

      sections.forEach((section) => {
        expect(section).toHaveAttribute("aria-labelledby");
        expect(section.className).toContain("overflow-x-clip");
        expect(section.className).toContain("scroll-mt-24");
      });
      expect(sections[0].className).toContain("min-h-[100dvh]");

      const footer = container.querySelector("footer#footer");
      expect(footer).toBeInTheDocument();
      expect(
        Boolean(
          main.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING
        )
      ).toBe(true);
    });

    it("omits #education when settings.showEducation is false", async () => {
      globalThis.fetch = mockFetchOnce(
        makePortfolioPayload({
          settings: { showEducation: false, showAchievements: true },
        })
      );

      const { container } = renderShell();
      await screen.findByRole("main");

      expect(container.querySelector("#education")).not.toBeInTheDocument();
      expect(container.querySelector("#honors")).toBeInTheDocument();
    });

    it("omits #honors when settings.showAchievements is false", async () => {
      globalThis.fetch = mockFetchOnce(
        makePortfolioPayload({
          settings: { showEducation: true, showAchievements: false },
        })
      );

      const { container } = renderShell();
      await screen.findByRole("main");

      expect(container.querySelector("#honors")).not.toBeInTheDocument();
      expect(container.querySelector("#education")).toBeInTheDocument();
    });

    it("omits any section where settings.sections[id] is false", async () => {
      globalThis.fetch = mockFetchOnce(
        makePortfolioPayload({
          settings: {
            showEducation: true,
            showAchievements: true,
            sections: {
              skills: false,
              work: false,
              experience: false,
            },
          },
        })
      );

      const { container } = renderShell();
      const main = await screen.findByRole("main");

      const sections = Array.from(main.querySelectorAll(":scope > section"));
      expect(sections.map((el) => el.id)).toEqual([
        "hero",
        "about",
        "education",
        "honors",
        "contact",
      ]);
      expect(container.querySelector("#skills")).not.toBeInTheDocument();
      expect(container.querySelector("#work")).not.toBeInTheDocument();
      expect(container.querySelector("#experience")).not.toBeInTheDocument();
    });

    it("supports sectionComponents and descentComponents overrides plus /projects/:id overlay slot", async () => {
      globalThis.fetch = mockFetchOnce(makePortfolioPayload());

      const MockHero = ({ profile }) => (
        <h1 id="hero-heading" data-testid="custom-hero">
          {profile?.name}
        </h1>
      );
      const MockFooter = ({ profile }) => (
        <div data-testid="custom-footer">{profile?.name} Footer</div>
      );
      const MockDescentStage = ({ visibleSections }) => (
        <div data-testid="descent-stage">{visibleSections.join(",")}</div>
      );
      const MockStackLayer = ({ sectionId }) => (
        <div data-testid={`stack-layer-${sectionId}`} aria-hidden="true" />
      );

      renderShell({
        initialEntries: ["/projects/proj-1"],
        sectionComponents: {
          hero: MockHero,
          footer: MockFooter,
        },
        descentComponents: {
          DescentStage: MockDescentStage,
          StackLayer: MockStackLayer,
        },
      });

      expect(await screen.findByTestId("custom-hero")).toHaveTextContent(
        "Sriram"
      );
      expect(screen.getByTestId("custom-footer")).toHaveTextContent(
        "Sriram Footer"
      );
      expect(screen.getByTestId("descent-stage")).toHaveTextContent(
        "hero,about,skills,work,experience,education,honors,contact"
      );
      expect(screen.getByTestId("stack-layer-hero")).toBeInTheDocument();
      expect(screen.getByTestId("stack-layer-footer")).toBeInTheDocument();
      expect(
        screen.getByRole("dialog", { name: /nested project overlay/i })
      ).toBeInTheDocument();
    });
  });

  describe("Navbar cross-route navigation, mobile menu, and theme toggle", () => {
    it("navigates from /projects to /#<sectionId> and scrolls smoothly to the target section", async () => {
      globalThis.fetch = mockFetchOnce(makePortfolioPayload());
      const scrollIntoViewMock = vi.fn();
      Element.prototype.scrollIntoView = scrollIntoViewMock;

      render(
        <ThemeProvider initialMode="dark">
          <PortfolioProvider>
            <MemoryRouter initialEntries={["/projects"]}>
              <Routes>
                <Route path="/" element={<PortfolioShell />} />
                <Route
                  path="/projects"
                  element={
                    <div>
                      <header>
                        <Navbar />
                      </header>
                      <main id="main-content" tabIndex={-1}>
                        Projects Grid
                      </main>
                    </div>
                  }
                />
              </Routes>
              <LocationDisplay />
            </MemoryRouter>
          </PortfolioProvider>
        </ThemeProvider>
      );

      await screen.findByText("Projects Grid");
      const skillsLink = screen.getByRole("link", { name: /^skills$/i });
      fireEvent.click(skillsLink);

      await waitFor(() => {
        expect(screen.getByTestId("location-display")).toHaveTextContent(
          "/#skills"
        );
      });

      await waitFor(() => {
        expect(document.getElementById("skills")).toBeInTheDocument();
        expect(scrollIntoViewMock).toHaveBeenCalledWith(
          expect.objectContaining({ behavior: "smooth" })
        );
      });
    });

    it("provides an accessible mobile menu toggle with aria-expanded and >=44x44 touch target", async () => {
      globalThis.fetch = mockFetchOnce(makePortfolioPayload());

      render(
        <ThemeProvider initialMode="dark">
          <PortfolioProvider>
            <MemoryRouter initialEntries={["/"]}>
              <Navbar />
            </MemoryRouter>
          </PortfolioProvider>
        </ThemeProvider>
      );

      const toggleBtn = await screen.findByRole("button", {
        name: /navigation menu/i,
      });
      expect(toggleBtn).toHaveAttribute("aria-expanded", "false");
      expect(toggleBtn.className).toMatch(/min-h-\[44px\]/);
      expect(toggleBtn.className).toMatch(/min-w-\[44px\]/);

      fireEvent.click(toggleBtn);
      expect(toggleBtn).toHaveAttribute("aria-expanded", "true");
      expect(
        screen.getByRole("button", { name: /close navigation menu/i })
      ).toBeInTheDocument();
    });

    it("includes an accessible theme toggle button with >=44x44 touch target that switches light/dark mode", async () => {
      globalThis.fetch = mockFetchOnce(makePortfolioPayload());

      render(
        <ThemeProvider initialMode="dark">
          <PortfolioProvider>
            <MemoryRouter initialEntries={["/"]}>
              <Navbar />
            </MemoryRouter>
          </PortfolioProvider>
        </ThemeProvider>
      );

      const themeBtn = await screen.findByRole("button", {
        name: /switch to light mode/i,
      });
      expect(themeBtn.className).toMatch(/min-h-\[44px\]/);
      expect(themeBtn.className).toMatch(/min-w-\[44px\]/);
      expect(document.documentElement.dataset.theme).toBe("dark");

      fireEvent.click(themeBtn);

      expect(document.documentElement.dataset.theme).toBe("light");
      expect(
        screen.getByRole("button", { name: /switch to dark mode/i })
      ).toBeInTheDocument();
    });
  });
});
