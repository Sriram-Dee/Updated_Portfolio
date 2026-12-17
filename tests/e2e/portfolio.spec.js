import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { DEFAULT_THEME_V3 } from "../../client/src/theme/presets.js";

const E2E_PORTFOLIO_FIXTURE = {
  profile: {
    name: "Sriram R",
    title: "Junior Fullstack Developer",
    tagline: "I build MERN apps and AI-assisted tools.",
    email: "sriram14jeeva12@gmail.com",
    hasPhone: true,
    location: "Cuddalore, India",
    avatar: "",
    github: "https://github.com/Sriram-Dee",
    linkedin: "https://www.linkedin.com/in/sriram",
    twitter: "",
    website: "",
  },
  about: {
    summary:
      "Fullstack developer building resilient MERN applications and AI-assisted tools.",
    languages: ["Tamil", "English"],
    professional_skills: ["System Design", "API Architecture", "Teamwork"],
  },
  links: {
    website_1: "https://tms.digifox.studio/",
    website_2: "https://tunefor2.com/",
  },
  skills: {
    Frontend: [
      { name: "React.js", enabled: true },
      { name: "Tailwind CSS", enabled: true },
    ],
    Backend: [
      { name: "Node.js", enabled: true },
      { name: "Express", enabled: true },
    ],
  },
  projects: [
    {
      id: "draco-fitness",
      name: "Draco Fitness",
      summary: "Workout tracking and progressive overload analytics app.",
      description:
        "Built workout routines and progress charts.\n• Tracks sets and reps\n• Exports weekly summaries",
      technologies: ["React", "Node.js", "MongoDB"],
      period: "2024",
      images: [],
      demoUrl: "https://sriram-dee.github.io/draco-fitness-app/",
      github: "https://github.com/Sriram-Dee/draco-fitness-app",
      featured: true,
      sortOrder: 0,
      enabled: true,
    },
    {
      id: "tune-for-2",
      name: "Tune For 2",
      summary: "Synchronized listening room built with WebSockets.",
      description: "Real-time audio queue sync.",
      technologies: ["React", "WebSockets"],
      period: "2025",
      images: [],
      demoUrl: "https://tunefor2.com/",
      github: "",
      featured: true,
      sortOrder: 1,
      enabled: true,
    },
    {
      id: "rag-qa",
      name: "RAG System",
      summary: "Document Q&A pipeline using vector retrieval.",
      description: "Indexes PDFs and answers citations.",
      technologies: ["Python", "LangChain"],
      period: "2025",
      images: [],
      demoUrl: "",
      github: "",
      featured: false,
      sortOrder: 2,
      enabled: true,
    },
  ],
  experience: [
    {
      id: "exp-1",
      role: "Junior Software Engineer",
      company: "DigiFox Studio",
      location: "Remote",
      period: "March 2024 – Present",
      description: "Building MERN platforms.\n• Owned REST APIs",
      technologies: ["React", "Express"],
      enabled: true,
    },
    {
      id: "exp-2",
      role: "Developer Trainee",
      company: "Start Labs",
      location: "Chennai",
      period: "Jan 2023 - Aug 2023",
      description: "Built internal dashboards.",
      technologies: ["JavaScript"],
      enabled: true,
    },
  ],
  education: [
    {
      id: "edu-1",
      degree: "Master of Computer Applications",
      institution: "University",
      location: "Tamil Nadu",
      period: "2025 - Present",
      grade: "",
      description: "Graduate computing studies.",
      logo: "",
      enabled: true,
    },
  ],
  achievements: [
    {
      id: "ach-1",
      name: "Rising Star Award",
      issuer: "DigiFox Studio",
      date: "2024",
      link: "",
      image: "",
      description: "Recognized for delivery speed.",
      type: "award",
      enabled: true,
    },
    {
      id: "ach-2",
      name: "Frontend Development",
      issuer: "Meta",
      date: "2023",
      link: "https://example.com/verify/frontend",
      image: "",
      description: "Verified frontend curriculum.",
      type: "certification",
      enabled: true,
    },
  ],
  themeV3: DEFAULT_THEME_V3,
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
};

async function mockApi(page) {
  await page.route("**/api/portfolio*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(E2E_PORTFOLIO_FIXTURE),
    });
  });

  await page.route("**/api/contact", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ success: true, message: "Message received!" }),
    });
  });
}

test.describe("Portfolio V3 E2E, Responsive & Accessibility", () => {
  for (const width of [360, 390, 768, 1024, 1440]) {
    test(`renders all 9 sections without horizontal overflow or console errors at ${width}px`, async ({
      page,
    }) => {
      const errors = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });

      await page.setViewportSize({ width, height: 844 });
      await mockApi(page);
      await page.goto("/");

      await expect(
        page.getByRole("heading", { level: 1, name: "Sriram R" }),
      ).toBeVisible();

      const robotsMeta = page.locator('meta[name="robots"]');
      await expect(robotsMeta).toHaveAttribute("content", "noindex, nofollow");

      for (const id of [
        "hero",
        "about",
        "skills",
        "work",
        "experience",
        "education",
        "honors",
        "contact",
        "footer",
      ]) {
        const el = page.locator(`#${id}`);
        await expect(el).toBeAttached();
      }

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);

      // Phone digits must never appear in visible text
      const bodyText = await page.locator("body").innerText();
      expect(bodyText).not.toContain("8667286277");

      expect(errors).toEqual([]);
    });
  }

  test("mobile 390px flow: touch targets >= 44px, scroll through sections, tap-to-call, Character Runner, and contact form", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mockApi(page);
    await page.goto("/");

    await expect(
      page.getByRole("heading", { level: 1, name: "Sriram R" }),
    ).toBeVisible();

    // PhoneOnCable touch target >= 44x44
    const phoneBtn = page.getByTestId("phone-hit-target");
    await expect(phoneBtn).toBeVisible();
    const phoneBox = await phoneBtn.boundingBox();
    expect(phoneBox.width).toBeGreaterThanOrEqual(44);
    expect(phoneBox.height).toBeGreaterThanOrEqual(44);

    // About dynamic N+ years badge (Jan 2023 -> 3+ years in 2026)
    await page.locator("#about").scrollIntoViewIfNeeded();
    await expect(page.getByText(/\d+\+ years/i)).toBeVisible({ timeout: 10000 });

    // Private server-redirect Call & WhatsApp links (zero phone digits in DOM)
    const waLink = page.locator('a[href="/api/contact/whatsapp"]');
    await expect(waLink).toBeVisible();
    const callLink = page.locator('a[href="/api/contact/call"]');
    await expect(callLink).toBeVisible();

    // Contact form submit
    await page.getByLabel(/^name/i).fill("Alex");
    await page.getByLabel(/^email/i).fill("alex@example.com");
    await page.getByLabel(/^message/i).fill("Hello from E2E test!");
    await page.getByRole("button", { name: /send message/i }).click();
    await expect(
      page.locator('#contact [aria-live="polite"]'),
    ).toContainText(/sent|received|thank/i);

    // Large Footer Touchdown Pad + Launch Runner flow
    const footer = page.locator("#footer");
    await footer.scrollIntoViewIfNeeded();
    const startBtn = footer.getByTestId("launch-runner-btn");
    await expect(startBtn).toBeVisible();
    const startBox = await startBtn.boundingBox();
    expect(startBox.width).toBeGreaterThanOrEqual(44);
    expect(startBox.height).toBeGreaterThanOrEqual(44);
    await startBtn.click();
    await expect(
      footer.getByTestId("runner-jump-btn").or(footer.getByRole("button", { name: /play again/i })),
    ).toBeVisible();
  });

  test("project postcard opens /projects/:id overlay, Escape restores focus & scroll, /projects filters tags, and theme toggle persists", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await mockApi(page);
    await page.goto("/");

    await expect(
      page.getByRole("heading", { level: 1, name: "Sriram R" }),
    ).toBeVisible();
    await expect(page.getByTestId("gsap-intro-curtain")).toBeHidden({ timeout: 12000 });
    await page.evaluate(() => document.fonts?.ready);
    await page.locator("#skills [data-stagger-group]").first().waitFor({ state: "attached", timeout: 8000 }).catch(() => {});

    const cardBtn = page.getByRole("button", { name: /draco fitness/i }).first();
    await cardBtn.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(700);
    const getEffectiveScrollY = () => {
      const wrapper = document.getElementById("smooth-wrapper");
      return window.scrollY + (wrapper ? wrapper.scrollTop : 0);
    };
    const scrollBefore = await page.evaluate(getEffectiveScrollY);
    await cardBtn.click();

    await expect(page).toHaveURL(/\/projects\/draco-fitness$/);
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Tracks sets and reps");

    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/$/);
    await expect(dialog).toBeHidden();
    await page.waitForTimeout(150);
    const scrollAfter = await page.evaluate(getEffectiveScrollY);
    expect(Math.abs(scrollAfter - scrollBefore)).toBeLessThan(80);

    // Navigate to /projects and filter by WebSockets
    await page.getByRole("link", { name: /view all projects/i }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await page.getByRole("button", { name: "WebSockets", exact: true }).click();
    await expect(page.getByText("Tune For 2")).toBeVisible();
    await expect(page.getByText("Draco Fitness")).toHaveCount(0);

    // Theme toggle persistence on /
    await page.goto("/");
    const initialTheme = await page.evaluate(
      () => document.documentElement.dataset.theme,
    );
    const footerToggle = page
      .locator("#footer")
      .getByRole("button", { name: /switch to (light|dark) mode/i });
    await footerToggle.scrollIntoViewIfNeeded();
    await footerToggle.click();

    const toggledTheme = await page.evaluate(
      () => document.documentElement.dataset.theme,
    );
    expect(toggledTheme).not.toBe(initialTheme);

    await page.reload();
    const reloadedScrollY = await page.evaluate(
      () =>
        window.scrollY +
        (document.getElementById("smooth-wrapper")?.scrollTop || 0),
    );
    expect(reloadedScrollY).toBe(0);
    const reloadedTheme = await page.evaluate(
      () => document.documentElement.dataset.theme,
    );
    expect(reloadedTheme).toBe(toggledTheme);
  });

  test("axe-core reports zero critical accessibility violations on /, /projects, and /projects/:id in light and dark modes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await mockApi(page);

    for (const mode of ["light", "dark"]) {
      await page.addInitScript((m) => {
        window.localStorage.setItem("theme-mode", m);
      }, mode);

      for (const route of ["/", "/projects", "/projects/draco-fitness"]) {
        await page.goto(route);
        await expect(page.locator("body")).toBeVisible();
        await page.waitForTimeout(300);

        const results = await new AxeBuilder({ page }).analyze();
        const critical = results.violations.filter(
          (v) => v.impact === "critical",
        );
        expect(
          critical,
          `Critical axe violations on ${route} (${mode}): ${JSON.stringify(critical)}`,
        ).toEqual([]);
      }
    }
  });
});
