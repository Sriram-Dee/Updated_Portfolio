import { describe, test, expect, beforeEach, afterEach } from "@jest/globals";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import { fileURLToPath } from "url";
import { validatePortfolio } from "../../api/schema.js";
import { migrateV2ToV3 } from "../../server/migrate-v3.js";

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MIGRATE_SCRIPT_PATH = path.resolve(
  __dirname,
  "../../server/migrate-v3.js",
);

/**
 * Creates a realistic V2 fixture matching the exact shape of `server/data.json`.
 */
function createRealisticV2Fixture() {
  return {
    theme: {
      primary: "#030712",
      secondary: "#0f172a",
      accent: "#8b5cf6",
      "accent-secondary": "#2dd4bf",
      "accent-tertiary": "#f472b6",
      "text-primary": "#F0FDF4",
      "text-secondary": "#94a3b8",
    },
    profile: {
      name: "Sriram R",
      avatar:
        "https://res.cloudinary.com/dkqmcnyvo/image/upload/v1763908753/portfolio/trdp0zshddypkobxyriv.jpg",
      title: "Junior Fullstack Developer",
      email: "sriram14jeeva12@gmail.com",
      phone: "+91 8667286277",
      location: "Cuddalore, India",
      github: "https://github.com/Sriram-Dee",
      linkedin: "https://www.linkedin.com/in/sriram-r-14s26d2019l",
      summary:
        "Results-oriented Full-Stack Developer specializing in bridging immersive web technologies with autonomous AI systems.",
      other_portfolio:
        "https://updated-portfolio-git-dev-srirams-projects-fa79d99c.vercel.app/",
    },
    skills: {
      Frontend: [
        { name: "React.js", enabled: true },
        "Redux",
        "Three.js",
        "Tailwind CSS",
      ],
      Backend: ["Node.js", "Express.js", "MongoDB"],
      DevOps: ["Linux", "Docker", "Nginx"],
      "AI Engineering": ["AI Agents", "Model Context Protocol (MCP)"],
      Tools: ["Git/GitHub", "VS Code", "Postman"],
    },
    professional_skills: [
      "Full-Stack Application Development",
      "Version Control and Code Management (Git/GitHub)",
      "Analytical Thinking & Problem Solving",
    ],
    projects: [
      {
        name: "Draco Fitness",
        technologies:
          "React.js, Tailwind CSS, Recharts, Vite, AI Agents, MCP, Stitch",
        description:
          "A comprehensive fitness platform engineered entirely through AI-native workflows. Leveraged Antigravity and Model Context Protocol (MCP) to orchestrate full-stack code generation, while utilizing Stitch for instant high-fidelity UI design.",
        period: "Feb 2026",
        images: [
          "https://res.cloudinary.com/dkqmcnyvo/image/upload/v1771225911/portfolio/zqwskmtiqnb1sssyyyes.jpg",
        ],
        demoUrl: "https://Sriram-Dee.github.io/draco-fitness-app/",
        github: "https://github.com/Sriram-Dee/kadora-fitness-app",
        enabled: true,
      },
      {
        name: "Real-Time VR Analytics & WebGL Integration",
        technologies: "React.js, Node.js, WebSockets, Unity WebGL",
        description:
          "Engineered the web infrastructure for an immersive research platform.",
        period: "2024",
        images: [],
        demoUrl: "",
        enabled: true,
      },
      {
        name: "Tamil Shop Announcer",
        technologies:
          "React.js, Web Speech API, Tailwind CSS, Gemini CLI, Claude Code",
        description:
          "A specialized voice automation system for Tamil retail environments.",
        period: "Jan 2026",
        images: [
          "https://res.cloudinary.com/dkqmcnyvo/image/upload/v1795469384/portfolio/xxvyclzncm5mj6grgndj.jpg",
        ],
        demoUrl: "https://shop-announcer-demo.vercel.app",
        github: "https://github.com/Sriram-Dee/tamil-shop-announcer",
        enabled: true,
      },
      {
        name: "SEC Training Management System",
        technologies: "React.js, Node.js, MongoDB",
        description:
          "Developed an industrial training platform with dashboards, analytics, and secure authentication.",
        period: "March 2025 – Present",
        images: [
          "https://res.cloudinary.com/dkqmcnyvo/image/upload/v1763952612/portfolio/frg2h9recb9vfbz4zcbh.png",
        ],
        demoUrl: "https://tmsdemo.digifox.studio",
        enabled: true,
      },
      {
        name: "Tune For 2",
        technologies: "React.js, Spring Boot, MongoDB",
        description:
          "Built a custom song ordering platform with React front-end and Java Spring Boot backend.",
        period: "April 2024 – September 2024",
        images: [
          "https://res.cloudinary.com/dkqmcnyvo/image/upload/v1763998168/portfolio/hjq1qug0gkt6n2rhxfdp.jpg",
        ],
        demoUrl: "https://tunefor2.com",
      },
      {
        name: "HappiQuick — Real-Time Venue Booking Platform",
        technologies: "React.js, Node.js, Express.js, MongoDB, Razorpay, Docker",
        description:
          "A full-stack venue booking platform where guests search halls, place a 10-minute exclusive hold, pay via Razorpay, and receive a confirmed booking — with partners (venue owners) and admins getting their own dashboards.\n\nEngineering highlights:\n• Concurrency-safe holds using atomic MongoDB findOneAndUpdate.",
        period: "August 2026",
        images: [
          "blob:https://updated-portfolio-nine-self.vercel.app/487bc0c3-8edd-4262-a9c0-b5fbfe603388",
        ],
        demoUrl: "",
        github: "https://github.com/Sriram-Dee/HappiQuick",
        enabled: true,
      },
    ],
    experience: [
      {
        role: "Junior Software Engineer",
        company: "Hema's Enterprise Pvt Ltd",
        location: "Cuddalore",
        period: "March 2024 – Present",
        description:
          "Architected secure MERN applications with JWT authentication and Role-Based Access Control (RBAC).",
        enabled: true,
      },
      {
        role: "Developer Trainee",
        company: "Hema's Enterprise Pvt Ltd",
        location: "Cuddalore ",
        period: "Jan 2023 - Aug 2023",
        description:
          "Assisted in the development of RESTful APIs and MERN stack modules.",
      },
    ],
    education: [
      {
        id: "edu-1764416665957",
        degree: "Master of Computer Applications",
        institution: "Madras University",
        location: "Chennai, India",
        period: "2025 - Present",
        grade: "",
        description: "Pursuing MCA through distance education.",
        logo: "https://res.cloudinary.com/dkqmcnyvo/image/upload/v1764417295/portfolio/mo3y7zwtmgxnhwwy2beh.jpg",
      },
      {
        id: "edu-1",
        degree: "Bachelor of Commerce",
        institution: "St. Joseph's College",
        location: "Cuddalore, India",
        period: "2017 - 2020",
        grade: "",
        description: "Studied core commerce subjects.",
        logo: "https://res.cloudinary.com/dkqmcnyvo/image/upload/v1764417295/portfolio/tr56rqmwtenupvff7txz.jpg",
      },
    ],
    certifications: [
      "Front-End Development (Login-360)",
      "HTML & CSS (Udemy)",
    ],
    awards: ["Rising Star Award (2025) — Hema’s Enterprise Pvt Ltd"],
    languages: ["Tamil", "English"],
    links: {
      website_1: "https://tms.digifox.studio/",
      website_2: "https://tunefor2.com/",
      other_portfolio: "https://your-v1-portfolio.com",
    },
    achievements: [
      {
        id: "achievement-1763912338323",
        type: "award",
        name: "Rising Star Award",
        issuer: "Hema's Enterprise Pvt Ltd",
        date: "2025-03-16",
        description: "Recognition for outstanding performance",
        image:
          "https://res.cloudinary.com/dkqmcnyvo/image/upload/v1764419825/portfolio/p9bh0dmiovtbesf18m8n.jpg",
      },
      {
        id: "achievement-1763921730677",
        type: "certification",
        name: "Frontend Development ",
        issuer: "Login-360 (Chennai)",
        date: "2024-02-16",
        description: "",
        image:
          "https://res.cloudinary.com/dkqmcnyvo/image/upload/v1788009781/portfolio/sw499t3saidge7r3tdxv.jpg",
      },
      {
        id: "achievement-1763921826227",
        type: "certification",
        name: "HTML & CSS",
        issuer: "YouAccel Training (Udemy)",
        date: "2023-07-03",
        description: "",
        image:
          "https://res.cloudinary.com/dkqmcnyvo/image/upload/v1763922078/portfolio/xns2kz5gn96anb1krtkq.jpg",
      },
      {
        id: "1771184587072-44vsoq4",
        name: "Claude Code in Action ",
        issuer: "Anthropic Education ",
        date: "2026-02-15",
        description: "",
        image:
          "https://res.cloudinary.com/dkqmcnyvo/image/upload/v1771184691/portfolio/kf1jizdyiqw4a4xxdref.jpg",
        link: "http://verify.skilljar.com/c/k7y6p5tyd9gr",
      },
    ],
    settings: {
      showEducation: true,
    },
  };
}

describe("V2 to V3 Migration Script (DM-04)", () => {
  let tempDir;
  let fixturePath;
  let backupDir;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "portfolio-v3-mig-"));
    fixturePath = path.join(tempDir, "data.json");
    backupDir = path.join(tempDir, "backups");
    await fs.writeFile(
      fixturePath,
      JSON.stringify(createRealisticV2Fixture(), null, 2),
      "utf-8",
    );
  });

  afterEach(async () => {
    if (tempDir) {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });

  test("AC-4.1: --dry-run logs planned transformations and all 3 known issues without writing files or backups", async () => {
    const beforeRaw = await fs.readFile(fixturePath, "utf-8");

    const { stdout } = await execFileAsync(process.execPath, [
      MIGRATE_SCRIPT_PATH,
      "--dry-run",
      "--input",
      fixturePath,
      "--backup-dir",
      backupDir,
    ]);

    const afterRaw = await fs.readFile(fixturePath, "utf-8");
    expect(afterRaw).toBe(beforeRaw);

    const tempFiles = await fs.readdir(tempDir);
    expect(tempFiles).toEqual(["data.json"]);

    expect(stdout).toMatch(/dry[- ]run/i);
    expect(stdout).toContain("HappiQuick");
    expect(stdout).toContain("blob:");
    expect(stdout).toContain("Draco Fitness");
    expect(stdout).toContain("kadora-fitness-app");
    expect(stdout).toContain("draco-fitness-app");
    expect(stdout).toContain("Claude Code in Action");
    expect(stdout).toContain("http://");
  });

  test("AC-4.2: real run creates timestamped backup, migrates all V3 fields, preserves legacy theme, and archives old fields", async () => {
    const originalRaw = await fs.readFile(fixturePath, "utf-8");
    const originalData = JSON.parse(originalRaw);

    await execFileAsync(process.execPath, [
      MIGRATE_SCRIPT_PATH,
      "--input",
      fixturePath,
      "--backup-dir",
      backupDir,
    ]);

    const backupFiles = await fs.readdir(backupDir);
    expect(backupFiles).toHaveLength(1);
    expect(backupFiles[0]).toMatch(/^data\.v2\.backup\..+\.json$/);

    const backupRaw = await fs.readFile(
      path.join(backupDir, backupFiles[0]),
      "utf-8",
    );
    expect(backupRaw).toBe(originalRaw);

    const migrated = JSON.parse(await fs.readFile(fixturePath, "utf-8"));

    // Profile & About
    expect(migrated.profile.tagline).toBe(
      "I build MERN apps and AI-assisted tools.",
    );
    expect(migrated.profile.other_portfolio).toBeUndefined();
    expect(migrated.about).toEqual({
      summary: originalData.profile.summary,
      languages: ["Tamil", "English"],
      professional_skills: originalData.professional_skills,
    });
    expect(migrated.languages).toBeUndefined();
    expect(migrated.professional_skills).toBeUndefined();

    // Links
    expect(migrated.links).toEqual({
      website_1: "https://tms.digifox.studio/",
      website_2: "https://tunefor2.com/",
    });

    // Skills converted to { name, enabled: true }
    expect(migrated.skills.Frontend).toEqual([
      { name: "React.js", enabled: true },
      { name: "Redux", enabled: true },
      { name: "Three.js", enabled: true },
      { name: "Tailwind CSS", enabled: true },
    ]);

    // Projects normalized
    expect(migrated.projects).toHaveLength(originalData.projects.length);
    migrated.projects.forEach((project, idx) => {
      expect(typeof project.id).toBe("string");
      expect(project.id.length).toBeGreaterThan(0);
      expect(project.summary.length).toBeLessThanOrEqual(160);
      expect(Array.isArray(project.technologies)).toBe(true);
      expect(project.featured).toBe(false);
      expect(project.sortOrder).toBe(idx);
      expect(project.enabled).toBe(true);
    });
    expect(migrated.projects[0].technologies).toEqual([
      "React.js",
      "Tailwind CSS",
      "Recharts",
      "Vite",
      "AI Agents",
      "MCP",
      "Stitch",
    ]);
    // Known issues are flagged, not silently fixed
    expect(migrated.projects[0].github).toBe(
      "https://github.com/Sriram-Dee/kadora-fitness-app",
    );
    expect(migrated.projects[5].images[0]).toMatch(/^blob:/);

    // Experience normalized
    migrated.experience.forEach((exp) => {
      expect(typeof exp.id).toBe("string");
      expect(exp.id.length).toBeGreaterThan(0);
      expect(exp.enabled).toBe(true);
      expect(exp.technologies).toEqual([]);
    });

    // Education normalized
    migrated.education.forEach((edu) => {
      expect(edu.enabled).toBe(true);
    });

    // Achievements normalized
    expect(migrated.achievements[0].type).toBe("award");
    expect(migrated.achievements[3].type).toBe("certification");
    expect(migrated.achievements[3].link).toBe(
      "http://verify.skilljar.com/c/k7y6p5tyd9gr",
    );
    migrated.achievements.forEach((ach) => {
      expect(typeof ach.id).toBe("string");
      expect(ach.id.length).toBeGreaterThan(0);
      expect(ach.enabled).toBe(true);
    });

    // ThemeV3 + legacy theme untouched
    expect(migrated.theme).toEqual(originalData.theme);
    expect(migrated.themeV3).toMatchObject({
      preset: "midnight-cyan",
      light: {
        main: "#F5F8FC",
        secondary: "#E2E9F3",
        accent: "#0E708A",
      },
      dark: {
        main: "#0B1220",
        secondary: "#162033",
        accent: "#22D3EE",
      },
    });

    // Archive preserved without deleting legacy fields
    expect(migrated.awards).toBeUndefined();
    expect(migrated.certifications).toBeUndefined();
    expect(migrated._archive).toEqual({
      awards: originalData.awards,
      certifications: originalData.certifications,
      languages: originalData.languages,
      professional_skills: originalData.professional_skills,
      profile: {
        other_portfolio: originalData.profile.other_portfolio,
      },
      links: {
        other_portfolio: originalData.links.other_portfolio,
      },
    });

    // Settings initialized
    expect(migrated.settings).toEqual({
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
    });
  });

  test("AC-4.3: idempotency — second run produces byte-for-byte identical V3 data and preserves customizations", async () => {
    const firstPass = migrateV2ToV3(createRealisticV2Fixture());

    // Simulate owner customization after V3 migration
    firstPass.profile.tagline = "Custom owner tagline";
    firstPass.about.summary = "Custom about summary";
    firstPass.themeV3 = {
      preset: "ember",
      light: {
        main: "#FBF7F4",
        secondary: "#F0E4DC",
        accent: "#B83D0E",
      },
      dark: {
        main: "#141010",
        secondary: "#261C1A",
        accent: "#FF7A45",
      },
    };
    firstPass.projects[0].featured = true;
    firstPass.projects[1].enabled = false;
    firstPass.settings.sections.education = false;

    const secondPass = migrateV2ToV3(firstPass);

    expect(secondPass).toEqual(firstPass);
    expect(JSON.stringify(secondPass, null, 2)).toBe(
      JSON.stringify(firstPass, null, 2),
    );
    expect(secondPass.profile.tagline).toBe("Custom owner tagline");
    expect(secondPass.about.summary).toBe("Custom about summary");
    expect(secondPass.themeV3.preset).toBe("ember");
    expect(secondPass.projects[0].featured).toBe(true);
    expect(secondPass.projects[1].enabled).toBe(false);
    expect(secondPass.settings.sections.education).toBe(false);
  });

  test("migrated clean V2 fixture passes strict V3 portfolioSchema validation", () => {
    const cleanV2 = createRealisticV2Fixture();
    // Replace the 2 known invalid URL schemes so we test schema compliance of migrated shape
    cleanV2.projects[5].images = [
      "https://res.cloudinary.com/demo/image/upload/happiquick.jpg",
    ];
    cleanV2.achievements[3].link = "https://verify.skilljar.com/c/k7y6p5tyd9gr";

    const migrated = migrateV2ToV3(cleanV2);
    const result = validatePortfolio(migrated);

    expect(result.success).toBe(true);
  });

  test("handles surrogate-safe 160-char summary truncation, duplicate project IDs, and legacy settings.sections.projects", () => {
    const fixture = createRealisticV2Fixture();
    // 159 'a' chars + 2-code-unit emoji (total 161 UTF-16 code units, 160 codepoints)
    const astralDesc = "a".repeat(159) + "🚀" + "tail";
    fixture.projects = [
      {
        name: "Same Name",
        technologies: "React, Node",
        description: astralDesc,
        images: [],
      },
      {
        name: "Same Name",
        technologies: ["Vue"],
        description: "Second project",
        images: [],
      },
    ];
    fixture.settings = {
      showEducation: false,
      sections: {
        projects: false,
      },
    };

    const migrated = migrateV2ToV3(fixture);

    const summary0 = migrated.projects[0].summary;
    expect(summary0.length).toBeLessThanOrEqual(160);
    // Ensure no unpaired surrogate halves
    expect(summary0).toBe("a".repeat(159));
    expect(migrated.projects[0].id).toBe("same-name");
    expect(migrated.projects[1].id).toBe("same-name-2");
    expect(migrated.settings.showEducation).toBe(false);
    expect(migrated.settings.sections.work).toBe(false);
  });
});
