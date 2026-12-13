import { describe, test, expect } from "@jest/globals";
import {
  portfolioSchema,
  contactPayloadSchema,
  loginPayloadSchema,
  safeHttpsUrl,
  hexColorSchema,
  validatePortfolio,
} from "../../api/schema.js";

function createValidV3Portfolio() {
  return {
    profile: {
      name: "Sriram R",
      title: "Junior Fullstack Developer",
      tagline: "I build MERN apps and AI-assisted tools.",
      email: "sriram14jeeva12@gmail.com",
      phone: "+91 8667286277",
      location: "Cuddalore, India",
      summary: "Full-Stack Developer building MERN and AI-assisted web apps.",
      avatar: "https://res.cloudinary.com/demo/image/upload/avatar.jpg",
      github: "https://github.com/Sriram-Dee",
      linkedin: "https://www.linkedin.com/in/sriram-r-14s26d2019l",
      twitter: "",
      website: "https://example.com",
    },
    about: {
      summary: "Full-Stack Developer building MERN and AI-assisted web apps.",
      languages: ["Tamil", "English"],
      professional_skills: [
        "Full-Stack Application Development",
        "Analytical Thinking & Problem Solving",
      ],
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
      Backend: [{ name: "Node.js", enabled: true }],
    },
    projects: [
      {
        id: "draco-fitness",
        name: "Draco Fitness",
        summary: "AI-native fitness platform with Recharts analytics.",
        description:
          "A comprehensive fitness platform.\n• Built with React and Tailwind\n• Designed with Stitch",
        technologies: ["React.js", "Tailwind CSS", "Vite"],
        period: "Feb 2026",
        images: ["https://res.cloudinary.com/demo/image/upload/p1.jpg"],
        demoUrl: "https://sriram-dee.github.io/draco-fitness-app/",
        github: "https://github.com/Sriram-Dee/draco-fitness-app",
        featured: true,
        sortOrder: 0,
        enabled: true,
      },
      {
        id: "vr-analytics",
        name: "Real-Time VR Analytics",
        summary: "Unity WebGL and WebSocket streaming dashboard.",
        description: "Low-latency eye-tracking analytics dashboard.",
        technologies: ["React.js", "Node.js", "WebSockets"],
        period: "2024",
        images: [],
        demoUrl: "",
        github: "",
        featured: false,
        sortOrder: 1,
        enabled: true,
      },
    ],
    experience: [
      {
        id: "exp-1",
        role: "Junior Software Engineer",
        company: "Hema's Enterprise Pvt Ltd",
        location: "Cuddalore",
        period: "March 2024 – Present",
        description: "Architected secure MERN applications with JWT and RBAC.",
        technologies: ["React.js", "Node.js", "Docker"],
        enabled: true,
      },
    ],
    education: [
      {
        id: "edu-1",
        degree: "Master of Computer Applications",
        institution: "Madras University",
        location: "Chennai, India",
        period: "2025 - Present",
        grade: "",
        description: "Focus on computer applications and modern IT.",
        logo: "https://res.cloudinary.com/demo/image/upload/edu.jpg",
        enabled: true,
      },
    ],
    achievements: [
      {
        id: "ach-1",
        name: "Rising Star Award",
        issuer: "Hema's Enterprise Pvt Ltd",
        date: "2025-03-16",
        link: "https://example.com/verify/1",
        image: "https://res.cloudinary.com/demo/image/upload/award.jpg",
        description: "Recognition for outstanding performance",
        type: "award",
        enabled: true,
      },
    ],
    themeV3: {
      preset: "midnight-cyan",
      light: {
        main: "#F5F8FC",
        secondary: "#E2E9F3",
        accent: "#0E708A",
        accentSecondary: "#2DD4BF",
        accentTertiary: "#F472B6",
      },
      dark: {
        main: "#0B1220",
        secondary: "#162033",
        accent: "#22D3EE",
        accentSecondary: "#2DD4BF",
        accentTertiary: "#F472B6",
      },
    },
    theme: {
      primary: "#030712",
      secondary: "#0f172a",
      accent: "#8b5cf6",
      "accent-secondary": "#2dd4bf",
      "accent-tertiary": "#f472b6",
      "text-primary": "#F0FDF4",
      "text-secondary": "#94a3b8",
    },
    _archive: {
      awards: ["Rising Star Award (2025)"],
      certifications: ["Front-End Development (Login-360)"],
      languages: ["Tamil", "English"],
      professional_skills: ["Full-Stack Application Development"],
      profile: { other_portfolio: "https://old-portfolio.example.com/" },
      links: { other_portfolio: "https://your-v1-portfolio.com" },
    },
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
}

describe("V3 Portfolio Zod Schema (DM-01)", () => {
  describe("R1: Valid V3 portfolio document", () => {
    test("parses a complete valid V3 document cleanly without stripping defined fields", () => {
      const validDoc = createValidV3Portfolio();
      const parsed = portfolioSchema.parse(validDoc);

      expect(parsed).toEqual(validDoc);
      expect(parsed.profile.phone).toBe("+91 8667286277");
      expect(parsed._archive.languages).toEqual(["Tamil", "English"]);
      expect(parsed._archive.professional_skills).toEqual([
        "Full-Stack Application Development",
      ]);

      const result = validatePortfolio(validDoc);
      expect(result.success).toBe(true);
      expect(result.data).toEqual(validDoc);
    });

    test("applies safe defaults for optional nested fields", () => {
      const doc = createValidV3Portfolio();
      delete doc.profile.phone;
      delete doc.profile.twitter;
      delete doc.projects[0].github;
      delete doc._archive;

      const parsed = portfolioSchema.parse(doc);
      expect(parsed.profile.phone).toBe("");
      expect(parsed.profile.twitter).toBe("");
      expect(parsed.projects[0].github).toBe("");
      expect(parsed._archive).toEqual({});
    });
  });

  describe("R3.1: Strict unknown field rejection", () => {
    test("rejects unknown fields at root", () => {
      const doc = { ...createValidV3Portfolio(), extraField: true };
      const result = validatePortfolio(doc);
      expect(result.success).toBe(false);
    });

    test("rejects unknown fields inside nested objects", () => {
      const nestedMutations = [
        (d) => ({ ...d, profile: { ...d.profile, hasPhone: true } }),
        (d) => ({ ...d, about: { ...d.about, extra: 1 } }),
        (d) => ({ ...d, links: { ...d.links, other_portfolio: "https://a.com" } }),
        (d) => ({
          ...d,
          skills: { Frontend: [{ name: "React", enabled: true, level: 99 }] },
        }),
        (d) => ({
          ...d,
          projects: [{ ...d.projects[0], unknownKey: "x" }],
        }),
        (d) => ({
          ...d,
          experience: [{ ...d.experience[0], unknownKey: "x" }],
        }),
        (d) => ({
          ...d,
          education: [{ ...d.education[0], unknownKey: "x" }],
        }),
        (d) => ({
          ...d,
          achievements: [{ ...d.achievements[0], unknownKey: "x" }],
        }),
        (d) => ({
          ...d,
          themeV3: {
            ...d.themeV3,
            light: { ...d.themeV3.light, extraColor: "#000000" },
          },
        }),
        (d) => ({
          ...d,
          settings: {
            ...d.settings,
            sections: { ...d.settings.sections, unknownSection: true },
          },
        }),
      ];

      for (const mutate of nestedMutations) {
        const result = validatePortfolio(mutate(createValidV3Portfolio()));
        expect(result.success).toBe(false);
      }
    });
  });

  describe("R1 & R3.6: Featured project limit (max 3)", () => {
    test("allows up to 3 featured projects", () => {
      const doc = createValidV3Portfolio();
      doc.projects = [0, 1, 2, 3].map((i) => ({
        ...doc.projects[0],
        id: `proj-${i}`,
        name: `Project ${i}`,
        featured: i < 3,
        sortOrder: i,
      }));

      const result = validatePortfolio(doc);
      expect(result.success).toBe(true);
    });

    test("rejects more than 3 projects with featured: true with a descriptive error", () => {
      const doc = createValidV3Portfolio();
      doc.projects = [0, 1, 2, 3].map((i) => ({
        ...doc.projects[0],
        id: `proj-${i}`,
        name: `Project ${i}`,
        featured: true,
        sortOrder: i,
      }));

      const result = validatePortfolio(doc);
      expect(result.success).toBe(false);
      const messages = result.error.issues.map((issue) => issue.message).join(" ");
      expect(messages).toMatch(/3/);
      expect(messages.toLowerCase()).toMatch(/featured/);
    });
  });

  describe("R3.3: Safe HTTPS URL validation", () => {
    test("safeHttpsUrl accepts valid https: URLs and empty string", () => {
      expect(safeHttpsUrl.safeParse("https://example.com/path?a=1").success).toBe(
        true,
      );
      expect(safeHttpsUrl.safeParse("").success).toBe(true);
    });

    test("safeHttpsUrl rejects blob:, javascript:, data:, http:, and malformed URLs", () => {
      const unsafeUrls = [
        "blob:https://updated-portfolio-nine-self.vercel.app/487bc0c3",
        "javascript:alert(1)",
        "data:text/html,<script>alert(1)</script>",
        "http://verify.skilljar.com/c/k7y6p5tyd9gr",
        "not-a-url",
        `https://example.com/${"a".repeat(500)}`,
      ];

      for (const url of unsafeUrls) {
        expect(safeHttpsUrl.safeParse(url).success).toBe(false);
      }
    });

    test("rejects unsafe URLs in portfolio image and link fields", () => {
      const urlSetters = [
        (d, u) => ({ ...d, profile: { ...d.profile, avatar: u } }),
        (d, u) => ({ ...d, profile: { ...d.profile, github: u } }),
        (d, u) => ({ ...d, links: { ...d.links, website_1: u } }),
        (d, u) => ({
          ...d,
          projects: [{ ...d.projects[0], images: [u] }],
        }),
        (d, u) => ({
          ...d,
          projects: [{ ...d.projects[0], demoUrl: u }],
        }),
        (d, u) => ({
          ...d,
          projects: [{ ...d.projects[0], github: u }],
        }),
        (d, u) => ({
          ...d,
          education: [{ ...d.education[0], logo: u }],
        }),
        (d, u) => ({
          ...d,
          achievements: [{ ...d.achievements[0], link: u }],
        }),
        (d, u) => ({
          ...d,
          achievements: [{ ...d.achievements[0], image: u }],
        }),
      ];

      const unsafe = [
        "blob:https://example.com/123",
        "javascript:alert(1)",
        "data:image/png;base64,AAAA",
        "http://example.com",
      ];

      for (const setter of urlSetters) {
        for (const badUrl of unsafe) {
          const result = validatePortfolio(setter(createValidV3Portfolio(), badUrl));
          expect(result.success).toBe(false);
        }
      }
    });

    test("rejects empty string inside projects[].images[]", () => {
      const doc = createValidV3Portfolio();
      doc.projects[0].images = [""];
      expect(validatePortfolio(doc).success).toBe(false);
    });
  });

  describe("R3.5: Unique IDs per collection", () => {
    test("rejects duplicate ids in projects, experience, education, or achievements", () => {
      const docProjects = createValidV3Portfolio();
      docProjects.projects = [
        { ...docProjects.projects[0], id: "dup-id", sortOrder: 0 },
        { ...docProjects.projects[1], id: "dup-id", sortOrder: 1 },
      ];
      expect(validatePortfolio(docProjects).success).toBe(false);

      const docExp = createValidV3Portfolio();
      docExp.experience = [
        { ...docExp.experience[0], id: "dup-exp" },
        { ...docExp.experience[0], id: "dup-exp" },
      ];
      expect(validatePortfolio(docExp).success).toBe(false);

      const docEdu = createValidV3Portfolio();
      docEdu.education = [
        { ...docEdu.education[0], id: "dup-edu" },
        { ...docEdu.education[0], id: "dup-edu" },
      ];
      expect(validatePortfolio(docEdu).success).toBe(false);

      const docAch = createValidV3Portfolio();
      docAch.achievements = [
        { ...docAch.achievements[0], id: "dup-ach" },
        { ...docAch.achievements[0], id: "dup-ach" },
      ];
      expect(validatePortfolio(docAch).success).toBe(false);
    });

    test("allows same id across different collections", () => {
      const doc = createValidV3Portfolio();
      doc.projects[0].id = "shared-1";
      doc.experience[0].id = "shared-1";
      expect(validatePortfolio(doc).success).toBe(true);
    });
  });

  describe("R3.4: Hex color validation in themeV3", () => {
    test("hexColorSchema accepts 6-digit hex and rejects invalid formats", () => {
      expect(hexColorSchema.safeParse("#0B1220").success).toBe(true);
      expect(hexColorSchema.safeParse("#a3e635").success).toBe(true);

      for (const bad of ["#FFF", "0B1220", "#12345G", "rgb(0,0,0)", ""]) {
        expect(hexColorSchema.safeParse(bad).success).toBe(false);
      }
    });

    test("rejects invalid hex colors in themeV3 light/dark palettes", () => {
      const docLight = createValidV3Portfolio();
      docLight.themeV3.light.accent = "#089";
      expect(validatePortfolio(docLight).success).toBe(false);

      const docDark = createValidV3Portfolio();
      docDark.themeV3.dark.main = "rgb(11, 18, 32)";
      expect(validatePortfolio(docDark).success).toBe(false);
    });
  });

  describe("R3.2: Array & string bounds", () => {
    test("rejects legacy string skills and >20 categories", () => {
      const docLegacySkill = createValidV3Portfolio();
      docLegacySkill.skills = { Frontend: ["React.js"] };
      expect(validatePortfolio(docLegacySkill).success).toBe(false);

      const docTooManyCats = createValidV3Portfolio();
      docTooManyCats.skills = Object.fromEntries(
        Array.from({ length: 21 }, (_, i) => [
          `Cat${i}`,
          [{ name: "Skill", enabled: true }],
        ]),
      );
      expect(validatePortfolio(docTooManyCats).success).toBe(false);
    });

    test("rejects invalid achievement type", () => {
      const doc = createValidV3Portfolio();
      doc.achievements[0].type = "badge";
      expect(validatePortfolio(doc).success).toBe(false);
    });
  });
});

describe("Contact and Login Payload Schemas (DM-01)", () => {
  test("contactPayloadSchema accepts valid payload with or without honeypot website", () => {
    const withoutHoneypot = contactPayloadSchema.safeParse({
      name: "Jane Doe",
      email: "jane@example.com",
      message: "Hello, let's collaborate!",
    });
    expect(withoutHoneypot.success).toBe(true);
    expect(withoutHoneypot.data.website).toBe("");

    const withHoneypot = contactPayloadSchema.safeParse({
      name: "Bot",
      email: "bot@example.com",
      message: "Spam",
      website: "https://spam.example.com",
    });
    expect(withHoneypot.success).toBe(true);
    expect(withHoneypot.data.website).toBe("https://spam.example.com");
  });

  test("contactPayloadSchema rejects empty, invalid email, oversized, or unknown fields", () => {
    expect(
      contactPayloadSchema.safeParse({
        name: "   ",
        email: "jane@example.com",
        message: "Hi",
      }).success,
    ).toBe(false);

    expect(
      contactPayloadSchema.safeParse({
        name: "Jane",
        email: "not-an-email",
        message: "Hi",
      }).success,
    ).toBe(false);

    expect(
      contactPayloadSchema.safeParse({
        name: "a".repeat(101),
        email: "jane@example.com",
        message: "Hi",
      }).success,
    ).toBe(false);

    expect(
      contactPayloadSchema.safeParse({
        name: "Jane",
        email: "jane@example.com",
        message: "a".repeat(2001),
      }).success,
    ).toBe(false);

    expect(
      contactPayloadSchema.safeParse({
        name: "Jane",
        email: "jane@example.com",
        message: "Hi",
        website: "a".repeat(201),
      }).success,
    ).toBe(false);

    expect(
      contactPayloadSchema.safeParse({
        name: "Jane",
        email: "jane@example.com",
        message: "Hi",
        extra: "nope",
      }).success,
    ).toBe(false);
  });

  test("loginPayloadSchema accepts valid password and rejects empty or unknown fields", () => {
    expect(loginPayloadSchema.safeParse({ password: "my-password" }).success).toBe(
      true,
    );
    expect(loginPayloadSchema.safeParse({ password: "" }).success).toBe(false);
    expect(
      loginPayloadSchema.safeParse({ password: "a".repeat(257) }).success,
    ).toBe(false);
    expect(
      loginPayloadSchema.safeParse({ password: "secret", extra: true }).success,
    ).toBe(false);
  });
});
