import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";
import {
  admin,
  operator,
  renderApp,
  startFakeServer,
  unauthorized,
  viewer,
} from "./test_helper";

const asset = {
  assetId: "GEN-001",
  type: "generator",
  location: { latitude: 21.1, longitude: 79.05 },
  fuelPercent: 5,
  lastServiceDate: "2026-12-01",
  faultCodes: ["E12"],
  status: "Critical",
  reasons: [
    { ruleId: "fuel-critical", status: "Critical", message: "Fuel is below 10%" },
  ],
};

const assetList = {
  assets: [asset],
  counts: { OK: 11, Warning: 9, Critical: 7 },
  total: 27,
  page: 1,
  limit: 20,
};

const operatorRoutes = {
  "GET /auth/me": [200, { user: operator }] as [number, object],
  "GET /assets": [200, assetList] as [number, object],
};

const viewerRoutes = {
  ...operatorRoutes,
  "GET /auth/me": [200, { user: viewer }] as [number, object],
};

const fillInput = async (label: RegExp, value: string) => {
  const user = userEvent.setup();
  const input = screen.getByLabelText(label);
  await user.clear(input);
  await user.type(input, value);
};

describe("when admin is logged in", () => {
  test("add and edit buttons are shown", async () => {
    startFakeServer({
      ...operatorRoutes,
      "GET /auth/me": [200, { user: admin }],
    });
    renderApp();

    expect(
      await screen.findByRole("button", { name: "Edit GEN-001" })
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Add asset" })).toBeVisible();
  });
});

describe("list of the assets", () => {
  test("shows status of an asset with the reason", async () => {
    startFakeServer(viewerRoutes);
    renderApp();

    const row = (await screen.findByText("GEN-001")).closest("tr")!;
    expect(within(row).getByText("Critical")).toBeVisible();
    expect(within(row).getByText("Fuel is below 10%")).toBeVisible();
    expect(within(row).getByText("5%")).toBeVisible();
  });

  test("can be filtered by status and filter can be removed", async () => {
    const requests = startFakeServer(viewerRoutes);
    const user = userEvent.setup();
    renderApp();

    const button = await screen.findByRole("button", { name: "7 Critical" });
    await user.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(requests.at(-1)?.params).toMatchObject({
      status: "Critical",
      page: 1,
    });

    await user.click(button);
    expect(button).toHaveAttribute("aria-pressed", "false");
  });

  test("can be filtered by type and filter can be removed", async () => {
    const requests = startFakeServer(viewerRoutes);
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole("combobox", { name: "Type" }));
    await user.click(screen.getByRole("option", { name: "generator" }));
    expect(screen.getByRole("combobox", { name: "Type" })).toHaveTextContent(
      "generator"
    );
    expect(requests.at(-1)?.params).toMatchObject({ type: "generator", page: 1 });

    await user.click(screen.getByRole("combobox", { name: "Type" }));
    await user.click(screen.getByRole("option", { name: "All" }));
    expect(screen.getByRole("combobox", { name: "Type" })).toHaveTextContent("All");
  });

  test("tells that no assets match when filtered list is empty", async () => {
    startFakeServer({
      ...viewerRoutes,
      "GET /assets": [200, { ...assetList, assets: [], total: 0 }],
    });
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole("combobox", { name: "Type" }));
    await user.click(screen.getByRole("option", { name: "radio" }));
    expect(
      await screen.findByText("No assets match these filters.")
    ).toBeVisible();
  });

  test("tells what to do when there are no assets", async () => {
    startFakeServer({
      ...operatorRoutes,
      "GET /assets": [
        200,
        { ...assetList, assets: [], total: 0, counts: { OK: 0, Warning: 0, Critical: 0 } },
      ],
    });
    renderApp();
    expect(await screen.findByText(/No assets yet/)).toBeVisible();
  });

  test("error is shown and user can try again", async () => {
    let isDown = true;
    startFakeServer({
      ...viewerRoutes,
      "GET /assets": () =>
        isDown ? [500, { message: "Internal server error" }] : [200, assetList],
    });
    const user = userEvent.setup();
    renderApp();

    expect(await screen.findByText("Internal server error")).toBeVisible();
    isDown = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("GEN-001")).toBeVisible();
  });

  test("login page is shown if login is expired", async () => {
    startFakeServer({ ...viewerRoutes, "GET /assets": unauthorized });
    renderApp();
    expect(await screen.findByRole("button", { name: "Log in" })).toBeVisible();
  });
});

describe("when user is a viewer", () => {
  test("add and edit buttons are not shown", async () => {
    startFakeServer(viewerRoutes);
    renderApp();
    await screen.findByText("GEN-001");

    expect(screen.queryByRole("button", { name: "Add asset" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Edit/ })).toBeNull();
  });
});

describe("when user is an operator", () => {
  test("new asset can be added", async () => {
    const requests = startFakeServer({
      ...operatorRoutes,
      "POST /assets": [201, { asset }],
    });
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole("button", { name: "Add asset" }));
    await fillInput(/asset id/i, "VEH-050");
    await fillInput(/latitude/i, "21.5");
    await fillInput(/longitude/i, "79.5");
    await fillInput(/fuel/i, "45");
    await fillInput(/last service/i, "2026-12-01");
    await fillInput(/fault codes/i, "E12, P0420,");
    await user.click(screen.getByRole("button", { name: "Save asset" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const post = requests.find((request) => request.route === "POST /assets");
    expect(post?.body).toEqual({
      assetId: "VEH-050",
      type: "vehicle",
      location: { latitude: 21.5, longitude: 79.5 },
      fuelPercent: 45,
      lastServiceDate: "2026-12-01",
      faultCodes: ["E12", "P0420"],
    });
    // list is loaded again after saving
    expect(requests.at(-1)?.route).toBe("GET /assets");
  });

  test("wrong values are not sent to the server", async () => {
    const requests = startFakeServer(operatorRoutes);
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole("button", { name: "Add asset" }));
    await fillInput(/fuel/i, "150");
    await user.click(screen.getByRole("button", { name: "Save asset" }));

    expect(await screen.findByText("Asset ID is required")).toBeVisible();
    expect(screen.getByText("Fuel must be between 0 and 100")).toBeVisible();
    expect(requests.some((request) => request.route === "POST /assets")).toBe(
      false
    );
  });

  test("asset can be updated, but not its asset id", async () => {
    const requests = startFakeServer({
      ...operatorRoutes,
      "PUT /assets/GEN-001": [200, { asset }],
    });
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole("button", { name: "Edit GEN-001" }));
    expect(screen.getByLabelText(/asset id/i)).toBeDisabled();
    expect(screen.getByLabelText(/fault codes/i)).toHaveValue("E12");
    await fillInput(/fuel/i, "60");
    await user.click(screen.getByRole("button", { name: "Save asset" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const put = requests.find((request) => request.route.startsWith("PUT"));
    expect(put?.body).toMatchObject({ fuelPercent: 60, faultCodes: ["E12"] });
  });

  test("errors of the server are shown in the form", async () => {
    startFakeServer({
      ...operatorRoutes,
      "PUT /assets/GEN-001": [
        400,
        {
          message: "Validation failed",
          errors: { "location.latitude": "Invalid latitude" },
        },
      ],
    });
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole("button", { name: "Edit GEN-001" }));
    await user.click(screen.getByRole("button", { name: "Save asset" }));

    expect(await screen.findByText("Validation failed")).toBeVisible();
    expect(screen.getByText("Invalid latitude")).toBeVisible();
  });
});
