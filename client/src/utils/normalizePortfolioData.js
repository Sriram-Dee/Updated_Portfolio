import { DEFAULT_THEME_V3 } from "@/theme/presets";

const DEFAULT_TAGLINE = "I build MERN apps and AI-assisted tools.";

const DEFAULT_SECTION_KEYS = [
  "hero",
  "about",
  "skills",
  "work",
  "experience",
  "education",
  "honors",
  "contact",
];

const LEGACY_THEME_KEYS = [
  "primary",
  "secondary",
  "accent",
  "accent-secondary",
  "accent-tertiary",
  "text-primary",
  "text-secondary",
];

function slugify(text, fallback = "item") {
  const normalized = String(text ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/g, "");

  return normalized || fallback;
}

function generateUniqueId(base, usedIds, fallback = "item") {
  const root = slugify(base, fallback);
  if (!usedIds.has(root)) {
    usedIds.add(root);
    return root;
  }
  let suffix = 2;
  while (usedIds.has(`${root}-${suffix}`)) {
    suffix += 1;
  }
  const uniqueId = `${root}-${suffix}`;
  usedIds.add(uniqueId);
  return uniqueId;
}

function collectExistingIds(items) {
  const used = new Set();
  for (const item of items) {
    if (item && typeof item.id === "string" && item.id.trim().length > 0) {
      used.add(item.id.trim());
    }
  }
  return used;
}

function normalizeStringList(value) {
  if (Array.isArray(value)) {
    return value.map((entry) => String(entry ?? "").trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);
  }
  return [];
}

function truncateText(text, maxLength = 160) {
  if (typeof text !== "string") return "";
  const trimmed = text.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return trimmed.slice(0, maxLength).trim();
}

function normalizeArchive(inputData) {
  const existing =
    inputData._archive &&
    typeof inputData._archive === "object" &&
    !Array.isArray(inputData._archive)
      ? inputData._archive
      : {};

  const archive = {};
  for (const key of ["awards", "certifications", "languages", "professional_skills"]) {
    if (Array.isArray(existing[key])) {
      archive[key] = [...existing[key]];
    } else if (Array.isArray(inputData[key])) {
      archive[key] = [...inputData[key]];
    }
  }

  const profileOther =
    existing.profile?.other_portfolio ?? inputData.profile?.other_portfolio;
  if (profileOther !== undefined) {
    archive.profile = { other_portfolio: String(profileOther) };
  }

  const linksOther =
    existing.links?.other_portfolio ?? inputData.links?.other_portfolio;
  if (linksOther !== undefined) {
    archive.links = { other_portfolio: String(linksOther) };
  }

  return archive;
}

function normalizeLegacyTheme(rawTheme) {
  if (!rawTheme || typeof rawTheme !== "object" || Array.isArray(rawTheme)) {
    return undefined;
  }
  const cleaned = {};
  for (const key of LEGACY_THEME_KEYS) {
    if (typeof rawTheme[key] === "string" && rawTheme[key].trim()) {
      cleaned[key] = rawTheme[key].trim();
    }
  }
  return cleaned.primary && cleaned.secondary && cleaned.accent
    ? cleaned
    : undefined;
}

function normalizeSettings(rawSettings) {
  const settings =
    rawSettings && typeof rawSettings === "object" ? rawSettings : {};
  const rawSections =
    settings.sections && typeof settings.sections === "object"
      ? settings.sections
      : {};

  const sections = {};
  for (const key of DEFAULT_SECTION_KEYS) {
    if (typeof rawSections[key] === "boolean") {
      sections[key] = rawSections[key];
    } else if (key === "work" && typeof rawSections.projects === "boolean") {
      sections[key] = rawSections.projects;
    } else {
      sections[key] = true;
    }
  }

  return {
    showEducation:
      typeof settings.showEducation === "boolean"
        ? settings.showEducation
        : true,
    showAchievements:
      typeof settings.showAchievements === "boolean"
        ? settings.showAchievements
        : true,
    sections,
  };
}

/**
 * Pure, idempotent normalizer that upgrades V2 portfolio payloads into the strict V3 schema
 * expected by `/api/portfolio` while leaving valid V3 fields untouched.
 *
 * @param {Record<string, any>} inputData
 * @returns {Record<string, any>}
 */
export function normalizePortfolioData(inputData, options = {}) {
  if (!inputData || typeof inputData !== "object" || Array.isArray(inputData)) {
    return inputData;
  }

  const rawProfile =
    inputData.profile && typeof inputData.profile === "object"
      ? inputData.profile
      : {};

  const profile = {
    name: typeof rawProfile.name === "string" ? rawProfile.name : "",
    title: typeof rawProfile.title === "string" ? rawProfile.title : "",
    tagline:
      typeof rawProfile.tagline === "string" &&
      rawProfile.tagline.trim().length > 0
        ? rawProfile.tagline
        : DEFAULT_TAGLINE,
    email: typeof rawProfile.email === "string" ? rawProfile.email : "",
    phone: typeof rawProfile.phone === "string" ? rawProfile.phone : "",
    location: typeof rawProfile.location === "string" ? rawProfile.location : "",
    summary: typeof rawProfile.summary === "string" ? rawProfile.summary : "",
    avatar: typeof rawProfile.avatar === "string" ? rawProfile.avatar : "",
    github: typeof rawProfile.github === "string" ? rawProfile.github : "",
    linkedin: typeof rawProfile.linkedin === "string" ? rawProfile.linkedin : "",
    twitter: typeof rawProfile.twitter === "string" ? rawProfile.twitter : "",
    website: typeof rawProfile.website === "string" ? rawProfile.website : "",
  };

  const hasAbout =
    inputData.about &&
    typeof inputData.about === "object" &&
    !Array.isArray(inputData.about);
  const about = hasAbout
    ? {
        summary:
          typeof inputData.about.summary === "string"
            ? inputData.about.summary
            : "",
        languages: normalizeStringList(inputData.about.languages),
        professional_skills: normalizeStringList(
          inputData.about.professional_skills,
        ),
      }
    : {
        summary: profile.summary,
        languages: normalizeStringList(inputData.languages),
        professional_skills: normalizeStringList(inputData.professional_skills),
      };

  const rawLinks =
    inputData.links && typeof inputData.links === "object"
      ? inputData.links
      : {};
  const links = {
    website_1: typeof rawLinks.website_1 === "string" ? rawLinks.website_1 : "",
    website_2: typeof rawLinks.website_2 === "string" ? rawLinks.website_2 : "",
  };

  const skills = {};
  if (
    inputData.skills &&
    typeof inputData.skills === "object" &&
    !Array.isArray(inputData.skills)
  ) {
    for (const [category, items] of Object.entries(inputData.skills)) {
      if (!Array.isArray(items)) {
        skills[category] = [];
        continue;
      }
      skills[category] = items
        .map((item) => {
          if (typeof item === "string") {
            const name = item.trim();
            return name ? { name, enabled: true } : null;
          }
          if (item && typeof item === "object") {
            const name = String(item.name ?? "").trim();
            if (!name) return null;
            return {
              name,
              enabled: typeof item.enabled === "boolean" ? item.enabled : true,
            };
          }
          return null;
        })
        .filter(Boolean);
    }
  }

  const rawProjects = Array.isArray(inputData.projects) ? inputData.projects : [];
  const usedProjectIds = collectExistingIds(rawProjects);
  const projects = rawProjects.map((project, index) => {
    const item = project && typeof project === "object" ? project : {};
    const id =
      typeof item.id === "string" && item.id.trim().length > 0
        ? item.id.trim()
        : generateUniqueId(item.name, usedProjectIds, `project-${index + 1}`);
    const description =
      typeof item.description === "string" ? item.description : "";
    const summary =
      typeof item.summary === "string"
        ? item.summary
        : truncateText(description, 160);

    return {
      id,
      name: typeof item.name === "string" ? item.name : "",
      summary,
      description,
      technologies: normalizeStringList(item.technologies),
      period: typeof item.period === "string" ? item.period : "",
      images: Array.isArray(item.images) ? [...item.images] : [],
      demoUrl: typeof item.demoUrl === "string" ? item.demoUrl : "",
      github: typeof item.github === "string" ? item.github : "",
      featured: typeof item.featured === "boolean" ? item.featured : false,
      sortOrder:
        typeof item.sortOrder === "number" &&
        Number.isInteger(item.sortOrder) &&
        item.sortOrder >= 0
          ? item.sortOrder
          : index,
      enabled: typeof item.enabled === "boolean" ? item.enabled : true,
    };
  });

  const rawExperience = Array.isArray(inputData.experience)
    ? inputData.experience
    : [];
  const usedExpIds = collectExistingIds(rawExperience);
  const experience = rawExperience.map((exp, index) => {
    const item = exp && typeof exp === "object" ? exp : {};
    const id =
      typeof item.id === "string" && item.id.trim().length > 0
        ? item.id.trim()
        : generateUniqueId(
            `${item.role ?? ""}-${item.company ?? ""}-${item.period ?? ""}`,
            usedExpIds,
            `experience-${index + 1}`,
          );
    return {
      id,
      role: typeof item.role === "string" ? item.role : "",
      company: typeof item.company === "string" ? item.company : "",
      location: typeof item.location === "string" ? item.location : "",
      period: typeof item.period === "string" ? item.period : "",
      description:
        typeof item.description === "string" ? item.description : "",
      technologies: normalizeStringList(item.technologies),
      enabled: typeof item.enabled === "boolean" ? item.enabled : true,
    };
  });

  const rawEducation = Array.isArray(inputData.education)
    ? inputData.education
    : [];
  const usedEduIds = collectExistingIds(rawEducation);
  const education = rawEducation.map((edu, index) => {
    const item = edu && typeof edu === "object" ? edu : {};
    const id =
      typeof item.id === "string" && item.id.trim().length > 0
        ? item.id.trim()
        : generateUniqueId(
            `${item.institution ?? ""}-${item.degree ?? ""}`,
            usedEduIds,
            `edu-${index + 1}`,
          );
    return {
      id,
      degree: typeof item.degree === "string" ? item.degree : "",
      institution: typeof item.institution === "string" ? item.institution : "",
      location: typeof item.location === "string" ? item.location : "",
      period: typeof item.period === "string" ? item.period : "",
      grade: typeof item.grade === "string" ? item.grade : "",
      description:
        typeof item.description === "string" ? item.description : "",
      logo: typeof item.logo === "string" ? item.logo : "",
      enabled: typeof item.enabled === "boolean" ? item.enabled : true,
    };
  });

  const rawAchievements = Array.isArray(inputData.achievements)
    ? inputData.achievements
    : [];
  const usedAchIds = collectExistingIds(rawAchievements);
  const achievements = rawAchievements.map((ach, index) => {
    const item = ach && typeof ach === "object" ? ach : {};
    const id =
      typeof item.id === "string" && item.id.trim().length > 0
        ? item.id.trim()
        : generateUniqueId(
            `${item.name ?? ""}-${item.issuer ?? ""}`,
            usedAchIds,
            `achievement-${index + 1}`,
          );
    return {
      id,
      name: typeof item.name === "string" ? item.name : "",
      issuer: typeof item.issuer === "string" ? item.issuer : "",
      date: typeof item.date === "string" ? item.date : "",
      link: typeof item.link === "string" ? item.link : "",
      image: typeof item.image === "string" ? item.image : "",
      description:
        typeof item.description === "string" ? item.description : "",
      type:
        item.type === "award" || item.type === "certification"
          ? item.type
          : "certification",
      enabled: typeof item.enabled === "boolean" ? item.enabled : true,
    };
  });

  const hasThemeV3 =
    inputData.themeV3 &&
    typeof inputData.themeV3 === "object" &&
    inputData.themeV3.light &&
    inputData.themeV3.dark;
  const normalizedTheme = normalizeLegacyTheme(inputData.theme);
  const themeV3 = hasThemeV3
    ? {
        preset: inputData.themeV3.preset ?? "midnight-cyan",
        light: { ...inputData.themeV3.light },
        dark: { ...inputData.themeV3.dark },
      }
    : options.preserveMissingThemeV3
      ? undefined
      : {
          preset: DEFAULT_THEME_V3.preset,
          light: { ...DEFAULT_THEME_V3.light },
          dark: normalizedTheme
            ? {
                main: normalizedTheme.primary.toUpperCase(),
                secondary: normalizedTheme.secondary.toUpperCase(),
                accent: normalizedTheme.accent.toUpperCase(),
                ...(normalizedTheme["accent-secondary"]
                  ? { accentSecondary: normalizedTheme["accent-secondary"].toUpperCase() }
                  : {}),
                ...(normalizedTheme["accent-tertiary"]
                  ? { accentTertiary: normalizedTheme["accent-tertiary"].toUpperCase() }
                  : {}),
              }
            : { ...DEFAULT_THEME_V3.dark },
        };

  return {
    profile,
    about,
    links,
    skills,
    projects,
    experience,
    education,
    achievements,
    ...(themeV3 !== undefined ? { themeV3 } : {}),
    ...(normalizedTheme !== undefined ? { theme: normalizedTheme } : {}),
    _archive: normalizeArchive(inputData),
    settings: normalizeSettings(inputData.settings),
  };
}
