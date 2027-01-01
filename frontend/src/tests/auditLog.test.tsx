import { screen, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { renderApp, startFakeServer, viewer } from "./test_helper";

const auditLogs = [
  {
    id: "3",
    ruleId: "fuel-low",
    action: "update",
    changedBy: "admin",
    changes: [{ field: "value", oldValue: 25, newValue: 30 }],
    createdAt: "2027-01-01T05:44:04.942Z",
  },
  {
    id: "2",
    assetId: "GEN-001",
    action: "update",
    changedBy: "operator",
    changes: [
      { field: "fuelPercent", oldValue: 40, newValue: 3 },
      { field: "faultCodes", oldValue: [], newValue: ["E12"] },
    ],
    createdAt: "2026-12-31T05:44:04.942Z",
  },
  {
    id: "1",
    assetId: "GEN-001",
    action: "create",
    changedBy: "operator",
    changes: [
      { field: "location", newValue: { latitude: 21.100000000000001, longitude: 79.0000001 } },
    ],
    createdAt: "2026-12-30T05:44:04.942Z",
  },
];

const routes = {
  "GET /auth/me": [200, { user: viewer }] as [number, object],
  "GET /audit-logs": [200, { auditLogs, total: 3, page: 1, limit: 20 }] as [
    number,
    object,
  ],
};

describe("audit log page", () => {
  test("shows who changed what", async () => {
    startFakeServer(routes);
    renderApp("/audit-log");

    const row = (await screen.findByText("Fuel: 40% → 3%")).closest("tr")!;
    expect(within(row).getByText("operator")).toBeVisible();
    expect(within(row).getByText("Updated GEN-001")).toBeVisible();
    expect(within(row).getByText("Fault codes: none → E12")).toBeVisible();
  });

  test("shows changes of a rule", async () => {
    startFakeServer(routes);
    renderApp("/audit-log");

    const row = (await screen.findByText("Limit: 25 → 30")).closest("tr")!;
    expect(within(row).getByText("admin")).toBeVisible();
    expect(within(row).getByText("Updated rule fuel-low")).toBeVisible();
  });

  test("shows values of a new asset without old values", async () => {
    startFakeServer(routes);
    renderApp("/audit-log");

    expect(await screen.findByText("Added GEN-001")).toBeVisible();
    expect(screen.getByText("Location: 21.1, 79")).toBeVisible();
  });

  test("can show changes of only one asset", async () => {
    const requests = startFakeServer(routes);
    renderApp("/audit-log?assetId=GEN-001");

    expect(
      await screen.findByRole("heading", { name: "Audit log of GEN-001" })
    ).toBeVisible();
    await screen.findByText("Added GEN-001");
    const request = requests.find(({ route }) => route === "GET /audit-logs");
    expect(request?.params).toMatchObject({ assetId: "GEN-001" });
  });
});
