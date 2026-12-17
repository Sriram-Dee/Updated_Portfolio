import { describe, test, expect, afterEach } from "@jest/globals";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import request from "supertest";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..", "..");

const TEST_PASSWORD = "upload-contact-test-pass";
const TEST_SECRET = "upload-contact-jwt-secret-32chars-min";
const TEST_HASH = bcrypt.hashSync(TEST_PASSWORD, 10);

const tempDirs = [];

async function makeTempDir(prefix = "portfolio-sec-test-") {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    await fs.rm(dir, { recursive: true, force: true });
  }
});

async function loginAgent(app) {
  const agent = request.agent(app);
  const res = await agent
    .post("/api/login")
    .send({ password: TEST_PASSWORD });
  expect(res.status).toBe(200);
  return agent;
}

describe("Contact form hardening (DM-03 & QA-03)", () => {
  test("reads EMAIL_APP_PASSWORD || EMAIL_PASS and sends escaped HTML + CR/LF-stripped subject", async () => {
    const { createApp } = await import("../../api/index.js");
    const transportConfigs = [];
    const sentEmails = [];

    const app = createApp({
      env: {
        NODE_ENV: "test",
        EMAIL_USER: "owner@example.com",
        EMAIL_APP_PASSWORD: "app-password-from-env-example",
        CONTACT_TO_EMAIL: "inbox@example.com",
      },
      createMailTransport: (config) => {
        transportConfigs.push(config);
        return {
          sendMail: async (mailOptions) => {
            sentEmails.push(mailOptions);
            return { messageId: "test-msg-1" };
          },
        };
      },
    });

    const res = await request(app).post("/api/contact").send({
      name: `Alice <script> & "Bob" 'Co'\r\nBcc: attacker@evil.test`,
      email: "alice+test@example.com",
      message: `Hello <img src=x onerror=alert(1)> & "quote" 'single'`,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(transportConfigs).toHaveLength(1);
    expect(transportConfigs[0].auth).toEqual({
      user: "owner@example.com",
      pass: "app-password-from-env-example",
    });

    expect(sentEmails).toHaveLength(1);
    const mail = sentEmails[0];
    expect(mail.from).toBe("owner@example.com");
    expect(mail.to).toBe("inbox@example.com");
    expect(mail.subject).not.toMatch(/[\r\n]/);
    expect(mail.subject).toContain("Portfolio Contact:");

    // Escapes &, <, >, ", ' in HTML body
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).not.toContain("<img src=x");
    expect(mail.html).toContain("&lt;script&gt;");
    expect(mail.html).toContain("&amp;");
    expect(mail.html).toContain("&quot;Bob&quot;");
    expect(mail.html).toContain("&#39;Co&#39;");
    expect(mail.html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(mail.html).toContain("&quot;quote&quot;");
    expect(mail.html).toContain("&#39;single&#39;");
  });

  test("falls back to legacy EMAIL_PASS when EMAIL_APP_PASSWORD is unset", async () => {
    const { createApp } = await import("../../api/index.js");
    const transportConfigs = [];

    const app = createApp({
      env: {
        NODE_ENV: "test",
        EMAIL_USER: "owner@example.com",
        EMAIL_PASS: "legacy-email-pass",
      },
      createMailTransport: (config) => {
        transportConfigs.push(config);
        return {
          sendMail: async () => ({ messageId: "test-msg-2" }),
        };
      },
    });

    const res = await request(app).post("/api/contact").send({
      name: "Sriram",
      email: "sriram@example.com",
      message: "Checking EMAIL_PASS fallback",
    });

    expect(res.status).toBe(200);
    expect(transportConfigs[0].auth.pass).toBe("legacy-email-pass");
  });

  test("AC-QA-04.1: non-empty honeypot website returns 200 { success: true } without sending email", async () => {
    const { createApp } = await import("../../api/index.js");
    let sendCalled = false;

    const app = createApp({
      env: {
        NODE_ENV: "test",
        EMAIL_USER: "owner@example.com",
        EMAIL_APP_PASSWORD: "secret",
      },
      createMailTransport: () => ({
        sendMail: async () => {
          sendCalled = true;
          return { messageId: "should-not-send" };
        },
      }),
    });

    const res = await request(app).post("/api/contact").send({
      name: "Bot Name",
      email: "bot@example.com",
      message: "Buy crypto now",
      website: "https://spam.example.com",
    });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true });
    expect(sendCalled).toBe(false);
  });

  test("validates contact fields with Zod (lengths, email format, unknown fields)", async () => {
    const { createApp } = await import("../../api/index.js");
    const app = createApp({ env: { NODE_ENV: "test" } });

    const invalidCases = [
      { name: "", email: "a@b.com", message: "hi" },
      { name: "a".repeat(101), email: "a@b.com", message: "hi" },
      { name: "Bob", email: "not-an-email", message: "hi" },
      { name: "Bob", email: `${"a".repeat(250)}@b.com`, message: "hi" },
      { name: "Bob", email: "a@b.com", message: "" },
      { name: "Bob", email: "a@b.com", message: "x".repeat(2001) },
      {
        name: "Bob",
        email: "a@b.com",
        message: "hi",
        website: "x".repeat(201),
      },
      { name: "Bob", email: "a@b.com", message: "hi", extra: "bad" },
    ];

    for (let idx = 0; idx < invalidCases.length; idx += 1) {
      const res = await request(app)
        .post("/api/contact")
        .set("X-Forwarded-For", `198.51.100.${idx + 1}`)
        .send(invalidCases[idx]);
      expect(res.status).toBe(400);
    }
  });

  test("AC-QA-04.2: rate-limits POST /api/contact to 5 requests per 15 min per IP with 429 and Retry-After", async () => {
    const { createApp } = await import("../../api/index.js");
    let sendCount = 0;

    const app = createApp({
      env: {
        NODE_ENV: "test",
        EMAIL_USER: "owner@example.com",
        EMAIL_APP_PASSWORD: "secret",
      },
      createMailTransport: () => ({
        sendMail: async () => {
          sendCount += 1;
          return { messageId: `msg-${sendCount}` };
        },
      }),
    });

    for (let i = 0; i < 5; i += 1) {
      const res = await request(app)
        .post("/api/contact")
        .send({
          name: "Visitor",
          email: "visitor@example.com",
          message: `Message ${i + 1}`,
        });
      expect(res.status).toBe(200);
    }

    const blocked = await request(app).post("/api/contact").send({
      name: "Visitor",
      email: "visitor@example.com",
      message: "Message 6",
    });

    expect(blocked.status).toBe(429);
    expect(blocked.headers["retry-after"]).toBeDefined();
    expect(Number(blocked.headers["retry-after"])).toBeGreaterThan(0);
    expect(sendCount).toBe(5);
  });
});

describe("Image upload hardening (DM-03 & QA-04 server)", () => {
  test("requires authentication on POST /api/upload", async () => {
    const { createApp } = await import("../../api/index.js");
    const app = createApp({
      env: {
        NODE_ENV: "test",
        JWT_SECRET: TEST_SECRET,
        ADMIN_PASSWORD_HASH: TEST_HASH,
        CLOUDINARY_CLOUD_NAME: "demo-cloud",
      },
    });

    const res = await request(app)
      .post("/api/upload")
      .attach("file", Buffer.from("png-bytes"), {
        filename: "avatar.png",
        contentType: "image/png",
      });

    expect(res.status).toBe(401);
  });

  test("AC-QA-05.1: allows only JPEG, PNG, WebP, AVIF with matching extensions and rejects SVG/non-images with temp cleanup", async () => {
    const { createApp } = await import("../../api/index.js");
    const uploadTempDir = await makeTempDir("upload-allowlist-");
    const uploadCalls = [];

    const app = createApp({
      uploadTempDir,
      env: {
        NODE_ENV: "test",
        JWT_SECRET: TEST_SECRET,
        ADMIN_PASSWORD_HASH: TEST_HASH,
        CLOUDINARY_CLOUD_NAME: "demo-cloud",
      },
      cloudinaryUploader: async (filePath, opts) => {
        uploadCalls.push({ filePath, opts });
        return {
          secure_url: "https://res.cloudinary.com/demo/image/upload/v1/test.webp",
        };
      },
    });

    const agent = await loginAgent(app);

    // Allowed raster formats
    for (const allowed of [
      { filename: "a.jpg", contentType: "image/jpeg" },
      { filename: "b.jpeg", contentType: "image/jpeg" },
      { filename: "c.png", contentType: "image/png" },
      { filename: "d.webp", contentType: "image/webp" },
      { filename: "e.avif", contentType: "image/avif" },
    ]) {
      const okRes = await agent
        .post("/api/upload")
        .attach("file", Buffer.from("image-bytes"), allowed);
      expect(okRes.status).toBe(200);
      expect(okRes.body.url).toMatch(/^https:\/\//);
    }

    expect(uploadCalls).toHaveLength(5);
    for (const call of uploadCalls) {
      expect(call.opts).toEqual(
        expect.objectContaining({
          folder: "portfolio",
          resource_type: "image",
          quality: "auto:good",
          fetch_format: "auto",
        }),
      );
    }

    // Disallowed SVG, non-image MIME, and spoofed extension/MIME combinations
    for (const rejected of [
      {
        filename: "evil.svg",
        contentType: "image/svg+xml",
        data: "<svg onload=alert(1)></svg>",
      },
      {
        filename: "spoofed.png",
        contentType: "image/svg+xml",
        data: "<svg></svg>",
      },
      {
        filename: "spoofed.svg",
        contentType: "image/png",
        data: "<svg></svg>",
      },
      {
        filename: "notes.txt",
        contentType: "text/plain",
        data: "hello",
      },
      {
        filename: "doc.pdf",
        contentType: "application/pdf",
        data: "%PDF-1.4",
      },
    ]) {
      const badRes = await agent
        .post("/api/upload")
        .attach("file", Buffer.from(rejected.data), {
          filename: rejected.filename,
          contentType: rejected.contentType,
        });
      expect(badRes.status).toBe(400);
    }

    // No extra cloudinary calls and zero leftover temp files
    expect(uploadCalls).toHaveLength(5);
    expect(await fs.readdir(uploadTempDir)).toEqual([]);
  });

  test("AC-QA-05.2: rejects files larger than 5 MB with 413 and leaves no temp files", async () => {
    const { createApp } = await import("../../api/index.js");
    const uploadTempDir = await makeTempDir("upload-size-");
    let uploaderCalled = false;

    const app = createApp({
      uploadTempDir,
      env: {
        NODE_ENV: "test",
        JWT_SECRET: TEST_SECRET,
        ADMIN_PASSWORD_HASH: TEST_HASH,
        CLOUDINARY_CLOUD_NAME: "demo-cloud",
      },
      cloudinaryUploader: async () => {
        uploaderCalled = true;
        return { secure_url: "https://res.cloudinary.com/demo/image/upload/x.png" };
      },
    });

    const agent = await loginAgent(app);
    const oversizedBuffer = Buffer.alloc(5 * 1024 * 1024 + 1024, 0x61);

    const res = await agent
      .post("/api/upload")
      .attach("file", oversizedBuffer, {
        filename: "huge.png",
        contentType: "image/png",
      });

    expect([400, 413]).toContain(res.status);
    expect(res.status).toBe(413);
    expect(uploaderCalled).toBe(false);
    expect(await fs.readdir(uploadTempDir)).toEqual([]);
  });

  test("AC-QA-05.3: catches Cloudinary upload failure, returns 502 JSON without leaking details, and unlinks temp file in finally", async () => {
    const { createApp } = await import("../../api/index.js");
    const uploadTempDir = await makeTempDir("upload-fail-");
    let seenTempFileDuringUpload = false;

    const app = createApp({
      uploadTempDir,
      env: {
        NODE_ENV: "test",
        JWT_SECRET: TEST_SECRET,
        ADMIN_PASSWORD_HASH: TEST_HASH,
        CLOUDINARY_CLOUD_NAME: "demo-cloud",
      },
      cloudinaryUploader: async (filePath) => {
        await fs.access(filePath);
        seenTempFileDuringUpload = true;
        throw new Error("Cloudinary internal ECONNREFUSED api_secret=SUPERSECRET");
      },
    });

    const agent = await loginAgent(app);
    const res = await agent
      .post("/api/upload")
      .attach("file", Buffer.from("valid-png-bytes"), {
        filename: "avatar.png",
        contentType: "image/png",
      });

    expect(seenTempFileDuringUpload).toBe(true);
    expect(res.status).toBe(502);
    expect(res.body).toEqual({ error: "Image upload failed" });
    expect(JSON.stringify(res.body)).not.toContain("SUPERSECRET");
    expect(await fs.readdir(uploadTempDir)).toEqual([]);
  });
});

describe("Security headers, CORS allowlist & noindex hygiene (QA-05 server)", () => {
  test("AC-QA-06.1: sets helmet CSP, X-Content-Type-Options, Referrer-Policy, and X-Frame-Options: DENY", async () => {
    const { createApp } = await import("../../api/index.js");
    const app = createApp({
      env: { NODE_ENV: "test" },
    });

    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBe("DENY");
    expect(res.headers["referrer-policy"]).toBeDefined();

    const csp = res.headers["content-security-policy"];
    expect(csp).toBeDefined();
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("https://res.cloudinary.com");
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);

    // Verify client/index.html inline pre-paint script SHA-256 hash is permitted in script-src
    const html = await fs.readFile(
      path.join(ROOT_DIR, "client", "index.html"),
      "utf-8",
    );
    const match = html.match(/<script>([\s\S]*?)<\/script>/);
    expect(match).not.toBeNull();
    const rawHash = crypto
      .createHash("sha256")
      .update(match[1])
      .digest("base64");
    const lfHash = crypto
      .createHash("sha256")
      .update(match[1].replace(/\r\n/g, "\n"))
      .digest("base64");
    const hasExpectedHash =
      csp.includes(`'sha256-${rawHash}'`) || csp.includes(`'sha256-${lfHash}'`);
    expect(hasExpectedHash).toBe(true);
  });

  test("AC-QA-06.2: enforces strict CORS allowlist from CORS_ALLOWED_ORIGINS and non-prod Vite defaults", async () => {
    const { createApp } = await import("../../api/index.js");

    const devApp = createApp({ env: { NODE_ENV: "development" } });
    for (const devOrigin of ["http://localhost:5173", "http://localhost:4173"]) {
      const okRes = await request(devApp)
        .get("/api/health")
        .set("Origin", devOrigin);
      expect(okRes.headers["access-control-allow-origin"]).toBe(devOrigin);
      expect(okRes.headers["access-control-allow-credentials"]).toBe("true");
    }

    const blockedDevRes = await request(devApp)
      .get("/api/health")
      .set("Origin", "https://evil.example.com");
    expect(blockedDevRes.headers["access-control-allow-origin"]).toBeUndefined();

    const prodApp = createApp({
      env: {
        NODE_ENV: "production",
        CORS_ALLOWED_ORIGINS: "https://v3.sriram.dev, https://preview.sriram.dev",
      },
    });
    const prodAllowed = await request(prodApp)
      .get("/api/health")
      .set("Origin", "https://v3.sriram.dev");
    expect(prodAllowed.headers["access-control-allow-origin"]).toBe(
      "https://v3.sriram.dev",
    );
    expect(prodAllowed.headers["access-control-allow-credentials"]).toBe("true");

    const prodLocalBlocked = await request(prodApp)
      .get("/api/health")
      .set("Origin", "http://localhost:5173");
    expect(
      prodLocalBlocked.headers["access-control-allow-origin"],
    ).toBeUndefined();
  });

  test("AC-QA-06.4: sets X-Robots-Tag: noindex, nofollow unless PREVIEW_NOINDEX === 'false'", async () => {
    const { createApp } = await import("../../api/index.js");

    const defaultApp = createApp({ env: { NODE_ENV: "production" } });
    const defaultRes = await request(defaultApp).get("/api/health");
    expect(defaultRes.headers["x-robots-tag"]).toBe("noindex, nofollow");

    const launchApp = createApp({
      env: { NODE_ENV: "production", PREVIEW_NOINDEX: "false" },
    });
    const launchRes = await request(launchApp).get("/api/health");
    expect(launchRes.headers["x-robots-tag"]).toBeUndefined();
  });

  test("vercel.json configures production security headers, admin noindex, and .gitignore excludes .env and frontend/", async () => {
    const vercelConfig = JSON.parse(
      await fs.readFile(path.join(ROOT_DIR, "vercel.json"), "utf-8"),
    );
    const rootHeaders = vercelConfig.headers?.find((h) => h.source === "/(.*)");
    expect(rootHeaders?.headers).toEqual(
      expect.arrayContaining([
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
      ]),
    );
    expect(rootHeaders?.headers).not.toEqual(
      expect.arrayContaining([
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ]),
    );

    const adminHeaders = vercelConfig.headers?.find(
      (h) => h.source === "/(admin|login)",
    );
    expect(adminHeaders?.headers).toEqual(
      expect.arrayContaining([
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ]),
    );

    const gitignore = await fs.readFile(
      path.join(ROOT_DIR, ".gitignore"),
      "utf-8",
    );
    const lines = gitignore.split(/\r?\n/).map((line) => line.trim());
    expect(lines).toContain(".env");
    expect(lines).toContain(".env.*");
    expect(lines).toContain("!.env.example");
    expect(lines).toContain("frontend/");
  });
});
