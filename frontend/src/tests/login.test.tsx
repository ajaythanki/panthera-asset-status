import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";
import {
  operator,
  renderApp,
  startFakeServer,
  unauthorized,
  viewer,
} from "./test_helper";

const fillLoginForm = async (username: string, password: string) => {
  const user = userEvent.setup();
  if (username) await user.type(await screen.findByLabelText(/username/i), username);
  if (password) await user.type(await screen.findByLabelText(/^password/i), password);
  await user.click(await screen.findByRole("button", { name: "Log in" }));
};

describe("when user is not logged in", () => {
  test("login page is shown instead of the assets", async () => {
    startFakeServer({ "GET /auth/me": unauthorized });
    renderApp("/");
    expect(await screen.findByRole("button", { name: "Log in" })).toBeVisible();
    expect(screen.queryByText("Log out")).not.toBeInTheDocument();
  });

  test("assets are shown after a correct login", async () => {
    const requests = startFakeServer({
      "GET /auth/me": unauthorized,
      "POST /auth/login": [200, { user: operator }],
    });
    renderApp("/");
    await fillLoginForm("operator", "my-password");

    expect(await screen.findByRole("heading", { name: "Assets" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Log out" })).toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        route: "POST /auth/login",
        body: { username: "operator", password: "my-password" },
      })
    );
  });

  test("message of the server is shown if password is wrong", async () => {
    startFakeServer({
      "GET /auth/me": unauthorized,
      "POST /auth/login": [401, { message: "Invalid username or password" }],
    });
    renderApp("/");
    await fillLoginForm("operator", "wrong-password");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid username or password"
    );
  });

  test("empty form is not sent to the server", async () => {
    const requests = startFakeServer({ "GET /auth/me": unauthorized });
    renderApp("/");
    await fillLoginForm("", "");

    expect(await screen.findByText("Username is required")).toBeVisible();
    expect(screen.getByText("Password is required")).toBeVisible();
    expect(requests.map((request) => request.route)).toEqual(["GET /auth/me"]);
  });
});

describe("when user is already logged in", () => {
  test("login page is skipped", async () => {
    startFakeServer({ "GET /auth/me": [200, { user: viewer }] });
    renderApp("/login");
    expect(await screen.findByRole("heading", { name: "Assets" })).toBeVisible();
  });

  test("login page is shown after logout", async () => {
    startFakeServer({
      "GET /auth/me": [200, { user: viewer }],
      "POST /auth/logout": [200, {}],
    });
    renderApp("/");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Log out" }));

    expect(await screen.findByRole("button", { name: "Log in" })).toBeVisible();
  });
});
