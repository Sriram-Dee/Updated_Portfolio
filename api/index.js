import express from "express";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import { Octokit } from "@octokit/rest";
import { v2 as cloudinary } from "cloudinary";
import multiparty from "multiparty";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { loginPayloadSchema, portfolioSchema } from "./schema.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ADMIN_COOKIE_NAME = "portfolio_admin_token";
const JWT_EXPIRES_IN = "2h";
const ADMIN_COOKIE_MAX_AGE_MS = 2 * 60 * 60 * 1000;
const LOCAL_DATA_PATH = path.join(__dirname, "..", "server", "data.json");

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

  // Per-IP login rate limiter (counts failed attempts only)
  const loginLimiter = rateLimit({
    windowMs: options.loginRateLimit?.windowMs ?? 15 * 60 * 1000,
    limit: options.loginRateLimit?.max ?? 5,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-7",
    legacyHeaders: true,
    handler: (req, res, _next, rateLimitOptions) => {
      const resetTime = req.rateLimit?.resetTime;
      const retrySeconds = resetTime
        ? Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 1000))
        : Math.ceil(rateLimitOptions.windowMs / 1000);
      res.set("Retry-After", String(retrySeconds));
      return res.status(429).json({
        error: "Too many failed login attempts. Please try again later.",
      });
    },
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

  // Redirect to sanitized tel: URI without exposing phone number in public JSON
  app.get("/api/contact/call", async (req, res, next) => {
    try {
      const { data } = await getData();
      const sanitized = sanitizePhoneForTel(data?.profile?.phone);
      if (!sanitized) {
        return res.status(404).json({ error: "Phone number not configured" });
      }
      res.set("Cache-Control", "no-store");
      return res.redirect(302, `tel:${sanitized}`);
    } catch (error) {
      return next(error);
    }
  });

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

  // Upload image (protected)
  app.post("/api/upload", authMiddleware, async (req, res, next) => {
    try {
      const env = getEnv();
      // Check if Cloudinary is configured
      if (!env.CLOUDINARY_CLOUD_NAME) {
        return res.status(400).json({
          error: "Image uploads require Cloudinary configuration",
        });
      }

      const form = new multiparty.Form();

      form.parse(req, async (err, fields, files) => {
        if (err) {
          return res.status(400).json({ error: "Failed to parse form data" });
        }

        const file = files.file?.[0];
        if (!file) {
          return res.status(400).json({ error: "No file provided" });
        }

        // Upload to Cloudinary
        const result = await cloudinary.uploader.upload(file.path, {
          folder: "portfolio",
          resource_type: "auto",
          transformation: [{ quality: "auto:good" }, { fetch_format: "auto" }],
        });

        res.json({ url: result.secure_url });
      });
    } catch (error) {
      return next(error);
    }
  });

  // Contact form
  app.post("/api/contact", async (req, res, next) => {
    try {
      const env = getEnv();
      const { name, email, message } = req.body;

      // Validation
      if (!name?.trim()) {
        return res.status(400).json({ error: "Name is required" });
      }
      if (!email?.trim()) {
        return res.status(400).json({ error: "Email is required" });
      }
      if (!message?.trim()) {
        return res.status(400).json({ error: "Message is required" });
      }

      // Email regex validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ error: "Invalid email format" });
      }

      const emailPass = env.EMAIL_APP_PASSWORD || env.EMAIL_PASS;

      // Check if email is configured
      if (!env.EMAIL_USER || !emailPass) {
        console.log("Contact form submission (email not configured):", {
          name,
          email,
          message,
        });
        return res.json({
          success: true,
          message: "Message received (email not configured)",
        });
      }

      // Create transporter
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: env.EMAIL_USER,
          pass: emailPass,
        },
      });

      // Send email
      await transporter.sendMail({
        from: env.EMAIL_USER,
        to: env.CONTACT_TO_EMAIL || env.EMAIL_USER,
        subject: `Portfolio Contact: ${name}`,
        html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333; border-bottom: 2px solid #8B5CF6; padding-bottom: 10px;">
            New Contact Form Submission
          </h2>
          <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Name:</strong> ${name}</p>
            <p><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
            <p><strong>Message:</strong></p>
            <p style="background: white; padding: 15px; border-radius: 4px; white-space: pre-wrap;">${message}</p>
          </div>
          <p style="color: #666; font-size: 12px;">
            Sent from your portfolio contact form
          </p>
        </div>
      `,
      });

      res.json({ success: true, message: "Message sent successfully" });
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
