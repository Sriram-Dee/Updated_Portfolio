import { z } from "zod";

/**
 * Validates that a URL string is either empty ("") or a well-formed https:// URL.
 * Rejects unsafe schemes such as blob:, javascript:, data:, and http:.
 *
 * @param {string} value
 * @returns {boolean}
 */
function isSafeHttpsUrl(value) {
  if (value === "") return true;
  if (value !== value.trim() || /\s/.test(value)) return false;

  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

/**
 * Schema for optional external/image URLs: allows "" or valid https:// URLs up to 500 chars.
 */
export const safeHttpsUrl = z
  .string()
  .max(500, "URL must be at most 500 characters")
  .refine(isSafeHttpsUrl, {
    message: "Must be a valid https:// URL or empty string",
  });

const requiredHttpsUrl = safeHttpsUrl.refine((val) => val.length > 0, {
  message: "Image URL must be a non-empty https:// URL",
});

/**
 * Schema for 6-digit CSS hex color strings (e.g., #0B1220).
 */
export const hexColorSchema = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Must be a 6-digit hex color (e.g., #0B1220)");

/**
 * Enforces unique `id` values within an array collection without restricting across collections.
 *
 * @param {z.ZodTypeAny} arraySchema
 * @param {string} collectionName
 */
function withUniqueIds(arraySchema, collectionName) {
  return arraySchema.superRefine((items, ctx) => {
    const seen = new Set();
    items.forEach((item, index) => {
      if (seen.has(item.id)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "id"],
          message: `Duplicate id "${item.id}" in ${collectionName}`,
        });
      } else {
        seen.add(item.id);
      }
    });
  });
}

const profileSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(100),
    title: z.string().trim().min(1, "Title is required").max(120),
    tagline: z
      .string()
      .trim()
      .min(1, "Tagline is required")
      .max(160)
      .default("I build MERN apps and AI-assisted tools."),
    email: z.email("Valid email is required").max(254),
    phone: z.string().max(30).optional().default(""),
    location: z.string().max(120).optional().default(""),
    summary: z.string().max(2000).optional().default(""),
    avatar: safeHttpsUrl.optional().default(""),
    github: safeHttpsUrl.optional().default(""),
    linkedin: safeHttpsUrl.optional().default(""),
    twitter: safeHttpsUrl.optional().default(""),
    website: safeHttpsUrl.optional().default(""),
  })
  .strict();

const aboutSchema = z
  .object({
    summary: z.string().max(2000),
    languages: z.array(z.string().trim().min(1).max(50)).max(20).default([]),
    professional_skills: z
      .array(z.string().trim().min(1).max(100))
      .max(30)
      .default([]),
  })
  .strict();

const linksSchema = z
  .object({
    website_1: safeHttpsUrl.optional().default(""),
    website_2: safeHttpsUrl.optional().default(""),
  })
  .strict();

const skillItemSchema = z
  .object({
    name: z.string().trim().min(1, "Skill name is required").max(80),
    enabled: z.boolean().default(true),
  })
  .strict();

const skillsSchema = z
  .record(
    z.string().trim().min(1, "Category name is required").max(80),
    z.array(skillItemSchema).max(50),
  )
  .refine((record) => Object.keys(record).length <= 20, {
    message: "At most 20 skill categories are allowed",
  });

const projectItemSchema = z
  .object({
    id: z.string().trim().min(1, "Project id is required").max(80),
    name: z.string().trim().min(1, "Project name is required").max(120),
    summary: z.string().max(160),
    description: z.string().max(10000),
    technologies: z
      .array(z.string().trim().min(1).max(50))
      .max(30)
      .default([]),
    period: z.string().max(80).optional().default(""),
    images: z.array(requiredHttpsUrl).max(20).default([]),
    demoUrl: safeHttpsUrl.optional().default(""),
    github: safeHttpsUrl.optional().default(""),
    featured: z.boolean().default(false),
    sortOrder: z.number().int().min(0),
    enabled: z.boolean().default(true),
  })
  .strict();

const projectsSchema = withUniqueIds(
  z.array(projectItemSchema).max(200),
  "projects",
).superRefine((items, ctx) => {
  const featuredCount = items.filter((item) => item.featured).length;
  if (featuredCount > 3) {
    ctx.addIssue({
      code: "custom",
      message: `At most 3 projects may be marked as featured (received ${featuredCount})`,
    });
  }
});

const experienceItemSchema = z
  .object({
    id: z.string().trim().min(1, "Experience id is required").max(80),
    role: z.string().trim().min(1, "Role is required").max(120),
    company: z.string().trim().min(1, "Company is required").max(120),
    location: z.string().max(120).optional().default(""),
    period: z.string().trim().min(1, "Period is required").max(80),
    description: z.string().max(5000).optional().default(""),
    technologies: z
      .array(z.string().trim().min(1).max(50))
      .max(30)
      .optional()
      .default([]),
    enabled: z.boolean().default(true),
  })
  .strict();

const experienceSchema = withUniqueIds(
  z.array(experienceItemSchema).max(50),
  "experience",
);

const educationItemSchema = z
  .object({
    id: z.string().trim().min(1, "Education id is required").max(80),
    degree: z.string().trim().min(1, "Degree is required").max(160),
    institution: z.string().trim().min(1, "Institution is required").max(160),
    location: z.string().max(120).optional().default(""),
    period: z.string().trim().min(1, "Period is required").max(80),
    grade: z.string().max(40).optional().default(""),
    description: z.string().max(2000).optional().default(""),
    logo: safeHttpsUrl.optional().default(""),
    enabled: z.boolean().default(true),
  })
  .strict();

const educationSchema = withUniqueIds(
  z.array(educationItemSchema).max(20),
  "education",
);

const achievementItemSchema = z
  .object({
    id: z.string().trim().min(1, "Achievement id is required").max(80),
    name: z.string().trim().min(1, "Achievement name is required").max(160),
    issuer: z.string().trim().min(1, "Issuer is required").max(160),
    date: z.string().max(60).optional().default(""),
    link: safeHttpsUrl.optional().default(""),
    image: safeHttpsUrl.optional().default(""),
    description: z.string().max(2000).optional().default(""),
    type: z.enum(["award", "certification"]).default("certification"),
    enabled: z.boolean().default(true),
  })
  .strict();

const achievementsSchema = withUniqueIds(
  z.array(achievementItemSchema).max(100),
  "achievements",
);

const themePaletteSchema = z
  .object({
    main: hexColorSchema,
    secondary: hexColorSchema,
    accent: hexColorSchema,
    accentSecondary: hexColorSchema.optional(),
    accentTertiary: hexColorSchema.optional(),
  })
  .strict();

const themeV3Schema = z
  .object({
    preset: z
      .enum([
        "midnight-cyan",
        "ember",
        "forest-mint",
        "violet-dusk",
        "slate-lime",
        "custom",
      ])
      .default("midnight-cyan"),
    light: themePaletteSchema,
    dark: themePaletteSchema,
  })
  .strict();

const legacyThemeSchema = z
  .object({
    primary: hexColorSchema,
    secondary: hexColorSchema,
    accent: hexColorSchema,
    "accent-secondary": hexColorSchema.optional(),
    "accent-tertiary": hexColorSchema.optional(),
    "text-primary": hexColorSchema.optional(),
    "text-secondary": hexColorSchema.optional(),
  })
  .strict();

const archiveSchema = z
  .object({
    awards: z.array(z.string().max(500)).optional(),
    certifications: z.array(z.string().max(500)).optional(),
    languages: z.array(z.string().max(50)).optional(),
    professional_skills: z.array(z.string().max(100)).optional(),
    profile: z
      .object({
        other_portfolio: z.string().max(500).optional(),
      })
      .strict()
      .optional(),
    links: z
      .object({
        other_portfolio: z.string().max(500).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

const sectionsSettingsSchema = z
  .object({
    hero: z.boolean().default(true),
    about: z.boolean().default(true),
    skills: z.boolean().default(true),
    work: z.boolean().default(true),
    experience: z.boolean().default(true),
    education: z.boolean().default(true),
    honors: z.boolean().default(true),
    contact: z.boolean().default(true),
  })
  .strict();

const settingsSchema = z
  .object({
    showEducation: z.boolean().default(true),
    showAchievements: z.boolean().default(true),
    sections: sectionsSettingsSchema.optional().default({
      hero: true,
      about: true,
      skills: true,
      work: true,
      experience: true,
      education: true,
      honors: true,
      contact: true,
    }),
  })
  .strict();

/**
 * Strict V3 portfolio document schema for stored JSON validation.
 */
export const portfolioSchema = z
  .object({
    profile: profileSchema,
    about: aboutSchema,
    links: linksSchema,
    skills: skillsSchema,
    projects: projectsSchema,
    experience: experienceSchema,
    education: educationSchema,
    achievements: achievementsSchema,
    themeV3: themeV3Schema,
    theme: legacyThemeSchema.optional(),
    _archive: archiveSchema.optional().default({}),
    settings: settingsSchema,
  })
  .strict();

/**
 * Contact form submission payload schema with optional honeypot `website` field.
 */
export const contactPayloadSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(100),
    email: z.email("Valid email is required").max(254),
    message: z.string().trim().min(1, "Message is required").max(2000),
    website: z.string().max(200).optional().default(""),
  })
  .strict();

/**
 * Admin login payload schema.
 */
export const loginPayloadSchema = z
  .object({
    password: z.string().min(1, "Password is required").max(256),
  })
  .strict();

/**
 * Safely validates a portfolio payload against the V3 schema without throwing.
 *
 * @param {unknown} data
 * @returns {import("zod").ZodSafeParseResult<z.infer<typeof portfolioSchema>>}
 */
export function validatePortfolio(data) {
  return portfolioSchema.safeParse(data);
}
