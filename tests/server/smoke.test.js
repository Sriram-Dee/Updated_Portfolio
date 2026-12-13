import { describe, test, expect } from "@jest/globals";
import express from "express";
import request from "supertest";
import { z } from "zod";

describe("Server test runner smoke check", () => {
  test("executes ESM Jest with Supertest and Zod", async () => {
    const schema = z.object({ status: z.literal("ok") }).strict();
    const app = express();
    app.get("/health", (_req, res) => {
      res.status(200).json(schema.parse({ status: "ok" }));
    });

    const response = await request(app).get("/health");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });
});
