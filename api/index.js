import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import { Octokit } from "@octokit/rest";
import { v2 as cloudinary } from "cloudinary";
import multiparty from "multiparty";
import crypto from "node:crypto";
import fsSync from "node:fs";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import {
  contactPayloadSchema,
  loginPayloadSchema,
  portfolioSchema,
} from "./schema.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ADMIN_COOKIE_NAME = "portfolio_admin_token";
const JWT_EXPIRES_IN = "2h";
const ADMIN_COOKIE_MAX_AGE_MS = 2 * 60 * 60 * 1000;
const LOCAL_DATA_PATH = path.join(__dirname, "..", "server", "data.json");
const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024;

const ALLOWED_UPLOAD_IMAGE_TYPES = new Map([
  ["image/jpeg", new Set([".jpg", ".jpeg"])],
  ["image/png", new Set([".png"])],
  ["image/webp", new Set([".webp"])],
  ["image/avif", new Set([".avif"])],
]);

const FALLBACK_PREPAINT_SCRIPT_HASHES = [
  "'sha256-N2773wnzQzygm0HTX1l0LDmjBdHsNe0OJKY7bRVKwIQ='",
  "'sha256-afcM5saHuQLy10ZdbzXC4fzpf4YJVJsB4/RTW5TxK8k='",
];

function getInlinePrepaintScriptHashes() {
  const hashes = new Set(FALLBACK_PREPAINT_SCRIPT_HASHES);
  try {
    const htmlPath = path.join(__dirname, "..", "client", "index.html");
    const html = fsSync.readFileSync(htmlPath, "utf-8");
    const match = html.match(/<script>([\s\S]*?)<\/script>/);
    if (match?.[1]) {
      const rawHash = crypto
        .createHash("sha256")
        .update(match[1])
        .digest("base64");
      const lfHash = crypto
        .createHash("sha256")
        .update(match[1].replace(/\r\n/g, "\n"))
        .digest("base64");
      hashes.add(`'sha256-${rawHash}'`);
      hashes.add(`'sha256-${lfHash}'`);
    }
  } catch {
    // Fall back to known pre-paint script hashes in isolated serverless bundles
  }
  return Array.from(hashes);
}

const PREPAINT_SCRIPT_HASHES = getInlinePrepaintScriptHashes();

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stripCrLf(value) {
  return String(value ?? "")
    .replace(/[\r\n]+/g, " ")
    .trim();
}

function parseMultipartForm(req, formOptions) {
  return new Promise((resolve, reject) => {
    const form = new multiparty.Form(formOptions);
    form.parse(req, (err, fields, files) => {
      if (err) {
        return reject(err);
      }
      return resolve({ fields: fields || {}, files: files || {} });
    });
  });
}

function getAllowedOrigins(env) {
  const raw = env.CORS_ALLOWED_ORIGINS || "";
  const parsed = raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      try {
        return new URL(item).origin;
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  if (parsed.length > 0) {
    return new Set(parsed);
  }

  if (env.NODE_ENV !== "production") {
    return new Set([
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "http://localhost:4173",
      "http://127.0.0.1:4173",
      "http://localhost:3000",
      "http://localhost:3001",
    ]);
  }

  return new Set();
}

function verifyRequestOrigin(req, env) {
  const allowedOrigins = getAllowedOrigins(env);
  const requestHost = req.get("host");

  const checkHeaderUrl = (headerValue) => {
    if (!headerValue || headerValue === "null") return false;
    try {
      const parsed = new URL(headerValue);
      if (allowedOrigins.has(parsed.origin)) return true;
      if (requestHost && parsed.host === requestHost) {
        return env.NODE_ENV === "production"
          ? parsed.protocol === "https:"
          : parsed.protocol === "http:" || parsed.protocol === "https:";
      }
      return false;
    } catch {
      return false;
    }
  };

  if (req.headers.origin !== undefined) {
    return checkHeaderUrl(req.headers.origin);
  }

  if (req.headers.referer !== undefined) {
    return checkHeaderUrl(req.headers.referer);
  }

  return true;
}

/**
 * Validates and sanitizes a phone string for a `tel:` redirect URI.
 * Returns null if missing or containing invalid/unsafe characters.
 *
 * @param {unknown} rawPhone
 * @returns {string | null}
 */
function sanitizePhoneForTel(rawPhone) {
  if (typeof rawPhone !== "string") return null;
  const trimmed = rawPhone.trim();
  if (!trimmed) return null;
  if (!/^[+\d\s().-]+$/.test(trimmed)) return null;
  if (trimmed.indexOf("+", 1) !== -1) return null;

  const sanitized = trimmed.replace(/[\s().-]/g, "");
  const digits = sanitized.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 20) return null;

  return sanitized;
}

/**
 * Extracts strict E.164 digit-only format (`7..15` digits) for `https://wa.me/` redirects.
 *
 * @param {unknown} rawPhone
 * @returns {string | null}
 */
function sanitizePhoneForWhatsApp(rawPhone) {
  const sanitized = sanitizePhoneForTel(rawPhone);
  if (!sanitized) return null;

  const digits = sanitized.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return null;

  return digits;
}

/**
 * Returns a complete V3-compliant default portfolio document.
 *
 * @returns {object}
 */
export function getDefaultData() {
  const defaultSummary =
    "Passionate about creating beautiful, functional web experiences.";

  return {
    profile: {
      name: "Your Name",
      title: "Full Stack Developer",
      tagline: "I build MERN apps and AI-assisted tools.",
      email: "hello@example.com",
      phone: "",
      location: "Earth",
      summary: defaultSummary,
      avatar: "",
      github: "",
      linkedin: "",
      twitter: "",
      website: "",
    },
    about: {
      summary: defaultSummary,
      languages: [],
      professional_skills: [],
    },
    links: {
      website_1: "",
      website_2: "",
    },
    skills: {
      Frontend: [
        { name: "React", enabled: true },
        { name: "JavaScript", enabled: true },
        { name: "TypeScript", enabled: true },
        { name: "CSS", enabled: true },
        { name: "Tailwind CSS", enabled: true },
      ],
      Backend: [
        { name: "Node.js", enabled: true },
        { name: "Express", enabled: true },
        { name: "Python", enabled: true },
        { name: "PostgreSQL", enabled: true },
      ],
      Tools: [
        { name: "Git", enabled: true },
        { name: "Docker", enabled: true },
        { name: "AWS", enabled: true },
        { name: "Figma", enabled: true },
      ],
    },
    projects: [],
    experience: [],
    education: [],
    achievements: [],
    themeV3: {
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
    },
    theme: {
      primary: "#0B1220",
      secondary: "#162033",
      accent: "#22D3EE",
      "accent-secondary": "#2DD4BF",
      "accent-tertiary": "#F472B6",
      "text-primary": "#F8FAFC",
      "text-secondary": "#CBD5E1",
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
  };
}

/**
 * Creates the Express API application. Supports env and storage overrides for testing.
 *
 * @param {object} [options]
 * @returns {import("express").Express}
 */
export function createApp(options = {}) {
  const getEnv = () => options.env || process.env;
  const initialEnv = getEnv();
  const localDataPath = options.dataPath || LOCAL_DATA_PATH;

  const app = express();
  app.set("trust proxy", 1);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", ...PREPAINT_SCRIPT_HASHES],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:", "blob:", "https://res.cloudinary.com"],
          fontSrc: ["'self'"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
        },
      },
      xFrameOptions: { action: "deny" },
      referrerPolicy: { policy: "strict-origin-when-cross-origin" },
      xContentTypeOptions: true,
    }),
  );
  app.use((req, res, next) => {
    const env = getEnv();
    if (env.PREVIEW_NOINDEX !== "false") {
      res.set("X-Robots-Tag", "noindex, nofollow");
    }
    next();
  });
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          return callback(null, true);
        }
        const allowedOrigins = getAllowedOrigins(getEnv());
        if (allowedOrigins.has(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    }),
  );
  app.use(cookieParser());
  app.use("/api/login", express.json({ limit: "16kb" }));
  app.use("/api/contact", express.json({ limit: "16kb" }));
  app.use(express.json({ limit: "2mb" }));

  // Configure Cloudinary (optional)
  if (initialEnv.CLOUDINARY_CLOUD_NAME) {
    cloudinary.config({
      cloud_name: initialEnv.CLOUDINARY_CLOUD_NAME,
      api_key: initialEnv.CLOUDINARY_API_KEY,
      api_secret: initialEnv.CLOUDINARY_API_SECRET,
    });
  }

  // Configure GitHub client (optional - only if credentials provided)
  const useGitHub = !!(
    !options.storage &&
    !options.dataPath &&
    initialEnv.GITHUB_TOKEN &&
    initialEnv.GITHUB_OWNER &&
    initialEnv.GITHUB_REPO
  );
  const octokit = useGitHub
    ? new Octokit({ auth: initialEnv.GITHUB_TOKEN })
    : null;

  if (initialEnv.NODE_ENV !== "test") {
    console.log(
      `📦 Data storage: ${useGitHub ? "GitHub" : "Local file (server/data.json)"}`,
    );
  }

  // Storage helpers
  async function getDataFromLocal() {
    try {
      const content = await fs.readFile(localDataPath, "utf-8");
      return { data: JSON.parse(content), sha: null };
    } catch (error) {
      if (error.code === "ENOENT") {
        const defaultData = getDefaultData();
        await saveDataToLocal(defaultData);
        return { data: defaultData, sha: null };
      }
      throw error;
    }
  }

  async function saveDataToLocal(data) {
    await fs.writeFile(localDataPath, JSON.stringify(data, null, 2), "utf-8");
  }

  async function getDataFromGitHub() {
    const env = getEnv();
    try {
      const { data } = await octokit.repos.getContent({
        owner: env.GITHUB_OWNER,
        repo: env.GITHUB_REPO,
        path: env.GITHUB_DATA_PATH || "server/data.json",
        ref: env.GITHUB_BRANCH || undefined,
      });

      const content = Buffer.from(data.content, "base64").toString("utf-8");
      return { data: JSON.parse(content), sha: data.sha };
    } catch (error) {
      if (error.status === 404) {
        return { data: getDefaultData(), sha: null };
      }
      throw error;
    }
  }

  async function saveDataToGitHub(data, sha) {
    const env = getEnv();
    const content = Buffer.from(JSON.stringify(data, null, 2)).toString(
      "base64",
    );

    await octokit.repos.createOrUpdateFileContents({
      owner: env.GITHUB_OWNER,
      repo: env.GITHUB_REPO,
      path: env.GITHUB_DATA_PATH || "server/data.json",
      branch: env.GITHUB_BRANCH || undefined,
      message: "Update portfolio data",
      content,
      sha: sha || undefined,
    });
  }

  async function getData() {
    if (options.storage?.getData) {
      return options.storage.getData();
    }
    return useGitHub ? getDataFromGitHub() : getDataFromLocal();
  }

  async function saveData(data, sha) {
    if (options.storage?.saveData) {
      return options.storage.saveData(data, sha);
    }
    return useGitHub ? saveDataToGitHub(data, sha) : saveDataToLocal(data);
  }

  const createRateLimitHandler =
    (message) => (_req, res, _next, rateLimitOptions) => {
      const resetTime = _req.rateLimit?.resetTime;
      const retrySeconds = resetTime
        ? Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 1000))
        : Math.ceil(rateLimitOptions.windowMs / 1000);
      res.set("Retry-After", String(retrySeconds));
      return res.status(429).json({ error: message });
    };

  // Per-IP login rate limiter (counts failed attempts only)
  const loginLimiter = rateLimit({
    windowMs: options.loginRateLimit?.windowMs ?? 15 * 60 * 1000,
    limit: options.loginRateLimit?.max ?? 5,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-7",
    legacyHeaders: true,
    handler: createRateLimitHandler(
      "Too many failed login attempts. Please try again later.",
    ),
  });

  // Per-IP contact form rate limiter
  const contactLimiter = rateLimit({
    windowMs: options.contactRateLimit?.windowMs ?? 15 * 60 * 1000,
    limit: options.contactRateLimit?.max ?? 5,
    standardHeaders: "draft-7",
    legacyHeaders: true,
    handler: createRateLimitHandler(
      "Too many contact requests. Please try again later.",
    ),
  });

  // Per-IP rate limiter for private phone/WhatsApp redirect endpoints
  const contactRedirectLimiter = rateLimit({
    windowMs: options.contactRedirectRateLimit?.windowMs ?? 15 * 60 * 1000,
    limit: options.contactRedirectRateLimit?.max ?? 20,
    standardHeaders: "draft-7",
    legacyHeaders: true,
    handler: createRateLimitHandler(
      "Too many phone redirect requests. Please try again later.",
    ),
  });

  // Auth middleware using httpOnly cookie + Origin/Referer verification
  const authMiddleware = (req, res, next) => {
    const env = getEnv();

    if (
      ["POST", "PUT", "PATCH", "DELETE"].includes(req.method) &&
      !verifyRequestOrigin(req, env)
    ) {
      return res.status(403).json({ error: "Forbidden origin" });
    }

    const token = req.cookies?.[ADMIN_COOKIE_NAME];
    if (!token) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const jwtSecret = env.JWT_SECRET?.trim();
    if (!jwtSecret) {
      return res
        .status(503)
        .json({ error: "Authentication service is not configured" });
    }

    try {
      const decoded = jwt.verify(token, jwtSecret);
      if (!decoded || decoded.admin !== true) {
        return res.status(401).json({ error: "Invalid token" });
      }
      req.user = decoded;
      return next();
    } catch {
      return res.status(401).json({ error: "Invalid token" });
    }
  };

  // Routes

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      storage: useGitHub ? "github" : "local",
    });
  });

  // Login (rate-limited, fail-closed, httpOnly cookie)
  app.post("/api/login", loginLimiter, async (req, res, next) => {
    try {
      const env = getEnv();

      if (!verifyRequestOrigin(req, env)) {
        return res.status(403).json({ error: "Forbidden origin" });
      }

      const parsed = loginPayloadSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Password is required" });
      }

      const jwtSecret = env.JWT_SECRET?.trim();
      const adminPasswordHash = env.ADMIN_PASSWORD_HASH?.trim();

      if (!jwtSecret || !adminPasswordHash) {
        return res
          .status(503)
          .json({ error: "Authentication service is not configured" });
      }

      const isValid = await bcrypt.compare(
        parsed.data.password,
        adminPasswordHash,
      );
      if (!isValid) {
        return res.status(401).json({ error: "Invalid password" });
      }

      const token = jwt.sign({ admin: true }, jwtSecret, {
        expiresIn: JWT_EXPIRES_IN,
      });
      const isProduction = env.NODE_ENV === "production";

      res.cookie(ADMIN_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: isProduction,
        path: "/",
        maxAge: ADMIN_COOKIE_MAX_AGE_MS,
      });

      return res.json({ success: true });
    } catch (error) {
      return next(error);
    }
  });

  // Logout (clears admin session cookie)
  app.post("/api/logout", (req, res) => {
    const env = getEnv();
    if (!verifyRequestOrigin(req, env)) {
      return res.status(403).json({ error: "Forbidden origin" });
    }

    const isProduction = env.NODE_ENV === "production";
    res.clearCookie(ADMIN_COOKIE_NAME, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction,
      path: "/",
    });

    return res.json({ success: true });
  });

  // Verify token
  app.post("/api/verify-token", authMiddleware, (req, res) => {
    res.json({ valid: true });
  });

  const isAuthenticatedAdmin = (req) => {
    const env = getEnv();
    const token = req.cookies?.[ADMIN_COOKIE_NAME];
    const jwtSecret = env.JWT_SECRET?.trim();
    if (!token || !jwtSecret) return false;
    try {
      const decoded = jwt.verify(token, jwtSecret);
      return Boolean(decoded && decoded.admin === true);
    } catch {
      return false;
    }
  };

  // Get portfolio data
  app.get("/api/portfolio", async (req, res, next) => {
    try {
      const { data } = await getData();
      const isAdmin = isAuthenticatedAdmin(req);
      const isFresh = req.query.fresh === "1";

      res.set("Vary", "Cookie");
      res.set(
        "Cache-Control",
        isAdmin || isFresh
          ? "no-store"
          : "public, max-age=60, stale-while-revalidate=300",
      );

      if (isAdmin) {
        return res.json(data);
      }

      const rawPhone =
        typeof data?.profile?.phone === "string"
          ? data.profile.phone.trim()
          : "";
      const publicProfile = { ...(data?.profile || {}) };
      delete publicProfile.phone;
      publicProfile.hasPhone = Boolean(rawPhone);

      return res.json({
        ...data,
        profile: publicProfile,
      });
    } catch (error) {
      return next(error);
    }
  });

  // Shared private phone-redirect handler (keeps phone digits out of public JSON & DOM)
  const createPhoneRedirectHandler = (buildTargetUrl) => async (_req, res, next) => {
    try {
      const { data } = await getData();
      const targetUrl = buildTargetUrl(data?.profile?.phone);
      if (!targetUrl) {
        return res.status(404).json({ error: "Phone number not configured" });
      }
      res.set("Cache-Control", "no-store");
      res.set("X-Robots-Tag", "noindex, nofollow");
      res.set("Referrer-Policy", "no-referrer");
      return res.redirect(302, targetUrl);
    } catch (error) {
      return next(error);
    }
  };

  // Redirect to sanitized tel: or https://wa.me/ URI without exposing phone number in public JSON
  app.get(
    "/api/contact/call",
    contactRedirectLimiter,
    createPhoneRedirectHandler((rawPhone) => {
      const sanitized = sanitizePhoneForTel(rawPhone);
      return sanitized ? `tel:${sanitized}` : null;
    }),
  );

  app.get(
    "/api/contact/whatsapp",
    contactRedirectLimiter,
    createPhoneRedirectHandler((rawPhone) => {
      const digits = sanitizePhoneForWhatsApp(rawPhone);
      return digits ? `https://wa.me/${digits}` : null;
    }),
  );

  // Update portfolio data (protected + strict V3 Zod validation)
  app.post("/api/portfolio", authMiddleware, async (req, res, next) => {
    try {
      const parsed = portfolioSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: "Validation failed",
          details: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        });
      }

      // Get current SHA for GitHub update
      const { sha } = await getData();

      // Save validated data
      await saveData(parsed.data, sha);

      return res.json({
        success: true,
        message: "Portfolio updated successfully",
      });
    } catch (error) {
      return next(error);
    }
  });

  // Upload image (protected, strict MIME/extension allowlist, 5 MB limit, temp file cleanup)
  app.post("/api/upload", authMiddleware, async (req, res, next) => {
    let parsedFiles = {};
    try {
      const env = getEnv();
      if (!env.CLOUDINARY_CLOUD_NAME && !options.cloudinaryUploader) {
        return res.status(400).json({
          error: "Image uploads require Cloudinary configuration",
        });
      }

      const formOptions = {
        maxFilesSize: MAX_UPLOAD_SIZE_BYTES,
      };
      if (options.uploadTempDir) {
        formOptions.uploadDir = options.uploadTempDir;
      }

      try {
        const parsed = await parseMultipartForm(req, formOptions);
        parsedFiles = parsed.files;
      } catch (parseError) {
        if (
          parseError?.status === 413 ||
          parseError?.statusCode === 413 ||
          parseError?.code === "ETOOBIG"
        ) {
          return res
            .status(413)
            .json({ error: "File exceeds 5 MB upload limit" });
        }
        return res.status(400).json({ error: "Failed to parse form data" });
      }

      const file = parsedFiles.file?.[0];
      if (!file) {
        return res.status(400).json({ error: "No file provided" });
      }

      if (typeof file.size === "number" && file.size > MAX_UPLOAD_SIZE_BYTES) {
        return res
          .status(413)
          .json({ error: "File exceeds 5 MB upload limit" });
      }

      const mimeType = String(file.headers?.["content-type"] || "")
        .split(";")[0]
        .trim()
        .toLowerCase();
      const ext = path.extname(file.originalFilename || "").toLowerCase();
      const allowedExts = ALLOWED_UPLOAD_IMAGE_TYPES.get(mimeType);
      if (!allowedExts || !allowedExts.has(ext)) {
        return res.status(400).json({
          error: "Only JPEG, PNG, WebP, and AVIF images are allowed",
        });
      }

      const uploader =
        options.cloudinaryUploader ||
        ((filePath, uploadOptions) =>
          cloudinary.uploader.upload(filePath, uploadOptions));

      try {
        const result = await uploader(file.path, {
          folder: "portfolio",
          resource_type: "image",
          quality: "auto:good",
          fetch_format: "auto",
        });
        return res.json({ url: result.secure_url });
      } catch (uploadError) {
        console.error("Upload error:", uploadError);
        return res.status(502).json({ error: "Image upload failed" });
      }
    } catch (error) {
      return next(error);
    } finally {
      const tempFiles = Object.values(parsedFiles || {})
        .flat()
        .filter((entry) => entry?.path);
      if (tempFiles.length > 0) {
        await Promise.allSettled(
          tempFiles.map((entry) => fs.unlink(entry.path)),
        );
      }
    }
  });

  // Contact form (Zod-validated, rate-limited, honeypot-protected, HTML & header-safe)
  app.post("/api/contact", contactLimiter, async (req, res, next) => {
    try {
      const env = getEnv();
      const parsed = contactPayloadSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: parsed.error.issues[0]?.message || "Validation failed",
          details: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        });
      }

      const { name, email, message, website } = parsed.data;

      // Silent honeypot bypass for automated bots
      if (website && website.length > 0) {
        return res.status(200).json({ success: true });
      }

      const emailPass = env.EMAIL_APP_PASSWORD || env.EMAIL_PASS;

      if (!env.EMAIL_USER || !emailPass) {
        console.log("Contact form submission received (email not configured)");
        return res.json({
          success: true,
          message: "Message received (email not configured)",
        });
      }

      const transportConfig = {
        service: "gmail",
        auth: {
          user: env.EMAIL_USER,
          pass: emailPass,
        },
      };
      const transporter =
        options.mailTransport ||
        (options.createMailTransport
          ? options.createMailTransport(transportConfig)
          : nodemailer.createTransport(transportConfig));

      const safeSubjectName = stripCrLf(name);
      const escapedName = escapeHtml(name);
      const escapedEmail = escapeHtml(email);
      const escapedMessage = escapeHtml(message);

      await transporter.sendMail({
        from: env.EMAIL_USER,
        to: env.CONTACT_TO_EMAIL || env.EMAIL_USER,
        subject: `Portfolio Contact: ${safeSubjectName}`,
        html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333; border-bottom: 2px solid #8B5CF6; padding-bottom: 10px;">
            New Contact Form Submission
          </h2>
          <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Name:</strong> ${escapedName}</p>
            <p><strong>Email:</strong> <a href="mailto:${escapedEmail}">${escapedEmail}</a></p>
            <p><strong>Message:</strong></p>
            <p style="background: white; padding: 15px; border-radius: 4px; white-space: pre-wrap;">${escapedMessage}</p>
          </div>
          <p style="color: #666; font-size: 12px;">
            Sent from your portfolio contact form
          </p>
        </div>
      `,
      });

      return res.json({ success: true, message: "Message sent successfully" });
    } catch (error) {
      return next(error);
    }
  });

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // Error handler (sanitized JSON, zero stack traces or internal details)
  app.use((err, req, res, _next) => {
    if (
      err?.type === "entity.too.large" ||
      err?.status === 413 ||
      err?.statusCode === 413
    ) {
      return res.status(413).json({ error: "Payload too large" });
    }

    if (
      err?.type === "entity.parse.failed" ||
      (err instanceof SyntaxError &&
        (err?.status === 400 || err?.statusCode === 400))
    ) {
      return res.status(400).json({ error: "Invalid JSON payload" });
    }

    console.error("Server error:", err);
    return res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

const app = createApp();
export default app;
