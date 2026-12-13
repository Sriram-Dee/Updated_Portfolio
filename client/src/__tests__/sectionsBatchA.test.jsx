import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "../theme/ThemeProvider";
import { THEME_PRESETS } from "../theme/presets";
import { PortfolioProvider } from "../app/PortfolioContext";
import About from "../sections/About";
import Skills from "../sections/Skills";
import { getSkillIcon } from "../sections/shared/skillIcons";
import Projects from "../sections/Projects";
import ProjectOverlay from "../sections/ProjectOverlay";
import ProjectsGrid from "../sections/ProjectsGrid";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function makePortfolioPayload(overrides = {}) {
  return {
    profile: {
      name: "Sriram R",
      title: "Junior Fullstack Developer",
      tagline: "I build MERN apps and AI-assisted tools.",
      email: "sriram@example.com",
      summary: "Fallback profile summary.",
      github: "https://github.com/Sriram-Dee",
      linkedin: "https://www.linkedin.com/in/sriram-r",
    },
    about: {
      summary:
        "Architecting scalable MERN apps.\n• Built real-time dashboards\n• Engineered AI workflows",
      languages: ["Tamil", "English"],
      professional_skills: [
        "Full-Stack Application Development",
        "Analytical Thinking & Problem Solving",
      ],
    },
    skills: {
      Frontend: [
        { name: "React.js", enabled: true },
        { name: "Three.js", enabled: false },
        "Tailwind CSS",
      ],
      Backend: [
        { name: "Node.js", enabled: true },
        { name: "MongoDB", enabled: true },
      ],
      DevOps: [{ name: "Docker", enabled: true }],
      "AI Engineering": [{ name: "Model Context Protocol (MCP)", enabled: true }],
      Tools: [{ name: "Git/GitHub", enabled: true }],
      "Legacy Empty": [{ name: "Flash", enabled: false }],
      "Custom Cloud": [{ name: "Cloudflare Workers", enabled: true }],
    },
    projects: [
      {
        id: "proj-disabled",
        name: "Disabled App",
        summary: "Should never appear",
        description: "Hidden",
        technologies: ["React"],
        period: "2023",
        images: [],
        featured: true,
        sortOrder: 0,
        enabled: false,
      },
      {
        id: "proj-feat-2",
        name: "Draco Fitness",
        title: "Legacy Wrong Title",
        summary: "AI-native fitness tracking platform.",
        description:
          "Fitness platform.\n• Real-time charts\n• <script>alert('xss')</script>",
        technologies: ["React.js", "Tailwind CSS", "MCP"],
        period: "Feb 2026",
        images: [
          "https://res.cloudinary.com/demo/image/upload/v1/portfolio/draco-1.jpg",
          "https://res.cloudinary.com/demo/image/upload/v1/portfolio/draco-2.jpg",
        ],
        demoUrl: "https://Sriram-Dee.github.io/draco-fitness-app/",
        github: "https://github.com/Sriram-Dee/draco-fitness-app",
        featured: true,
        sortOrder: 2,
        enabled: true,
      },
      {
        id: "proj-backfill-low",
        name: "HappiQuick",
        summary: "",
        description:
          "Real-time venue booking platform with 10-minute atomic holds.\n• Concurrency-safe holds\n• Idempotent Razorpay flow",
        technologies: "React.js, Node.js, MongoDB",
        period: "Aug 2026",
        images: [
          "blob:https://updated-portfolio-nine-self.vercel.app/487bc0c3",
        ],
        demoUrl: "javascript:alert(1)",
        github: "https://github.com/Sriram-Dee/HappiQuick",
        featured: false,
        sortOrder: 0,
        enabled: true,
      },
      {
        id: "proj-feat-1",
        name: "RAG System",
        summary: "Document Q&A with Atlas Vector Search.",
        description: "7-stage RAG pipeline.\n• Split\n• Embed\n• Generate",
        technologies: ["React.js", "MongoDB", "Gemini API"],
        period: "Sep 2026",
        images: [
          "https://res.cloudinary.com/demo/image/upload/v1/portfolio/rag.png",
        ],
        demoUrl: "",
        github: "https://github.com/Sriram-Dee/RAG_System",
        featured: true,
        sortOrder: 1,
        enabled: true,
      },
      {
        id: "proj-backfill-high",
        name: "Tune For 2",
        summary: "Custom song ordering platform.",
        description: "Spring Boot + React app.",
        technologies: ["React.js", "Spring Boot"],
        period: "2024",
        images: [],
        featured: false,
        sortOrder: 3,
        enabled: true,
      },
    ],
    experience: [
      {
        id: "exp-1",
        role: "Junior Software Engineer",
        company: "Hema's Enterprise Pvt Ltd",
        period: "March 2024 – Present",
        enabled: true,
      },
      {
        id: "exp-2",
        role: "Developer Trainee",
        company: "Hema's Enterprise Pvt Ltd",
        period: "Jan 2023 - Aug 2023",
      },
      {
        id: "exp-3",
        role: "Old Disabled Role",
        company: "Past Corp",
        period: "Jan 2018 - Dec 2018",
        enabled: false,
      },
    ],
    settings: {
      showEducation: true,
      showAchievements: true,
    },
    themeV3: {
      preset: "midnight-cyan",
      light: { ...THEME_PRESETS["midnight-cyan"].light },
      dark: { ...THEME_PRESETS["midnight-cyan"].dark },
    },
    ...overrides,
  };
}

function mockFetchPortfolio(payload) {
  return vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => payload,
  });
}

function LocationProbe() {
  const location = useLocation();
  return (
    <div data-testid="location-probe">
      {location.pathname}
      {location.search}
    </div>
  );
}

describe("Wave 3 Lane 4A: Sections Batch A (SC-03 to SC-07)", () => {
  const originalFetch = globalThis.fetch;
  const originalScrollTo = window.scrollTo;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    window.scrollTo = originalScrollTo;
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  describe("SC-03: About", () => {
    it("renders without duplicate <section>, sets headingId on h2, renders safe summary/languages/professional_skills, and computes dynamic N+ years badge", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-13T00:00:00Z"));

      const payload = makePortfolioPayload();
      const { container } = render(
        <About
          data={payload}
          profile={payload.profile}
          about={payload.about}
          headingId="about-heading"
          sectionId="about"
        />
      );

      expect(container.querySelector("section")).toBeNull();

      const heading = screen.getByRole("heading", { level: 2 });
      expect(heading).toHaveAttribute("id", "about-heading");

      expect(
        screen.getByText("Architecting scalable MERN apps.")
      ).toBeInTheDocument();
      expect(screen.getByText("Built real-time dashboards")).toBeInTheDocument();
      expect(screen.getByText("Engineered AI workflows")).toBeInTheDocument();

      expect(screen.getByText("Tamil")).toBeInTheDocument();
      expect(screen.getByText("English")).toBeInTheDocument();
      expect(
        screen.getByText("Full-Stack Application Development")
      ).toBeInTheDocument();
      expect(
        screen.getByText("Analytical Thinking & Problem Solving")
      ).toBeInTheDocument();

      expect(screen.getByText(/3\+ years/i)).toBeInTheDocument();
    });

    it("falls back to profile.summary when about.summary is missing and omits experience badge cleanly when dates are unparseable or disabled", () => {
      const payload = makePortfolioPayload({
        about: {
          languages: ["English"],
          professional_skills: ["Debugging"],
        },
        experience: [
          { id: "e1", role: "Dev", period: "2020 - 2021", enabled: false },
          { id: "e2", role: "Advisor", period: "TBD", enabled: true },
        ],
      });

      render(
        <About
          data={payload}
          profile={payload.profile}
          about={payload.about}
          headingId="about-heading"
        />
      );

      expect(screen.getByText("Fallback profile summary.")).toBeInTheDocument();
      expect(screen.queryByText(/\d+\+ years/i)).not.toBeInTheDocument();
    });
  });

  describe("SC-04: Skills & shared/skillIcons", () => {
    it("uses zero wildcard imports and zero react-icons imports in skillIcons.jsx and Skills.jsx", () => {
      const iconsSource = fs.readFileSync(
        path.resolve(__dirname, "../sections/shared/skillIcons.jsx"),
        "utf8"
      );
      const skillsSource = fs.readFileSync(
        path.resolve(__dirname, "../sections/Skills.jsx"),
        "utf8"
      );

      expect(iconsSource).not.toMatch(/import\s+\*\s+as\s+/);
      expect(iconsSource).not.toMatch(/react-icons/);
      expect(skillsSource).not.toMatch(/import\s+\*\s+as\s+/);
      expect(skillsSource).not.toMatch(/react-icons/);
    });

    it("renders grouped chips per enabled category without progress bars, hides disabled items/empty categories, and marks icons aria-hidden=true", () => {
      const payload = makePortfolioPayload();
      const { container } = render(
        <Skills
          data={payload}
          skills={payload.skills}
          headingId="skills-heading"
          sectionId="skills"
        />
      );

      expect(container.querySelector("section")).toBeNull();
      const heading = screen.getByRole("heading", { level: 2 });
      expect(heading).toHaveAttribute("id", "skills-heading");

      // No percentage or progress bars
      expect(container.querySelector('[role="progressbar"]')).toBeNull();
      expect(container.querySelector("progress")).toBeNull();

      // Enabled categories including custom category
      expect(
        screen.getByRole("heading", { level: 3, name: "Frontend" })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { level: 3, name: "Backend" })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { level: 3, name: "DevOps" })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { level: 3, name: "AI Engineering" })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { level: 3, name: "Tools" })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { level: 3, name: "Custom Cloud" })
      ).toBeInTheDocument();

      // Empty category omitted & disabled skill hidden
      expect(
        screen.queryByRole("heading", { level: 3, name: "Legacy Empty" })
      ).not.toBeInTheDocument();
      expect(screen.queryByText("Three.js")).not.toBeInTheDocument();
      expect(screen.queryByText("Flash")).not.toBeInTheDocument();

      // Enabled skills & legacy string entries rendered
      expect(screen.getByText("React.js")).toBeInTheDocument();
      expect(screen.getByText("Tailwind CSS")).toBeInTheDocument();
      expect(screen.getByText("Cloudflare Workers")).toBeInTheDocument();

      // Icons have aria-hidden="true"
      const svgs = container.querySelectorAll("svg");
      expect(svgs.length).toBeGreaterThan(0);
      svgs.forEach((svg) => {
        expect(svg).toHaveAttribute("aria-hidden", "true");
      });

      // Fallback icon renders cleanly for unmapped skill
      const { container: fallbackContainer } = render(
        <span>{getSkillIcon("Unmapped Quantum Skill")}</span>
      );
      const fallbackSvg = fallbackContainer.querySelector("svg");
      expect(fallbackSvg).not.toBeNull();
      expect(fallbackSvg).toHaveAttribute("aria-hidden", "true");
    });
  });

  describe("SC-05: Projects", () => {
    it("renders <=3 featured projects sorted by sortOrder asc with backfill, displays project.name, suppresses blob: images, and links to /projects", () => {
      const payload = makePortfolioPayload();
      const { container } = render(
        <MemoryRouter initialEntries={["/"]}>
          <Projects
            data={payload}
            projects={payload.projects}
            headingId="work-heading"
            sectionId="work"
          />
        </MemoryRouter>
      );

      expect(container.querySelector("section")).toBeNull();
      const heading = screen.getByRole("heading", { level: 2 });
      expect(heading).toHaveAttribute("id", "work-heading");

      // Should select featured first by sortOrder (RAG System [1], Draco Fitness [2])
      // then backfill 1 slot from lowest sortOrder non-featured enabled (HappiQuick [0])
      expect(screen.getByText("RAG System")).toBeInTheDocument();
      expect(screen.getByText("Draco Fitness")).toBeInTheDocument();
      expect(screen.getByText("HappiQuick")).toBeInTheDocument();

      // Disabled and 4th project excluded
      expect(screen.queryByText("Disabled App")).not.toBeInTheDocument();
      expect(screen.queryByText("Tune For 2")).not.toBeInTheDocument();

      // Fixes V2 project.title bug: project.name is shown instead of project.title
      expect(screen.queryByText("Legacy Wrong Title")).not.toBeInTheDocument();

      // Period & technologies tags
      expect(screen.getByText("Feb 2026")).toBeInTheDocument();
      expect(screen.getByText("MCP")).toBeInTheDocument();

      // Safe summary excerpt fallback for HappiQuick (empty summary)
      expect(
        screen.getByText(/Real-time venue booking platform/i)
      ).toBeInTheDocument();

      // Optimized Cloudinary image & no blob: img src
      const images = container.querySelectorAll("img");
      images.forEach((img) => {
        expect(img.getAttribute("src")).not.toMatch(/^blob:/i);
      });
      const ragImg = screen.getByAltText(/RAG System/i);
      expect(ragImg.getAttribute("src")).toContain("f_auto,q_auto");

      // "View all projects" link to /projects
      const viewAllLink = screen.getByRole("link", {
        name: /view all projects/i,
      });
      expect(viewAllLink).toHaveAttribute("href", "/projects");
    });

    it("records window.scrollY and navigates to /projects/:id when a project card is clicked", () => {
      const payload = makePortfolioPayload();
      Object.defineProperty(window, "scrollY", {
        value: 640,
        writable: true,
        configurable: true,
      });

      let capturedState = null;
      function OverlaySpy() {
        const loc = useLocation();
        capturedState = loc.state;
        return <div data-testid="overlay-route">{loc.pathname}</div>;
      }

      render(
        <MemoryRouter initialEntries={["/"]}>
          <Routes>
            <Route
              path="/"
              element={
                <Projects
                  data={payload}
                  projects={payload.projects}
                  headingId="work-heading"
                />
              }
            />
            <Route path="/projects/:id" element={<OverlaySpy />} />
          </Routes>
        </MemoryRouter>
      );

      const dracoBtn = screen.getByRole("button", { name: /Draco Fitness/i });
      fireEvent.click(dracoBtn);

      expect(screen.getByTestId("overlay-route")).toHaveTextContent(
        "/projects/proj-feat-2"
      );
      expect(capturedState).toEqual(
        expect.objectContaining({
          scrollY: 640,
          from: "/",
        })
      );
    });
  });

  describe("SC-06: ProjectOverlay", () => {
    it("renders dialog with project.name, safe multi-line description, validated https links, safe gallery, focus trap, Escape close, and restores scroll & trigger focus", async () => {
      const payload = makePortfolioPayload();
      globalThis.fetch = mockFetchPortfolio(payload);
      const scrollToSpy = vi.fn();
      window.scrollTo = scrollToSpy;
      Object.defineProperty(window, "scrollY", {
        value: 420,
        writable: true,
        configurable: true,
      });

      render(
        <ThemeProvider initialMode="dark">
          <PortfolioProvider>
            <MemoryRouter initialEntries={["/"]}>
              <Routes>
                <Route
                  path="/"
                  element={
                    <>
                      <Projects
                        data={payload}
                        projects={payload.projects}
                        headingId="work-heading"
                      />
                    </>
                  }
                />
                <Route
                  path="/projects/:id"
                  element={
                    <>
                      <Projects
                        data={payload}
                        projects={payload.projects}
                        headingId="work-heading"
                      />
                      <ProjectOverlay />
                    </>
                  }
                />
              </Routes>
              <LocationProbe />
            </MemoryRouter>
          </PortfolioProvider>
        </ThemeProvider>
      );

      // Focus and activate card trigger on /
      const triggerCard = await screen.findByRole("button", {
        name: /Draco Fitness/i,
      });
      triggerCard.focus();
      expect(document.activeElement).toBe(triggerCard);

      fireEvent.click(triggerCard);

      const dialog = await screen.findByRole("dialog");
      expect(dialog).toHaveAttribute("aria-modal", "true");
      expect(
        within(dialog).getByRole("heading", { name: "Draco Fitness" })
      ).toBeInTheDocument();

      // Safe text rendering: preserves bullets and escapes <script>
      expect(within(dialog).getByText("Real-time charts")).toBeInTheDocument();
      expect(
        within(dialog).getByText("<script>alert('xss')</script>")
      ).toBeInTheDocument();
      expect(dialog.querySelector("script")).toBeNull();

      // Validated external links with rel="noopener noreferrer"
      const demoLink = within(dialog).getByRole("link", { name: /live demo/i });
      expect(demoLink).toHaveAttribute(
        "href",
        "https://sriram-dee.github.io/draco-fitness-app/"
      );
      expect(demoLink).toHaveAttribute("rel", "noopener noreferrer");

      const githubLink = within(dialog).getByRole("link", {
        name: /source code|github/i,
      });
      expect(githubLink).toHaveAttribute(
        "href",
        "https://github.com/Sriram-Dee/draco-fitness-app"
      );
      expect(githubLink).toHaveAttribute("rel", "noopener noreferrer");

      // Focus moved inside dialog
      expect(dialog.contains(document.activeElement)).toBe(true);

      // Focus trap wraps Tab from last element to first, and Shift+Tab from first to last
      const focusables = dialog.querySelectorAll(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      const firstFocusable = focusables[0];
      const lastFocusable = focusables[focusables.length - 1];

      lastFocusable.focus();
      fireEvent.keyDown(dialog, { key: "Tab" });
      expect(document.activeElement).toBe(firstFocusable);

      firstFocusable.focus();
      fireEvent.keyDown(dialog, { key: "Tab", shiftKey: true });
      expect(document.activeElement).toBe(lastFocusable);

      // Escape closes overlay, navigates to /, restores scroll position & trigger focus
      fireEvent.keyDown(window, { key: "Escape" });

      expect(screen.getByTestId("location-probe")).toHaveTextContent("/");
      expect(scrollToSpy).toHaveBeenCalledWith(0, 420);
      const restoredTrigger = screen.getByRole("button", {
        name: /Draco Fitness/i,
      });
      expect(document.activeElement).toBe(restoredTrigger);
    });

    it("rejects unsafe javascript: demoUrl and blob: images inside ProjectOverlay", async () => {
      const payload = makePortfolioPayload();
      globalThis.fetch = mockFetchPortfolio(payload);

      render(
        <ThemeProvider initialMode="dark">
          <PortfolioProvider>
            <MemoryRouter initialEntries={["/projects/proj-backfill-low"]}>
              <Routes>
                <Route path="/projects/:id" element={<ProjectOverlay />} />
              </Routes>
            </MemoryRouter>
          </PortfolioProvider>
        </ThemeProvider>
      );

      const dialog = await screen.findByRole("dialog");
      expect(
        within(dialog).getByRole("heading", { name: "HappiQuick" })
      ).toBeInTheDocument();
      expect(
        within(dialog).queryByRole("link", { name: /live demo/i })
      ).not.toBeInTheDocument();
      expect(
        within(dialog).getByRole("link", { name: /source code|github/i })
      ).toHaveAttribute("href", "https://github.com/Sriram-Dee/HappiQuick");
      expect(dialog.querySelector("img")).toBeNull();
    });

    it("renders an accessible not-found state with link to /projects for unknown or disabled project ids", async () => {
      const payload = makePortfolioPayload();
      globalThis.fetch = mockFetchPortfolio(payload);

      render(
        <ThemeProvider initialMode="dark">
          <PortfolioProvider>
            <MemoryRouter initialEntries={["/projects/non-existent-id"]}>
              <Routes>
                <Route path="/projects/:id" element={<ProjectOverlay />} />
              </Routes>
            </MemoryRouter>
          </PortfolioProvider>
        </ThemeProvider>
      );

      const dialog = await screen.findByRole("dialog");
      expect(
        within(dialog).getByRole("heading", { name: /not found/i })
      ).toBeInTheDocument();
      expect(
        within(dialog).getByRole("link", { name: /all projects|browse/i })
      ).toHaveAttribute("href", "/projects");
    });
  });

  describe("SC-07: ProjectsGrid", () => {
    it("renders /projects page with tag filters (aria-pressed, >=44x44) and filters matching cards", async () => {
      const payload = makePortfolioPayload();
      globalThis.fetch = mockFetchPortfolio(payload);

      render(
        <ThemeProvider initialMode="dark">
          <PortfolioProvider>
            <MemoryRouter initialEntries={["/projects"]}>
              <Routes>
                <Route path="/projects" element={<ProjectsGrid />} />
                <Route
                  path="/projects/:id"
                  element={<div data-testid="detail-route">Detail</div>}
                />
              </Routes>
            </MemoryRouter>
          </PortfolioProvider>
        </ThemeProvider>
      );

      const main = await screen.findByRole("main");
      expect(main).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { level: 1, name: /projects/i })
      ).toBeInTheDocument();

      // Disabled project excluded; 4 enabled projects rendered
      expect(screen.queryByText("Disabled App")).not.toBeInTheDocument();
      expect(screen.getByText("Draco Fitness")).toBeInTheDocument();
      expect(screen.getByText("HappiQuick")).toBeInTheDocument();
      expect(screen.getByText("RAG System")).toBeInTheDocument();
      expect(screen.getByText("Tune For 2")).toBeInTheDocument();

      const allBtn = screen.getByRole("button", { name: /^All$/i });
      expect(allBtn).toHaveAttribute("aria-pressed", "true");
      expect(allBtn.className).toMatch(/min-h-\[44px\]/);
      expect(allBtn.className).toMatch(/min-w-\[44px\]/);

      const springBtn = screen.getByRole("button", { name: /^Spring Boot$/i });
      expect(springBtn).toHaveAttribute("aria-pressed", "false");
      fireEvent.click(springBtn);

      expect(springBtn).toHaveAttribute("aria-pressed", "true");
      expect(allBtn).toHaveAttribute("aria-pressed", "false");
      expect(screen.getByText("Tune For 2")).toBeInTheDocument();
      expect(screen.queryByText("Draco Fitness")).not.toBeInTheDocument();

      // Reset via All
      fireEvent.click(allBtn);
      expect(screen.getByText("Draco Fitness")).toBeInTheDocument();
    });

    it("paginates when more than 24 enabled projects exist with accessible Prev/Next & page indicator", async () => {
      const manyProjects = Array.from({ length: 28 }, (_, i) => ({
        id: `proj-${i + 1}`,
        name: `Project Item ${i + 1}`,
        summary: `Summary ${i + 1}`,
        description: `Description ${i + 1}`,
        technologies: i % 2 === 0 ? ["React"] : ["Node.js"],
        period: "2026",
        images: [],
        featured: i < 3,
        sortOrder: i,
        enabled: true,
      }));

      const payload = makePortfolioPayload({ projects: manyProjects });
      globalThis.fetch = mockFetchPortfolio(payload);

      render(
        <ThemeProvider initialMode="dark">
          <PortfolioProvider>
            <MemoryRouter initialEntries={["/projects"]}>
              <Routes>
                <Route path="/projects" element={<ProjectsGrid />} />
              </Routes>
            </MemoryRouter>
          </PortfolioProvider>
        </ThemeProvider>
      );

      expect(await screen.findByText("Project Item 1")).toBeInTheDocument();
      expect(screen.getByText("Project Item 24")).toBeInTheDocument();
      expect(screen.queryByText("Project Item 25")).not.toBeInTheDocument();

      const pagination = screen.getByRole("navigation", {
        name: /pagination/i,
      });
      expect(within(pagination).getByText(/page 1 of 2/i)).toBeInTheDocument();

      const prevBtn = within(pagination).getByRole("button", {
        name: /previous/i,
      });
      const nextBtn = within(pagination).getByRole("button", { name: /next/i });
      expect(prevBtn).toBeDisabled();
      expect(nextBtn).not.toBeDisabled();

      fireEvent.click(nextBtn);

      expect(screen.getByText("Project Item 25")).toBeInTheDocument();
      expect(screen.getByText("Project Item 28")).toBeInTheDocument();
      expect(screen.queryByText("Project Item 1")).not.toBeInTheDocument();
      expect(within(pagination).getByText(/page 2 of 2/i)).toBeInTheDocument();
      expect(prevBtn).not.toBeDisabled();
      expect(nextBtn).toBeDisabled();
    });
  });
});
