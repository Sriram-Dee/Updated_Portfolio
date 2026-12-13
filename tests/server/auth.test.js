import { describe, test, expect } from "@jest/globals";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import request from "supertest";

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..", "..");

const TEST_PASSWORD = "correct-horse-battery-staple";
const TEST_SECRET = "test-jwt-secret-with-sufficient-entropy-32ch";
const TEST_HASH = bcrypt.hashSync(TEST_PASSWORD, 10);

function extractCookieValue(setCookieHeader, cookieName) {
  const headers = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : [setCookieHeader].filter(Boolean);
  for (const header of headers) {
    const match = header.match(new RegExp(`^${cookieName}=([^;]+)`));
    if (match) return match[1];
  }
  return null;
}

describe("Hash generator CLI (server/generate-hash.js)", () => {
  test("AC-QA-01.3: generatePasswordHash produces bcrypt hash with cost >= 10", async () => {
    const { generatePasswordHash } = await import(
      "../../server/generate-hash.js"
    );
    const hash = await generatePasswordHash(TEST_PASSWORD);

    expect(hash).toMatch(/^\$2[aby]\$(1[0-9]|[2-9][0-9])\$/);
    await expect(bcrypt.compare(TEST_PASSWORD, hash)).resolves.toBe(true);
    await expect(generatePasswordHash("")).rejects.toThrow();
  });

  test("AC-QA-01.3: CLI prints valid bcrypt hash without writing secrets", async () => {
    const cliPath = path.join(ROOT_DIR, "server", "generate-hash.js");
    const { stdout } = await execFileAsync(process.execPath, [
      cliPath,
      TEST_PASSWORD,
    ]);
    const printedHash = stdout.trim().split(/\r?\n/).pop().trim();

    expect(printedHash).toMatch(/^\$2[aby]\$(1[0-9]|[2-9][0-9])\$/);
    await expect(bcrypt.compare(TEST_PASSWORD, printedHash)).resolves.toBe(
      true,
    );
  });

  test("CLI exits non-zero when password argument is missing", async () => {
    const cliPath = path.join(ROOT_DIR, "server", "generate-hash.js");
    await expect(
      execFileAsync(process.execPath, [cliPath]),
    ).rejects.toThrow();
  });
});

describe("Auth hardening, httpOnly cookies & login rate limit (QA-01)", () => {
  test("AC-QA-01.1: fails closed with 503 when JWT_SECRET or ADMIN_PASSWORD_HASH is missing (prod & non-prod)", async () => {
    const { createApp } = await import("../../api/index.js");

    const prodApp = createApp({
      env: { NODE_ENV: "production" },
    });
    const prodRes = await request(prodApp)
      .post("/api/login")
      .send({ password: "admin" });
    expect(prodRes.status).toBe(503);
    expect(prodRes.body.error).toBeDefined();
    expect(JSON.stringify(prodRes.body)).not.toContain("JWT_SECRET");
    expect(JSON.stringify(prodRes.body)).not.toContain("ADMIN_PASSWORD_HASH");

    const devApp = createApp({
      env: { NODE_ENV: "development", JWT_SECRET: TEST_SECRET },
    });
    const devRes = await request(devApp)
      .post("/api/login")
      .send({ password: "admin" });
    expect(devRes.status).toBe(503);

    const legacyToken = jwt.sign(
      { admin: true },
      "dev-secret-change-in-production",
      { expiresIn: "2h" },
    );
    const verifyRes = await request(prodApp)
      .post("/api/verify-token")
      .set("Cookie", `portfolio_admin_token=${legacyToken}`)
      .send({});
    expect([401, 503]).toContain(verifyRes.status);
  });

  test("AC-QA-01.2 & AC-QA-02.2: valid login sets 2h httpOnly SameSite=Lax cookie without exposing token in JSON", async () => {
    const { createApp } = await import("../../api/index.js");
    const app = createApp({
      env: {
        NODE_ENV: "production",
        JWT_SECRET: TEST_SECRET,
        ADMIN_PASSWORD_HASH: TEST_HASH,
      },
    });

    const res = await request(app)
      .post("/api/login")
      .send({ password: TEST_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true });
    expect(res.body.token).toBeUndefined();

    const setCookie = res.headers["set-cookie"];
    expect(setCookie).toBeDefined();
    const cookieStr = Array.isArray(setCookie) ? setCookie.join("; ") : setCookie;
    expect(cookieStr).toContain("portfolio_admin_token=");
    expect(cookieStr).toMatch(/HttpOnly/i);
    expect(cookieStr).toMatch(/SameSite=Lax/i);
    expect(cookieStr).toMatch(/Secure/i);

    const token = extractCookieValue(setCookie, "portfolio_admin_token");
    expect(token).toBeTruthy();

    const decoded = jwt.verify(token, TEST_SECRET);
    expect(decoded.admin).toBe(true);
    expect(decoded.exp - decoded.iat).toBeLessThanOrEqual(7200);
  });

  test("rejects invalid password with 401 and malformed login payload with 400", async () => {
    const { createApp } = await import("../../api/index.js");
    const app = createApp({
      env: {
        NODE_ENV: "test",
        JWT_SECRET: TEST_SECRET,
        ADMIN_PASSWORD_HASH: TEST_HASH,
      },
    });

    const badPass = await request(app)
      .post("/api/login")
      .send({ password: "wrong-password" });
    expect(badPass.status).toBe(401);

    const emptyPass = await request(app)
      .post("/api/login")
      .send({ password: "" });
    expect(emptyPass.status).toBe(400);

    const extraField = await request(app)
      .post("/api/login")
      .send({ password: TEST_PASSWORD, extra: true });
    expect(extraField.status).toBe(400);
  });

  test("verify-token and logout lifecycle with cookie auth", async () => {
    const { createApp } = await import("../../api/index.js");
    const app = createApp({
      env: {
        NODE_ENV: "test",
        JWT_SECRET: TEST_SECRET,
        ADMIN_PASSWORD_HASH: TEST_HASH,
      },
    });
    const agent = request.agent(app);

    const unauth = await agent.post("/api/verify-token").send({});
    expect(unauth.status).toBe(401);

    const loginRes = await agent
      .post("/api/login")
      .send({ password: TEST_PASSWORD });
    expect(loginRes.status).toBe(200);

    const verified = await agent.post("/api/verify-token").send({});
    expect(verified.status).toBe(200);
    expect(verified.body).toEqual({ valid: true });

    const logoutRes = await agent.post("/api/logout").send({});
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body).toEqual({ success: true });

    const afterLogout = await agent.post("/api/verify-token").send({});
    expect(afterLogout.status).toBe(401);
  });

  test("rejects state-changing cookie-authenticated requests from untrusted Origin or Referer", async () => {
    const { createApp } = await import("../../api/index.js");
    const app = createApp({
      env: {
        NODE_ENV: "production",
        JWT_SECRET: TEST_SECRET,
        ADMIN_PASSWORD_HASH: TEST_HASH,
        CORS_ALLOWED_ORIGINS: "https://portfolio.example.com",
      },
    });
    const loginRes = await request(app)
      .post("/api/login")
      .set("Origin", "https://portfolio.example.com")
      .send({ password: TEST_PASSWORD });
    expect(loginRes.status).toBe(200);
    const token = extractCookieValue(
      loginRes.headers["set-cookie"],
      "portfolio_admin_token",
    );
    expect(token).toBeTruthy();

    const evilOrigin = await request(app)
      .post("/api/verify-token")
      .set("Cookie", `portfolio_admin_token=${token}`)
      .set("Origin", "https://evil.example.com")
      .send({});
    expect(evilOrigin.status).toBe(403);

    const evilReferer = await request(app)
      .post("/api/verify-token")
      .set("Cookie", `portfolio_admin_token=${token}`)
      .set("Referer", "https://evil.example.com/csrf.html")
      .send({});
    expect(evilReferer.status).toBe(403);

    const goodOrigin = await request(app)
      .post("/api/verify-token")
      .set("Cookie", `portfolio_admin_token=${token}`)
      .set("Origin", "https://portfolio.example.com")
      .send({});
    expect(goodOrigin.status).toBe(200);
  });

  test("AC-QA-02.1: locks out IP with 429 and Retry-After after 5 failed login attempts", async () => {
    const { createApp } = await import("../../api/index.js");
    const app = createApp({
      env: {
        NODE_ENV: "test",
        JWT_SECRET: TEST_SECRET,
        ADMIN_PASSWORD_HASH: TEST_HASH,
      },
    });

    for (let i = 0; i < 5; i += 1) {
      const attempt = await request(app)
        .post("/api/login")
        .send({ password: "wrong-password" });
      expect(attempt.status).toBe(401);
    }

    // 6th attempt must be blocked even with the correct password
    const lockedRes = await request(app)
      .post("/api/login")
      .send({ password: TEST_PASSWORD });
    expect(lockedRes.status).toBe(429);
    expect(lockedRes.headers["retry-after"]).toBeDefined();
    expect(Number(lockedRes.headers["retry-after"])).toBeGreaterThan(0);
  });
});
