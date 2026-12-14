import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Login from "../pages/Login";
import Admin from "../pages/Admin";
import { PORTFOLIO_CACHE_KEY } from "../app/PortfolioContext";
import { ThemeProvider } from "../theme/ThemeProvider";
import { DEFAULT_THEME_V3, THEME_PRESETS } from "../theme/presets";

vi.mock("axios", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    defaults: {
      withCredentials: true,
      headers: { common: {} },
    },
  },
}));

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

function makePortfolioFixture(overrides = {}) {
  return {
    profile: {
      name: "Sriram",
      title: "Full Stack Developer",
      tagline: "I build MERN apps and AI-assisted tools.",
      email: "sriram@example.com",
      phone: "+91 9876543210",
      location: "Bengaluru, India",
      summary: "Legacy profile summary",
      avatar: "https://res.cloudinary.com/demo/image/upload/avatar.webp",
      github: "https://github.com/Sriram-Dee",
      linkedin: "https://linkedin.com/in/sriram",
      twitter: "",
      website: "",
    },
    about: {
      summary: "About section summary",
      languages: ["English", "Telugu"],
      professional_skills: ["System Design", "Leadership"],
    },
    links: {
      website_1: "https://siteone.example.com",
      website_2: "https://sitetwo.example.com",
    },
    skills: {
      frontend: [
        { name: "React", enabled: true },
        { name: "Tailwind CSS", enabled: true },
      ],
      backend: [{ name: "Node.js", enabled: true }],
    },
    projects: [
      {
        id: "proj-1",
        name: "Alpha App",
        summary: "First project summary",
        description: "First project long description",
        technologies: ["React", "Node.js"],
        period: "2024",
        images: ["https://res.cloudinary.com/demo/image/upload/p1.webp"],
        demoUrl: "https://alpha.example.com",
        github: "https://github.com/Sriram-Dee/alpha",
        featured: true,
        sortOrder: 0,
        enabled: true,
      },
      {
        id: "proj-2",
        name: "Beta App",
        summary: "Second project summary",
        description: "Second project long description",
        technologies: ["TypeScript"],
        period: "2024",
        images: [],
        demoUrl: "",
        github: "",
        featured: true,
        sortOrder: 1,
        enabled: true,
      },
      {
        id: "proj-3",
        name: "Gamma App",
        summary: "Third project summary",
        description: "Third project long description",
        technologies: ["Express"],
        period: "2023",
        images: [],
        demoUrl: "",
        github: "",
        featured: true,
        sortOrder: 2,
        enabled: true,
      },
      {
        id: "proj-4",
        name: "Delta App",
        summary: "Fourth project summary",
        description: "Fourth project long description",
        technologies: ["MongoDB"],
        period: "2022",
        images: [],
        demoUrl: "",
        github: "",
        featured: false,
        sortOrder: 3,
        enabled: true,
      },
    ],
    experience: [
      {
        id: "exp-1",
        role: "Software Engineer",
        company: "Acme Corp",
        location: "Remote",
        period: "2023 - Present",
        description: "Built scalable services",
        technologies: ["React", "Express"],
        enabled: true,
      },
    ],
    education: [
      {
        id: "edu-1",
        degree: "B.Tech CSE",
        institution: "State University",
        location: "Hyderabad",
        period: "2019 - 2023",
        grade: "8.9 CGPA",
        description: "Computer Science",
        logo: "",
        enabled: true,
      },
    ],
    achievements: [
      {
        id: "ach-1",
        name: "Claude Code in Action",
        issuer: "Anthropic",
        date: "2025",
        link: "http://verify.skilljar.com/c/k7y6p5tyd9gr",
        image: "",
        description: "Completed course",
        type: "certification",
        enabled: true,
      },
    ],
    themeV3: structuredClone(DEFAULT_THEME_V3),
    theme: {
      primary: "#0B1220",
      secondary: "#162033",
      accent: "#22D3EE",
    },
    _archive: {},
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
    ...overrides,
  };
}

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<div data-testid="admin-dest">Admin</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

function renderAdmin(fixture = makePortfolioFixture()) {
  axios.get.mockResolvedValue({ data: fixture });
  return render(
    <MemoryRouter initialEntries={["/admin"]}>
      <Routes>
        <Route path="/admin" element={<Admin />} />
        <Route path="/login" element={<div data-testid="login-dest">Login</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("DM-05 & QA-04: Login & Admin Panel V3", () => {
  const originalCreateObjectURL = URL.createObjectURL;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    axios.defaults.headers.common = {};
    URL.createObjectURL = vi.fn(() => "blob:http://localhost/mock-upload-1");
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL;
    vi.restoreAllMocks();
  });

  describe("Login.jsx", () => {
    it("submits password with cookie auth (withCredentials: true), never stores JWT in localStorage or sets Authorization header", async () => {
      const user = userEvent.setup();
      const setItemSpy = vi.spyOn(Storage.prototype, "setItem");
      axios.post.mockResolvedValueOnce({ data: { success: true } });

      renderLogin();

      await user.type(screen.getByPlaceholderText(/enter password/i), "super-secret");
      await user.click(screen.getByRole("button", { name: /sign in/i }));

      await waitFor(() => {
        expect(axios.post).toHaveBeenCalledWith(
          "/api/login",
          { password: "super-secret" },
          expect.objectContaining({ withCredentials: true }),
        );
      });

      expect(setItemSpy).not.toHaveBeenCalledWith("token", expect.anything());
      expect(localStorage.getItem("token")).toBeNull();
      expect(axios.defaults.headers.common.Authorization).toBeUndefined();
      expect(await screen.findByTestId("admin-dest")).toBeInTheDocument();
    });

    it("displays 429 lockout message with Retry-After guidance", async () => {
      const user = userEvent.setup();
      axios.post.mockRejectedValueOnce({
        response: {
          status: 429,
          headers: { "retry-after": "900" },
          data: { error: "Too many failed login attempts. Please try again later." },
        },
      });

      renderLogin();

      await user.type(screen.getByPlaceholderText(/enter password/i), "wrong-pass");
      await user.click(screen.getByRole("button", { name: /sign in/i }));

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent(/too many/i);
      expect(alert).toHaveTextContent(/900|15\s*min/i);
      expect(toast.error).toHaveBeenCalled();
    });
  });

  describe("Admin Auth & Logout", () => {
    it("loads portfolio with ?fresh=1 and withCredentials: true without reading localStorage token", async () => {
      const getItemSpy = vi.spyOn(Storage.prototype, "getItem");
      renderAdmin();

      await waitFor(() => {
        expect(axios.get).toHaveBeenCalledWith(
          "/api/portfolio?fresh=1",
          expect.objectContaining({ withCredentials: true }),
        );
      });
      expect(getItemSpy).not.toHaveBeenCalledWith("token");
      expect(screen.getByDisplayValue("Sriram")).toBeInTheDocument();
    });

    it("calls POST /api/logout with withCredentials: true and redirects to /login", async () => {
      const user = userEvent.setup();
      axios.post.mockResolvedValueOnce({ data: { success: true } });
      renderAdmin();

      await screen.findByDisplayValue("Sriram");
      const logoutButtons = screen.getAllByRole("button", { name: /logout/i });
      await user.click(logoutButtons[0]);

      await waitFor(() => {
        expect(axios.post).toHaveBeenCalledWith(
          "/api/logout",
          {},
          expect.objectContaining({ withCredentials: true }),
        );
      });
      expect(await screen.findByTestId("login-dest")).toBeInTheDocument();
    });
  });

  describe("ProfileTab & Upload Queueing", () => {
    it("queues avatar file via onFileSelect, uploads via POST /api/upload on Save, and persists https URL without blob:", async () => {
      const user = userEvent.setup();
      axios.post
        .mockResolvedValueOnce({
          data: { url: "https://res.cloudinary.com/demo/image/upload/new-avatar.webp" },
        })
        .mockResolvedValueOnce({ data: { success: true } });

      renderAdmin();
      await screen.findByDisplayValue("Sriram");

      const fileInput = screen.getByLabelText(/avatar upload/i);
      const file = new File(["png-bytes"], "avatar.png", { type: "image/png" });
      await user.upload(fileInput, file);

      // Verify V3 profile/about/links fields exist and can be edited
      const taglineInput = screen.getByLabelText(/tagline/i);
      await user.clear(taglineInput);
      await user.type(taglineInput, "Building reliable full-stack systems.");

      const phoneInput = screen.getByLabelText(/phone/i);
      await user.clear(phoneInput);
      await user.type(phoneInput, "+91 9998887776");

      const website1Input = screen.getByLabelText(/website 1/i);
      await user.clear(website1Input);
      await user.type(website1Input, "https://v3-live.example.com");

      // Add a language tag
      const langInput = screen.getByLabelText(/add language/i);
      await user.type(langInput, "Hindi");
      await user.click(screen.getByRole("button", { name: /add language/i }));
      expect(screen.getByText("Hindi")).toBeInTheDocument();

      const saveButtons = screen.getAllByRole("button", { name: /save changes/i });
      await user.click(saveButtons[0]);

      await waitFor(() => {
        expect(axios.post).toHaveBeenCalledWith(
          "/api/upload",
          expect.any(FormData),
          expect.objectContaining({ withCredentials: true }),
        );
      });

      await waitFor(() => {
        expect(axios.post).toHaveBeenCalledWith(
          "/api/portfolio",
          expect.objectContaining({
            profile: expect.objectContaining({
              avatar: "https://res.cloudinary.com/demo/image/upload/new-avatar.webp",
              tagline: "Building reliable full-stack systems.",
              phone: "+91 9998887776",
            }),
            about: expect.objectContaining({
              languages: ["English", "Telugu", "Hindi"],
            }),
            links: expect.objectContaining({
              website_1: "https://v3-live.example.com",
            }),
          }),
          expect.objectContaining({ withCredentials: true }),
        );
      });

      const savedPayload = axios.post.mock.calls.find(
        ([url]) => url === "/api/portfolio",
      )[1];
      expect(JSON.stringify(savedPayload)).not.toContain("blob:");
    }, 15000);

    it("aborts POST /api/portfolio, shows error toast, and keeps form dirty when POST /api/upload fails", async () => {
      const user = userEvent.setup();
      axios.post.mockRejectedValueOnce(new Error("Upload failed"));

      renderAdmin();
      await screen.findByDisplayValue("Sriram");

      const fileInput = screen.getByLabelText(/avatar upload/i);
      const file = new File(["png-bytes"], "avatar.png", { type: "image/png" });
      await user.upload(fileInput, file);

      const saveButtons = screen.getAllByRole("button", { name: /save changes/i });
      await user.click(saveButtons[0]);

      await waitFor(() => {
        expect(axios.post).toHaveBeenCalledWith(
          "/api/upload",
          expect.any(FormData),
          expect.objectContaining({ withCredentials: true }),
        );
      });

      expect(axios.post).not.toHaveBeenCalledWith(
        "/api/portfolio",
        expect.anything(),
        expect.anything(),
      );
      expect(toast.error).toHaveBeenCalled();
      expect(saveButtons[0]).toBeEnabled();
    });
  });

  describe("ThemeTab", () => {
    it("renders all 5 presets, dual-mode live previews, and real-time WCAG AA contrast warnings", async () => {
      const user = userEvent.setup();
      renderAdmin();
      await screen.findByDisplayValue("Sriram");

      await user.click(screen.getByRole("button", { name: /^theme$/i }));

      for (const preset of Object.values(THEME_PRESETS)) {
        expect(
          screen.getByRole("button", { name: new RegExp(preset.label, "i") }),
        ).toBeInTheDocument();
      }

      expect(screen.getByTestId("theme-preview-light")).toBeInTheDocument();
      expect(screen.getByTestId("theme-preview-dark")).toBeInTheDocument();

      // Switch preset to Ember
      await user.click(screen.getByRole("button", { name: /ember/i }));
      const lightAccentInput = screen.getByLabelText(/light accent hex/i);
      expect(lightAccentInput).toHaveValue(THEME_PRESETS.ember.light.accent);

      // Enter a low-contrast light accent (#22D3EE on #FBF7F4 fails 4.5:1)
      await user.clear(lightAccentInput);
      await user.type(lightAccentInput, "#22D3EE");

      const warningAlert = await screen.findByRole("alert");
      expect(warningAlert).toHaveTextContent(/accent \/ main/i);
      expect(warningAlert).toHaveTextContent(/4\.5:1/i);
    });

    it("falls back to legacy theme colors when themeV3 is absent and syncs CSS tokens & portfolio cache on save", async () => {
      const user = userEvent.setup();
      localStorage.setItem(
        PORTFOLIO_CACHE_KEY,
        JSON.stringify({ data: { stale: true }, cachedAt: Date.now() }),
      );
      axios.get.mockResolvedValue({
        data: makePortfolioFixture({
          themeV3: undefined,
          theme: {
            primary: "#030712",
            secondary: "#0f172a",
            accent: "#8b5cf6",
            "accent-secondary": "#2dd4bf",
            "accent-tertiary": "#f472b6",
          },
        }),
      });
      axios.post.mockResolvedValueOnce({ data: { success: true } });

      render(
        <ThemeProvider initialMode="dark">
          <MemoryRouter initialEntries={["/admin"]}>
            <Routes>
              <Route path="/admin" element={<Admin />} />
            </Routes>
          </MemoryRouter>
        </ThemeProvider>,
      );

      await screen.findByDisplayValue("Sriram");
      await user.click(screen.getByRole("button", { name: /^theme$/i }));

      expect(screen.getByLabelText(/dark accent hex/i)).toHaveValue("#8B5CF6");

      await user.click(screen.getByRole("button", { name: /midnight cyan/i }));
      const saveBtn = screen.getAllByRole("button", { name: /save changes/i })[0];
      await user.click(saveBtn);

      await waitFor(() => {
        expect(axios.post).toHaveBeenCalledWith(
          "/api/portfolio",
          expect.objectContaining({
            themeV3: expect.objectContaining({ preset: "midnight-cyan" }),
            theme: expect.objectContaining({ accent: "#22D3EE" }),
          }),
          expect.objectContaining({ withCredentials: true }),
        );
      });

      expect(
        document.documentElement.style.getPropertyValue("--color-accent"),
      ).toBe("#22D3EE");
      expect(localStorage.getItem(PORTFOLIO_CACHE_KEY)).toBeNull();
    });
  });

  describe("ProjectsTab", () => {
    it("enforces max 3 featured projects, edits tags & 160-char summary, reorders sortOrder via drag & buttons, and sets rel=noopener noreferrer", async () => {
      const user = userEvent.setup();
      renderAdmin();
      await screen.findByDisplayValue("Sriram");

      // Verify external preview links have rel="noopener noreferrer"
      const externalLinks = document.querySelectorAll('a[target="_blank"]');
      expect(externalLinks.length).toBeGreaterThan(0);
      externalLinks.forEach((link) => {
        expect(link.getAttribute("rel")).toContain("noopener");
        expect(link.getAttribute("rel")).toContain("noreferrer");
      });

      await user.click(screen.getByRole("button", { name: /^projects$/i }));

      // 3 projects are already featured; attempting to feature the 4th ("Delta App") should be blocked
      const featureDeltaSwitch = screen.getByRole("switch", {
        name: /feature delta app/i,
      });
      expect(featureDeltaSwitch).toHaveAttribute("aria-checked", "false");
      await user.click(featureDeltaSwitch);

      expect(featureDeltaSwitch).toHaveAttribute("aria-checked", "false");
      expect(toast.error).toHaveBeenCalled();
      expect(screen.getByRole("alert")).toHaveTextContent(/at most 3/i);

      // Summary counter & tag array editor on first project
      const alphaCard = screen.getByTestId("project-card-proj-1");
      expect(within(alphaCard).getByText("21/160")).toBeInTheDocument();

      const techInput = within(alphaCard).getByLabelText(/add project technology/i);
      await user.type(techInput, "Vite");
      await user.click(
        within(alphaCard).getByRole("button", { name: /add technology/i }),
      );
      expect(within(alphaCard).getByText("Vite")).toBeInTheDocument();

      await user.click(within(alphaCard).getByRole("button", { name: /remove react/i }));
      expect(within(alphaCard).queryByText("React")).not.toBeInTheDocument();

      // Accessible Move Down on proj-1 moves it to index 1
      await user.click(
        screen.getByRole("button", { name: /move alpha app down/i }),
      );
      let cards = screen.getAllByTestId(/^project-card-/);
      expect(cards[0]).toHaveAttribute("data-testid", "project-card-proj-2");
      expect(cards[1]).toHaveAttribute("data-testid", "project-card-proj-1");

      // Drag proj-4 onto index 0 (proj-2)
      const deltaCard = screen.getByTestId("project-card-proj-4");
      const betaCard = screen.getByTestId("project-card-proj-2");
      fireEvent.dragStart(deltaCard, {
        dataTransfer: { setData: vi.fn(), effectAllowed: "move" },
      });
      fireEvent.dragOver(betaCard);
      fireEvent.drop(betaCard);

      cards = screen.getAllByTestId(/^project-card-/);
      expect(cards[0]).toHaveAttribute("data-testid", "project-card-proj-4");

      // Save and verify sequential sortOrder (0, 1, 2, 3)
      axios.post.mockResolvedValueOnce({ data: { success: true } });
      await user.click(screen.getAllByRole("button", { name: /save changes/i })[0]);

      await waitFor(() => {
        expect(axios.post).toHaveBeenCalledWith(
          "/api/portfolio",
          expect.any(Object),
          expect.objectContaining({ withCredentials: true }),
        );
      });

      const savedPortfolio = axios.post.mock.calls.find(
        ([url]) => url === "/api/portfolio",
      )[1];
      expect(savedPortfolio.projects.map((p) => [p.id, p.sortOrder])).toEqual([
        ["proj-4", 0],
        ["proj-2", 1],
        ["proj-1", 2],
        ["proj-3", 3],
      ]);
    });
  });

  describe("SkillsTab, EducationTab, AchievementsTab & SettingsTab", () => {
    it("isolates skill input state per category", async () => {
      const user = userEvent.setup();
      renderAdmin();
      await screen.findByDisplayValue("Sriram");

      await user.click(screen.getByRole("button", { name: /^skills$/i }));

      const frontendInput = screen.getByLabelText(/add frontend skill/i);
      const backendInput = screen.getByLabelText(/add backend skill/i);

      await user.type(frontendInput, "TypeScript");
      expect(frontendInput).toHaveValue("TypeScript");
      expect(backendInput).toHaveValue("");

      await user.click(
        screen.getByRole("button", { name: /add skill to frontend/i }),
      );
      expect(screen.getByText("TypeScript")).toBeInTheDocument();
      expect(frontendInput).toHaveValue("");
    });

    it("supports Education location/grade/enabled and Achievements type/enabled/http warning", async () => {
      const user = userEvent.setup();
      renderAdmin();
      await screen.findByDisplayValue("Sriram");

      await user.click(screen.getByRole("button", { name: /^education$/i }));
      expect(screen.getByLabelText(/location/i)).toHaveValue("Hyderabad");
      expect(screen.getByLabelText(/grade/i)).toHaveValue("8.9 CGPA");

      await user.click(screen.getByRole("button", { name: /^achievements$/i }));
      expect(screen.getByLabelText(/achievement type/i)).toHaveValue("certification");
      expect(screen.getByRole("alert")).toHaveTextContent(/http:\/\//i);
    });

    it("toggles SettingsTab switches for showEducation, showAchievements, and all 8 sections", async () => {
      const user = userEvent.setup();
      axios.post.mockResolvedValueOnce({ data: { success: true } });

      renderAdmin();
      await screen.findByDisplayValue("Sriram");

      await user.click(screen.getByRole("button", { name: /site settings/i }));

      const showEduSwitch = screen.getByRole("switch", {
        name: /show education/i,
      });
      const showAchSwitch = screen.getByRole("switch", {
        name: /show achievements/i,
      });
      const honorsSwitch = screen.getByRole("switch", {
        name: /honors & awards/i,
      });
      const workSwitch = screen.getByRole("switch", {
        name: /work \/ projects/i,
      });

      expect(showEduSwitch).toHaveAttribute("aria-checked", "true");
      await user.click(showEduSwitch);
      await user.click(showAchSwitch);
      await user.click(honorsSwitch);
      await user.click(workSwitch);

      await user.click(screen.getAllByRole("button", { name: /save changes/i })[0]);

      await waitFor(() => {
        expect(axios.post).toHaveBeenCalledWith(
          "/api/portfolio",
          expect.objectContaining({
            settings: expect.objectContaining({
              showEducation: false,
              showAchievements: false,
              sections: expect.objectContaining({
                hero: true,
                about: true,
                skills: true,
                work: false,
                experience: true,
                education: true,
                honors: false,
                contact: true,
              }),
            }),
          }),
          expect.objectContaining({ withCredentials: true }),
        );
      });
    });

    it("normalizes legacy V2 data shapes before saving and surfaces server validation details", async () => {
      const user = userEvent.setup();
      axios.get.mockResolvedValueOnce({
        data: {
          profile: {
            name: "Sriram",
            title: "Developer",
            email: "sriram@example.com",
            other_portfolio: "https://old.example.com",
          },
          links: {
            website_1: "https://siteone.example.com",
            other_portfolio: "https://old.example.com",
          },
          languages: ["English", "Tamil"],
          professional_skills: ["Teamwork"],
          awards: ["Winner"],
          certifications: ["Cert A"],
          skills: {
            Frontend: ["React", "Redux"],
          },
          projects: [
            {
              name: "Legacy App",
              description: "Built with MERN stack.",
              technologies: "React, Node.js, MongoDB",
              images: [],
            },
          ],
          experience: [
            {
              role: "Intern",
              company: "Acme",
              period: "2024",
            },
          ],
          education: [],
          achievements: [],
          settings: { showEducation: true, showAchievements: true },
        },
      });
      axios.post.mockResolvedValueOnce({ data: { success: true } });

      renderAdmin();
      await screen.findByDisplayValue("Sriram");

      await user.click(screen.getByRole("button", { name: /^profile$/i }));
      const nameInput = screen.getByLabelText(/full name/i);
      await user.clear(nameInput);
      await user.type(nameInput, "Sriram R");

      await user.click(screen.getAllByRole("button", { name: /save changes/i })[0]);

      await waitFor(() => {
        expect(axios.post).toHaveBeenCalledWith(
          "/api/portfolio",
          expect.objectContaining({
            profile: expect.not.objectContaining({ other_portfolio: expect.anything() }),
            links: expect.not.objectContaining({ other_portfolio: expect.anything() }),
            about: expect.objectContaining({
              languages: ["English", "Tamil"],
              professional_skills: ["Teamwork"],
            }),
            skills: {
              Frontend: [
                { name: "React", enabled: true },
                { name: "Redux", enabled: true },
              ],
            },
            projects: [
              expect.objectContaining({
                id: "legacy-app",
                summary: "Built with MERN stack.",
                technologies: ["React", "Node.js", "MongoDB"],
                sortOrder: 0,
              }),
            ],
            experience: [
              expect.objectContaining({
                id: "intern-acme-2024",
              }),
            ],
            _archive: expect.objectContaining({
              awards: ["Winner"],
              certifications: ["Cert A"],
            }),
          }),
          expect.objectContaining({ withCredentials: true }),
        );
      });

      axios.post.mockRejectedValueOnce({
        response: {
          status: 400,
          data: {
            error: "Validation failed",
            details: [
              {
                path: "achievements.3.link",
                message: "Must be a valid https:// URL or empty string",
              },
            ],
          },
        },
      });

      await user.type(nameInput, " Dev");
      await user.click(screen.getAllByRole("button", { name: /save changes/i })[0]);

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          "Validation failed (achievements.3.link: Must be a valid https:// URL or empty string)",
        );
      });
      expect(screen.getByRole("alert")).toHaveTextContent(
        /achievements\.3\.link.*Must be a valid https:\/\/ URL or empty string/i,
      );
    });
  });
});
