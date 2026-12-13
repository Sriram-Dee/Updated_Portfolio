import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_TAGLINE = "I build MERN apps and AI-assisted tools.";

export const DEFAULT_THEME_V3 = {
  preset: "midnight-cyan",
  light: {
    main: "#F5F8FC",
    secondary: "#E2E9F3",
    accent: "#0E708A",
    accentSecondary: "#0F766E",
    accentTertiary: "#BE185D",
  },
  dark: {
    main: "#0B1220",
    secondary: "#162033",
    accent: "#22D3EE",
    accentSecondary: "#2DD4BF",
    accentTertiary: "#F472B6",
  },
};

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

/**
 * Truncates text to at most `maxLength` code points and UTF-16 code units
 * without splitting surrogate pairs (e.g. emojis).
 *
 * @param {unknown} text
 * @param {number} [maxLength=160]
 * @returns {string}
 */
export function truncateSurrogateSafe(text, maxLength = 160) {
  if (typeof text !== "string" || text.length === 0) return "";
  const trimmed = text.trim();
  if (trimmed.length === 0) return "";

  let result = "";
  let codePointCount = 0;

  for (const ch of Array.from(trimmed)) {
    if (codePointCount >= maxLength || result.length + ch.length > maxLength) {
      break;
    }
    result += ch;
    codePointCount += 1;
  }

  return result.trim();
}

/**
 * Produces a deterministic URL-safe slug from text.
 *
 * @param {unknown} text
 * @param {string} [fallback="item"]
 * @returns {string}
 */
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

/**
 * Generates a unique deterministic ID within `usedIds`.
 *
 * @param {unknown} base
 * @param {Set<string>} usedIds
 * @param {string} [fallback="item"]
 * @returns {string}
 */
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

function clonePalette(palette) {
  const cloned = {
    main: palette.main,
    secondary: palette.secondary,
    accent: palette.accent,
  };
  if (palette.accentSecondary !== undefined) {
    cloned.accentSecondary = palette.accentSecondary;
  }
  if (palette.accentTertiary !== undefined) {
    cloned.accentTertiary = palette.accentTertiary;
  }
  return cloned;
}

function cloneThemeV3(themeV3) {
  return {
    preset: themeV3.preset ?? "midnight-cyan",
    light: clonePalette(themeV3.light),
    dark: clonePalette(themeV3.dark),
  };
}

function buildArchive(inputData) {
  const existing =
    inputData._archive &&
    typeof inputData._archive === "object" &&
    !Array.isArray(inputData._archive)
      ? inputData._archive
      : {};

  const archive = {};

  if (Array.isArray(existing.awards)) {
    archive.awards = [...existing.awards];
  } else if (Array.isArray(inputData.awards)) {
    archive.awards = [...inputData.awards];
  }

  if (Array.isArray(existing.certifications)) {
    archive.certifications = [...existing.certifications];
  } else if (Array.isArray(inputData.certifications)) {
    archive.certifications = [...inputData.certifications];
  }

  if (Array.isArray(existing.languages)) {
    archive.languages = [...existing.languages];
  } else if (Array.isArray(inputData.languages)) {
    archive.languages = [...inputData.languages];
  }

  if (Array.isArray(existing.professional_skills)) {
    archive.professional_skills = [...existing.professional_skills];
  } else if (Array.isArray(inputData.professional_skills)) {
    archive.professional_skills = [...inputData.professional_skills];
  }

  const existingProfileOther = existing.profile?.other_portfolio;
  const inputProfileOther = inputData.profile?.other_portfolio;
  if (existingProfileOther !== undefined) {
    archive.profile = { other_portfolio: existingProfileOther };
  } else if (inputProfileOther !== undefined) {
    archive.profile = { other_portfolio: inputProfileOther };
  }

  const existingLinksOther = existing.links?.other_portfolio;
  const inputLinksOther = inputData.links?.other_portfolio;
  if (existingLinksOther !== undefined) {
    archive.links = { other_portfolio: existingLinksOther };
  } else if (inputLinksOther !== undefined) {
    archive.links = { other_portfolio: inputLinksOther };
  }

  return archive;
}

function normalizeSkills(rawSkills) {
  if (!rawSkills || typeof rawSkills !== "object" || Array.isArray(rawSkills)) {
    return {};
  }

  const normalized = {};
  for (const [category, items] of Object.entries(rawSkills)) {
    if (!Array.isArray(items)) {
      normalized[category] = [];
      continue;
    }

    normalized[category] = items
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
  return normalized;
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

function normalizeProjects(rawProjects) {
  const list = Array.isArray(rawProjects) ? rawProjects : [];
  const usedIds = collectExistingIds(list);

  return list.map((project, index) => {
    const item = project && typeof project === "object" ? project : {};
    const hasId = typeof item.id === "string" && item.id.trim().length > 0;
    const id = hasId
      ? item.id.trim()
      : generateUniqueId(item.name, usedIds, `project-${index + 1}`);

    const description =
      typeof item.description === "string" ? item.description : "";
    const summary =
      typeof item.summary === "string"
        ? item.summary
        : truncateSurrogateSafe(description, 160);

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
}

function normalizeExperience(rawExperience) {
  const list = Array.isArray(rawExperience) ? rawExperience : [];
  const usedIds = collectExistingIds(list);

  return list.map((exp, index) => {
    const item = exp && typeof exp === "object" ? exp : {};
    const hasId = typeof item.id === "string" && item.id.trim().length > 0;
    const id = hasId
      ? item.id.trim()
      : generateUniqueId(
          `${item.role ?? ""}-${item.company ?? ""}-${item.period ?? ""}`,
          usedIds,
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
}

function normalizeEducation(rawEducation) {
  const list = Array.isArray(rawEducation) ? rawEducation : [];
  const usedIds = collectExistingIds(list);

  return list.map((edu, index) => {
    const item = edu && typeof edu === "object" ? edu : {};
    const hasId = typeof item.id === "string" && item.id.trim().length > 0;
    const id = hasId
      ? item.id.trim()
      : generateUniqueId(
          `${item.institution ?? ""}-${item.degree ?? ""}`,
          usedIds,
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
}

function normalizeAchievements(rawAchievements) {
  const list = Array.isArray(rawAchievements) ? rawAchievements : [];
  const usedIds = collectExistingIds(list);

  return list.map((ach, index) => {
    const item = ach && typeof ach === "object" ? ach : {};
    const hasId = typeof item.id === "string" && item.id.trim().length > 0;
    const id = hasId
      ? item.id.trim()
      : generateUniqueId(
          `${item.name ?? ""}-${item.issuer ?? ""}`,
          usedIds,
          `achievement-${index + 1}`,
        );

    const type =
      item.type === "award" || item.type === "certification"
        ? item.type
        : "certification";

    return {
      id,
      name: typeof item.name === "string" ? item.name : "",
      issuer: typeof item.issuer === "string" ? item.issuer : "",
      date: typeof item.date === "string" ? item.date : "",
      link: typeof item.link === "string" ? item.link : "",
      image: typeof item.image === "string" ? item.image : "",
      description:
        typeof item.description === "string" ? item.description : "",
      type,
      enabled: typeof item.enabled === "boolean" ? item.enabled : true,
    };
  });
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
 * Pure, idempotent V2-to-V3 portfolio data transformation.
 *
 * @param {Record<string, any>} inputData
 * @returns {Record<string, any>}
 */
export function migrateV2ToV3(inputData) {
  if (!inputData || typeof inputData !== "object" || Array.isArray(inputData)) {
    throw new TypeError("Portfolio data must be a JSON object");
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

  const hasExistingAbout =
    inputData.about &&
    typeof inputData.about === "object" &&
    !Array.isArray(inputData.about);

  const about = hasExistingAbout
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

  const themeV3 =
    inputData.themeV3 &&
    typeof inputData.themeV3 === "object" &&
    inputData.themeV3.light &&
    inputData.themeV3.dark
      ? cloneThemeV3(inputData.themeV3)
      : cloneThemeV3(DEFAULT_THEME_V3);

  const migrated = {
    profile,
    about,
    links,
    skills: normalizeSkills(inputData.skills),
    projects: normalizeProjects(inputData.projects),
    experience: normalizeExperience(inputData.experience),
    education: normalizeEducation(inputData.education),
    achievements: normalizeAchievements(inputData.achievements),
    themeV3,
    ...(inputData.theme !== undefined ? { theme: { ...inputData.theme } } : {}),
    _archive: buildArchive(inputData),
    settings: normalizeSettings(inputData.settings),
  };

  return migrated;
}

/**
 * Inspects portfolio data and reports known legacy anomalies without mutating them.
 *
 * @param {Record<string, any>} data
 * @returns {Array<{ severity: string, code: string, field: string, item: string, message: string }>}
 */
export function findLegacyDataIssues(data) {
  const issues = [];
  if (!data || typeof data !== "object") return issues;

  const checkUrlField = (url, field, item) => {
    if (typeof url !== "string" || url.trim() === "") return;
    if (url.startsWith("blob:")) {
      issues.push({
        severity: "warning",
        code: "BLOB_IMAGE_URL",
        field,
        item,
        message: `${item} (${field}): blob: image URL (${url}) cannot load for visitors (needs re-upload in Admin).`,
      });
    } else if (url.startsWith("http://")) {
      issues.push({
        severity: "warning",
        code: "INSECURE_HTTP_URL",
        field,
        item,
        message: `${item} (${field}): uses insecure http:// scheme (${url}) instead of https://.`,
      });
    }
  };

  const profile = data.profile || {};
  checkUrlField(profile.avatar, "profile.avatar", profile.name || "Profile");
  checkUrlField(profile.github, "profile.github", profile.name || "Profile");
  checkUrlField(profile.linkedin, "profile.linkedin", profile.name || "Profile");
  checkUrlField(profile.twitter, "profile.twitter", profile.name || "Profile");
  checkUrlField(profile.website, "profile.website", profile.name || "Profile");

  const links = data.links || {};
  checkUrlField(links.website_1, "links.website_1", "Links");
  checkUrlField(links.website_2, "links.website_2", "Links");

  const projects = Array.isArray(data.projects) ? data.projects : [];
  projects.forEach((project, idx) => {
    const label = project.name || `projects[${idx}]`;
    const images = Array.isArray(project.images) ? project.images : [];
    images.forEach((imgUrl, imgIdx) => {
      checkUrlField(imgUrl, `projects[${idx}].images[${imgIdx}]`, label);
    });
    checkUrlField(project.demoUrl, `projects[${idx}].demoUrl`, label);
    checkUrlField(project.github, `projects[${idx}].github`, label);

    if (
      typeof project.demoUrl === "string" &&
      typeof project.github === "string" &&
      project.demoUrl &&
      project.github
    ) {
      const ghPagesMatch = project.demoUrl.match(
        /^https?:\/\/[^/]+\.github\.io\/([^/?#]+)/i,
      );
      const ghRepoMatch = project.github.match(
        /^https?:\/\/github\.com\/[^/]+\/([^/?#]+)/i,
      );
      if (ghPagesMatch && ghRepoMatch) {
        const demoRepo = ghPagesMatch[1].replace(/\.git$/i, "");
        const githubRepo = ghRepoMatch[1].replace(/\.git$/i, "");
        if (demoRepo.toLowerCase() !== githubRepo.toLowerCase()) {
          issues.push({
            severity: "warning",
            code: "REPO_NAME_MISMATCH",
            field: `projects[${idx}].github`,
            item: label,
            message: `${label} (projects[${idx}]): github repo (${githubRepo} in ${project.github}) differs from demoUrl/pinned repo (${demoRepo}).`,
          });
        }
      }
    }
  });

  const education = Array.isArray(data.education) ? data.education : [];
  education.forEach((edu, idx) => {
    checkUrlField(
      edu.logo,
      `education[${idx}].logo`,
      edu.institution || `education[${idx}]`,
    );
  });

  const achievements = Array.isArray(data.achievements) ? data.achievements : [];
  achievements.forEach((ach, idx) => {
    const label = ach.name?.trim() || `achievements[${idx}]`;
    checkUrlField(ach.image, `achievements[${idx}].image`, label);
    checkUrlField(ach.link, `achievements[${idx}].link`, label);
  });

  return issues;
}

function buildMigrationSummary(inputData, migrated) {
  const skillCategories = Object.keys(migrated.skills).length;
  const skillCount = Object.values(migrated.skills).reduce(
    (sum, list) => sum + list.length,
    0,
  );
  const archivedKeys = Object.keys(migrated._archive);

  return [
    `profile.tagline: ${inputData.profile?.tagline ? "preserved" : `added default ("${migrated.profile.tagline}")`}`,
    `about: ${inputData.about ? "preserved" : `built from summary + ${migrated.about.languages.length} languages + ${migrated.about.professional_skills.length} professional_skills`}`,
    `skills: normalized ${skillCount} entries across ${skillCategories} categories to { name, enabled }`,
    `projects: normalized ${migrated.projects.length} projects (id, summary <=160 chars, technologies[], featured, sortOrder, enabled)`,
    `experience: normalized ${migrated.experience.length} entries (id, enabled, technologies[])`,
    `education: normalized ${migrated.education.length} entries (id, enabled)`,
    `achievements: normalized ${migrated.achievements.length} entries (id, type, enabled)`,
    `themeV3: ${inputData.themeV3 ? "preserved" : `initialized "${migrated.themeV3.preset}"`} (legacy theme ${migrated.theme ? "preserved untouched" : "absent"})`,
    `_archive: ${archivedKeys.length > 0 ? archivedKeys.join(", ") : "empty"}`,
    `settings: showEducation=${migrated.settings.showEducation}, showAchievements=${migrated.settings.showAchievements}, sections(${Object.keys(migrated.settings.sections).length})`,
  ];
}

/**
 * Parses CLI flags for `server/migrate-v3.js`.
 *
 * @param {string[]} argv
 * @returns {{ dryRun: boolean, inputPath: string, backupDir: string | null }}
 */
export function parseCliArgs(argv) {
  let dryRun = false;
  let inputPath = path.resolve(__dirname, "data.json");
  let backupDir = null;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg === "--input") {
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("Missing value for --input");
      }
      inputPath = path.resolve(next);
      i += 1;
    } else if (arg.startsWith("--input=")) {
      inputPath = path.resolve(arg.slice("--input=".length));
    } else if (arg === "--backup-dir") {
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("Missing value for --backup-dir");
      }
      backupDir = path.resolve(next);
      i += 1;
    } else if (arg.startsWith("--backup-dir=")) {
      backupDir = path.resolve(arg.slice("--backup-dir=".length));
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return { dryRun, inputPath, backupDir };
}

/**
 * Executes V2-to-V3 migration against a JSON file on disk.
 */
export async function runMigration({
  inputPath = path.resolve(__dirname, "data.json"),
  backupDir = null,
  dryRun = false,
  logger = console,
} = {}) {
  const resolvedInput = path.resolve(inputPath);
  const rawInput = await fs.readFile(resolvedInput, "utf-8");
  const inputData = JSON.parse(rawInput);

  const migrated = migrateV2ToV3(inputData);
  const issues = findLegacyDataIssues(migrated);
  const summaryLines = buildMigrationSummary(inputData, migrated);

  if (dryRun) {
    logger.log(`[dry-run] Planned migration for ${resolvedInput}:`);
  } else {
    const resolvedBackupDir = backupDir
      ? path.resolve(backupDir)
      : path.dirname(resolvedInput);
    await fs.mkdir(resolvedBackupDir, { recursive: true });

    const ext = path.extname(resolvedInput) || ".json";
    const baseName = path.basename(resolvedInput, ext);
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const backupPath = path.join(
      resolvedBackupDir,
      `${baseName}.v2.backup.${timestamp}.json`,
    );

    // Always write backup before modifying target input file
    await fs.writeFile(backupPath, rawInput, "utf-8");
    await fs.writeFile(
      resolvedInput,
      `${JSON.stringify(migrated, null, 2)}\n`,
      "utf-8",
    );

    logger.log(`Backup written: ${backupPath}`);
    logger.log(`Migrated V3 data written: ${resolvedInput}`);

    for (const line of summaryLines) {
      logger.log(`  - ${line}`);
    }
    if (issues.length > 0) {
      logger.log(`Flagged data issues (${issues.length}):`);
      for (const issue of issues) {
        logger.log(`  [!] ${issue.message}`);
      }
    }

    return { dryRun: false, inputPath: resolvedInput, backupPath, migrated, issues };
  }

  for (const line of summaryLines) {
    logger.log(`  - ${line}`);
  }
  if (issues.length > 0) {
    logger.log(`Flagged data issues (${issues.length}):`);
    for (const issue of issues) {
      logger.log(`  [!] ${issue.message}`);
    }
  } else {
    logger.log("Flagged data issues: none");
  }

  return { dryRun: true, inputPath: resolvedInput, backupPath: null, migrated, issues };
}

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  try {
    const options = parseCliArgs(process.argv.slice(2));
    await runMigration(options);
  } catch (error) {
    console.error(`Migration failed: ${error.message}`);
    process.exitCode = 1;
  }
}
