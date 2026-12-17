import { describe, test, expect, afterEach } from "@jest/globals";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import bcrypt from "bcryptjs";
import request from "supertest";
import { portfolioSchema } from "../../api/schema.js";

const TEST_PASSWORD = "portfolio-admin-pass-v3";
const TEST_SECRET = "portfolio-jwt-secret-key-for-tests-32ch";
const TEST_HASH = bcrypt.hashSync(TEST_PASSWORD, 10);

const tempDirs = [];

async function makeTempDataPath(initialData = null) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "portfolio-api-test-"));
  tempDirs.push(dir);
  const filePath = path.join(dir, "data.json");
  if (initialData !== null) {
    await fs.writeFile(filePath, JSON.stringify(initialData, null, 2), "utf-8");
  }
  return filePath;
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

describe("V3 Portfolio API: getDefaultData, GET/POST /api/portfolio, GET /api/contact/call (DM-02)", () => {
  test("AC-2.1: getDefaultData returns a complete V3 document passing portfolioSchema", async () => {
    const { getDefaultData, createApp } = await import("../../api/index.js");
    expect(typeof getDefaultData).toBe("function");

    const defaults = getDefaultData();
    const parsed = portfolioSchema.safeParse(defaults);
    expect(parsed.success).toBe(true);
    expect(defaults.themeV3.preset).toBe("midnight-cyan");
    expect(defaults.profile.tagline).toBe(
      "I build MERN apps and AI-assisted tools.",
    );
    expect(defaults.about).toEqual({
      summary: expect.any(String),
      languages: [],
      professional_skills: [],
    });
    expect(defaults.links).toEqual({ website_1: "", website_2: "" });
    expect(defaults.skills.Frontend[0]).toEqual({
      name: expect.any(String),
      enabled: true,
    });

    const dataPath = await makeTempDataPath(null);
    const app = createApp({
      dataPath,
      env: {
        NODE_ENV: "test",
        JWT_SECRET: TEST_SECRET,
        ADMIN_PASSWORD_HASH: TEST_HASH,
      },
    });

    const res = await request(app).get("/api/portfolio");
    expect(res.status).toBe(200);
    expect(res.body.themeV3.preset).toBe("midnight-cyan");
    expect(res.body.profile.hasPhone).toBe(false);
    expect(res.body.profile.phone).toBeUndefined();

    const written = JSON.parse(await fs.readFile(dataPath, "utf-8"));
    expect(portfolioSchema.safeParse(written).success).toBe(true);
  });

  test("GET /api/portfolio enforces Cache-Control and strips profile.phone for unauthenticated visitors", async () => {
    const { getDefaultData, createApp } = await import("../../api/index.js");
    const seed = getDefaultData();
    seed.profile.phone = "+91 8667286277";

    const dataPath = await makeTempDataPath(seed);
    const app = createApp({
      dataPath,
      env: {
        NODE_ENV: "test",
        JWT_SECRET: TEST_SECRET,
        ADMIN_PASSWORD_HASH: TEST_HASH,
      },
    });

    const publicRes = await request(app).get("/api/portfolio");
    expect(publicRes.status).toBe(200);
    expect(publicRes.headers["cache-control"]).toBe(
      "public, max-age=60, stale-while-revalidate=300",
    );
    expect(publicRes.body.profile.phone).toBeUndefined();
    expect(publicRes.body.profile.hasPhone).toBe(true);

    const freshRes = await request(app).get("/api/portfolio?fresh=1");
    expect(freshRes.status).toBe(200);
    expect(freshRes.headers["cache-control"]).toBe("no-store");
    expect(freshRes.body.profile.phone).toBeUndefined();
    expect(freshRes.body.profile.hasPhone).toBe(true);

    const agent = await loginAgent(app);
    const adminRes = await agent.get("/api/portfolio");
    expect(adminRes.status).toBe(200);
    expect(adminRes.headers["cache-control"]).toBe("no-store");
    expect(adminRes.body.profile.phone).toBe("+91 8667286277");
    expect(adminRes.body.profile.hasPhone).toBeUndefined();
    expect(portfolioSchema.safeParse(adminRes.body).success).toBe(true);
  });

  test("GET /api/contact/call redirects 302 to sanitized tel: URI or returns 404 when unset/invalid", async () => {
    const { getDefaultData, createApp } = await import("../../api/index.js");

    const withPhone = getDefaultData();
    withPhone.profile.phone = "+91 86672-86277";
    const appWithPhone = createApp({
      dataPath: await makeTempDataPath(withPhone),
      env: { NODE_ENV: "test" },
    });

    const callRes = await request(appWithPhone).get("/api/contact/call");
    expect(callRes.status).toBe(302);
    expect(callRes.headers.location).toBe("tel:+918667286277");
    expect(callRes.headers["cache-control"]).toBe("no-store");
    expect(callRes.headers["referrer-policy"]).toBe("no-referrer");
    expect(callRes.headers["x-robots-tag"]).toBe("noindex, nofollow");

    const waRes = await request(appWithPhone).get("/api/contact/whatsapp");
    expect(waRes.status).toBe(302);
    expect(waRes.headers.location).toBe("https://wa.me/918667286277");
    expect(waRes.headers["cache-control"]).toBe("no-store");
    expect(waRes.headers["referrer-policy"]).toBe("no-referrer");
    expect(waRes.headers["x-robots-tag"]).toBe("noindex, nofollow");

    const withoutPhone = getDefaultData();
    withoutPhone.profile.phone = "";
    const appWithoutPhone = createApp({
      dataPath: await makeTempDataPath(withoutPhone),
      env: { NODE_ENV: "test" },
    });

    const missingRes = await request(appWithoutPhone).get("/api/contact/call");
    expect(missingRes.status).toBe(404);
    const missingWaRes = await request(appWithoutPhone).get("/api/contact/whatsapp");
    expect(missingWaRes.status).toBe(404);

    const invalidPhone = getDefaultData();
    invalidPhone.profile.phone = "not-a-phone\r\nX-Injected: 1";
    const appInvalidPhone = createApp({
      dataPath: await makeTempDataPath(invalidPhone),
      env: { NODE_ENV: "test" },
    });

    const invalidRes = await request(appInvalidPhone).get("/api/contact/call");
    expect(invalidRes.status).toBe(404);
    const invalidWaRes = await request(appInvalidPhone).get("/api/contact/whatsapp");
    expect(invalidWaRes.status).toBe(404);

    const limitedApp = createApp({
      dataPath: await makeTempDataPath(withPhone),
      env: { NODE_ENV: "test" },
      contactRedirectRateLimit: { max: 2, windowMs: 60000 },
    });
    expect((await request(limitedApp).get("/api/contact/whatsapp")).status).toBe(302);
    expect((await request(limitedApp).get("/api/contact/call")).status).toBe(302);
    const rateLimited = await request(limitedApp).get("/api/contact/whatsapp");
    expect(rateLimited.status).toBe(429);
    expect(rateLimited.headers["retry-after"]).toBeTruthy();
  });

  test("AC-3.1, AC-3.2, AC-3.3: POST /api/portfolio requires auth and validates strict V3 schema", async () => {
    const { getDefaultData, createApp } = await import("../../api/index.js");
    const seed = getDefaultData();
    const dataPath = await makeTempDataPath(seed);
    const app = createApp({
      dataPath,
      env: {
        NODE_ENV: "test",
        JWT_SECRET: TEST_SECRET,
        ADMIN_PASSWORD_HASH: TEST_HASH,
      },
    });

    // Unauthenticated rejected
    const unauthRes = await request(app).post("/api/portfolio").send(seed);
    expect(unauthRes.status).toBe(401);

    const agent = await loginAgent(app);

    // Unknown root field rejected
    const unknownRes = await agent
      .post("/api/portfolio")
      .send({ ...seed, extraField: true });
    expect(unknownRes.status).toBe(400);
    expect(unknownRes.body.error).toBeDefined();

    // Unsafe URLs rejected
    for (const badUrl of [
      "blob:https://example.com/123",
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "http://example.com/avatar.png",
    ]) {
      const badPayload = structuredClone(seed);
      badPayload.profile.avatar = badUrl;
      const res = await agent.post("/api/portfolio").send(badPayload);
      expect(res.status).toBe(400);
    }

    // > 3 featured projects rejected
    const tooManyFeatured = structuredClone(seed);
    tooManyFeatured.projects = [1, 2, 3, 4].map((idx) => ({
      id: `proj-${idx}`,
      name: `Project ${idx}`,
      summary: "Summary",
      description: "Description",
      technologies: ["React"],
      period: "2026",
      images: [],
      demoUrl: "",
      github: "",
      featured: true,
      sortOrder: idx - 1,
      enabled: true,
    }));
    const featuredRes = await agent
      .post("/api/portfolio")
      .send(tooManyFeatured);
    expect(featuredRes.status).toBe(400);

    // Storage remains untouched after rejections
    const storedAfterReject = JSON.parse(await fs.readFile(dataPath, "utf-8"));
    expect(storedAfterReject).toEqual(seed);

    // Valid V3 payload succeeds
    const validUpdate = structuredClone(seed);
    validUpdate.profile.name = "Sriram D";
    validUpdate.projects = [
      {
        id: "proj-1",
        name: "Portfolio V3",
        summary: "Interactive developer descent portfolio",
        description: "Built with React and Express",
        technologies: ["React", "Express"],
        period: "2026",
        images: ["https://res.cloudinary.com/demo/image/upload/sample.webp"],
        demoUrl: "https://example.com",
        github: "https://github.com/example/repo",
        featured: true,
        sortOrder: 0,
        enabled: true,
      },
    ];
    const okRes = await agent.post("/api/portfolio").send(validUpdate);
    expect(okRes.status).toBe(200);
    expect(okRes.body.success).toBe(true);

    const storedAfterSave = JSON.parse(await fs.readFile(dataPath, "utf-8"));
    expect(storedAfterSave.profile.name).toBe("Sriram D");
    expect(storedAfterSave.projects).toHaveLength(1);
  });
});

describe("Body limits & sanitized error responses (QA-02)", () => {
  test("AC-QA-03.2: enforces 2mb limit on /api/portfolio and 16kb limit on /api/login & /api/contact", async () => {
    const { createApp } = await import("../../api/index.js");
    const app = createApp({
      dataPath: await makeTempDataPath(null),
      env: {
        NODE_ENV: "test",
        JWT_SECRET: TEST_SECRET,
        ADMIN_PASSWORD_HASH: TEST_HASH,
      },
    });
    const agent = await loginAgent(app);

    const oversizedPortfolio = JSON.stringify({
      blob: "a".repeat(2 * 1024 * 1024 + 1024),
    });
    const portfolioRes = await agent
      .post("/api/portfolio")
      .set("Content-Type", "application/json")
      .send(oversizedPortfolio);
    expect(portfolioRes.status).toBe(413);
    expect(portfolioRes.body).toEqual({ error: "Payload too large" });

    const oversizedSmall = JSON.stringify({
      password: "a".repeat(20 * 1024),
    });
    const loginRes = await request(app)
      .post("/api/login")
      .set("Content-Type", "application/json")
      .send(oversizedSmall);
    expect(loginRes.status).toBe(413);
    expect(loginRes.body).toEqual({ error: "Payload too large" });

    const contactRes = await request(app)
      .post("/api/contact")
      .set("Content-Type", "application/json")
      .send(oversizedSmall);
    expect(contactRes.status).toBe(413);
    expect(contactRes.body).toEqual({ error: "Payload too large" });
  });

  test("AC-QA-03.3: returns sanitized JSON errors without stack traces, paths, or internal messages", async () => {
    const { createApp } = await import("../../api/index.js");
    const secretLeakMessage =
      "EACCES: permission denied, open '/srv/secrets/.env' token=ghp_SECRET123";
    const failingApp = createApp({
      env: {
        NODE_ENV: "production",
        JWT_SECRET: TEST_SECRET,
        ADMIN_PASSWORD_HASH: TEST_HASH,
      },
      storage: {
        getData: async () => {
          throw new Error(secretLeakMessage);
        },
        saveData: async () => {
          throw new Error(secretLeakMessage);
        },
      },
    });

    const getRes = await request(failingApp).get("/api/portfolio");
    expect(getRes.status).toBe(500);
    expect(getRes.body).toEqual({ error: "Internal server error" });
    expect(JSON.stringify(getRes.body)).not.toContain("ghp_SECRET123");
    expect(JSON.stringify(getRes.body)).not.toContain("/srv/secrets");
    expect(JSON.stringify(getRes.body)).not.toContain("stack");

    const callRes = await request(failingApp).get("/api/contact/call");
    expect(callRes.status).toBe(500);
    expect(callRes.body).toEqual({ error: "Internal server error" });

    const badJsonRes = await request(failingApp)
      .post("/api/login")
      .set("Content-Type", "application/json")
      .send("{invalid-json");
    expect(badJsonRes.status).toBe(400);
    expect(badJsonRes.body).toEqual({ error: "Invalid JSON payload" });
  });
});
