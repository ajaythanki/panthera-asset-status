import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import express from "express";
import supertest from "supertest";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import app from "../app.js";
import { getFrontendRouter } from "../routes/frontend.js";
import { errorMiddleware, unknownEndpoint } from "../utils/middleware.js";

let frontendPath: string;

const getApi = (folderPath: string) => {
  const testApp = express();
  testApp.use(getFrontendRouter(folderPath));
  testApp.use(unknownEndpoint);
  testApp.use(errorMiddleware);
  return supertest(testApp);
};

// Small copy of the folder created by npm run build in frontend
beforeAll(async () => {
  frontendPath = await mkdtemp(path.join(tmpdir(), "frontend-"));
  await mkdir(path.join(frontendPath, "assets"));
  await writeFile(path.join(frontendPath, "index.html"), "<title>App</title>");
  await writeFile(path.join(frontendPath, "assets", "index.js"), "let a = 1;");
});

afterAll(async () => {
  await rm(frontendPath, { recursive: true });
});

describe("when frontend is opened from the server", () => {
  // Pages are only in React, so server has to return index.html for all of them
  test.each(["/", "/login", "/audit-log?assetId=VEH-001"])(
    "%s returns index.html",
    async (url) => {
      const response = await getApi(frontendPath).get(url).expect(200);
      expect(response.text).toContain("<title>App</title>");
    }
  );

  test("files of the build are returned", async () => {
    const response = await getApi(frontendPath).get("/assets/index.js");
    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("javascript");
  });

  test("missing file returns status code 404 and not index.html", async () => {
    const response = await getApi(frontendPath).get("/assets/old.js");
    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Unknown endpoint");
  });

  test("only GET requests return a page", async () => {
    await getApi(frontendPath).post("/login").expect(404);
  });

  test("path of the server is not shown if frontend is not built", async () => {
    const response = await getApi("/not/built").get("/").expect(404);
    expect(response.body.message).toBe("Frontend is not built");
  });
});

describe("when request is for the api", () => {
  test("unknown endpoint is not returned as a page", async () => {
    const response = await supertest(app).get("/api/unknown").expect(404);
    expect(response.body.message).toBe("Unknown endpoint");
  });
});

describe("when server is opened with http", () => {
  // Browser can not load these files with https, so page would be empty
  test("browser is not asked to load the files with https", async () => {
    const response = await supertest(app).get("/api/unknown");
    const policy = response.headers["content-security-policy"];
    expect(policy).toContain("script-src 'self'");
    expect(policy).not.toContain("upgrade-insecure-requests");
  });
});
