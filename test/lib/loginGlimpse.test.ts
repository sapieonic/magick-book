import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Types } from "mongoose";
import { startTestDB, stopTestDB, clearDB } from "../helpers/db";

let loadLoginGlimpse: typeof import("@/lib/loginGlimpse").loadLoginGlimpse;
let loginGlimpseAllowed: typeof import("@/lib/loginGlimpse").loginGlimpseAllowed;
let models: typeof import("@/lib/models");

const envKeys = [
  "ALLOW_DEMO_LOGIN",
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
] as const;
const saved: Partial<Record<(typeof envKeys)[number], string | undefined>> = {};

beforeAll(async () => {
  for (const key of envKeys) saved[key] = process.env[key];
  await startTestDB();
  ({ loadLoginGlimpse, loginGlimpseAllowed } = await import("@/lib/loginGlimpse"));
  models = await import("@/lib/models");
  const { connectDB } = await import("@/lib/db");
  await connectDB();
});

afterAll(async () => {
  for (const key of envKeys) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
  await stopTestDB();
});

beforeEach(async () => {
  await clearDB();
  delete process.env.ALLOW_DEMO_LOGIN;
  delete process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  delete process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
  delete process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  delete process.env.NEXT_PUBLIC_FIREBASE_APP_ID;
});

async function seedWorkspace(name: string) {
  const workspace = await models.Workspace.create({ name });
  const owner = await models.User.create({
    workspaceId: workspace._id,
    name: `${name} owner`,
    email: `${name.toLowerCase().replace(/\s+/g, "")}@example.test`,
    authProvider: "demo",
  });
  return { workspace, owner };
}

describe("loginGlimpseAllowed", () => {
  it("is off when Firebase client config is present, even if demo login is forced on", () => {
    process.env.ALLOW_DEMO_LOGIN = "true";
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "key";
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = "example.firebaseapp.com";
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "example";
    expect(loginGlimpseAllowed()).toBe(false);
  });

  it("is off in production against a persistent database unless demo login is explicit", () => {
    vi.stubEnv("NODE_ENV", "production");
    try {
      delete process.env.ALLOW_DEMO_LOGIN;
      expect(loginGlimpseAllowed()).toBe(false);
      process.env.ALLOW_DEMO_LOGIN = "true";
      expect(loginGlimpseAllowed()).toBe(true);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe("loadLoginGlimpse", () => {
  it("returns null when Firebase is configured", async () => {
    await seedWorkspace("Acme");
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "key";
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = "example.firebaseapp.com";
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "example";
    expect(await loadLoginGlimpse()).toBeNull();
  });

  it("returns null when more than one workspace exists", async () => {
    await seedWorkspace("Acme");
    await seedWorkspace("Other");
    expect(await loadLoginGlimpse()).toBeNull();
  });

  it("reads only the demo workspace and drops archived accounts", async () => {
    const { workspace, owner } = await seedWorkspace("Acme");
    const other = await seedWorkspace("Other");
    await models.Workspace.deleteOne({ _id: other.workspace._id });

    await models.Lead.create({
      workspaceId: workspace._id,
      ownerId: owner._id,
      name: "Open lead",
      stage: "qualified",
      estValue: 50000,
    });
    await models.Lead.create({
      workspaceId: workspace._id,
      ownerId: owner._id,
      name: "Archived lead",
      stage: "new",
      estValue: 999999,
      deletedAt: new Date(),
    });

    const live = await models.Account.create({ workspaceId: workspace._id, ownerId: owner._id, name: "Live Co" });
    const archived = await models.Account.create({
      workspaceId: workspace._id,
      ownerId: owner._id,
      name: "Archived Co",
      deletedAt: new Date(),
    });
    const pastDue = new Date(Date.now() - 10 * 86400000);
    await models.Invoice.create({
      workspaceId: workspace._id,
      accountId: live._id,
      number: 11,
      amount: 12000,
      status: "sent",
      issuedAt: pastDue,
      dueAt: pastDue,
    });
    await models.Invoice.create({
      workspaceId: workspace._id,
      accountId: archived._id,
      number: 12,
      amount: 8000,
      status: "sent",
      issuedAt: new Date(),
    });
    await models.Invoice.create({
      workspaceId: workspace._id,
      accountId: archived._id,
      number: 13,
      amount: 7000,
      status: "sent",
      issuedAt: new Date(),
    });
    await models.Invoice.create({
      workspaceId: workspace._id,
      accountId: archived._id,
      number: 14,
      amount: 6000,
      status: "sent",
      issuedAt: new Date(),
    });

    const glimpse = await loadLoginGlimpse();
    expect(glimpse?.workspaceName).toBe("Acme");
    expect(glimpse?.pipeline.qualified).toBe(50000);
    expect(glimpse?.pipeline.new).toBe(0);
    expect(glimpse?.invoices).toEqual([
      expect.objectContaining({ no: 11, account: "Live Co", amount: 12000, status: "overdue" }),
    ]);
  });
});
