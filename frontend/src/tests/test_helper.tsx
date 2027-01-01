import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { Toaster } from "react-hot-toast";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import api from "../api/axios";
import App from "../App";
import store from "../redux/store";

type TResponse = [status: number, data: object];
type TRoutes = Record<string, TResponse | (() => TResponse)>;

const admin = { username: "admin", role: "admin" };
const operator = { username: "operator", role: "operator" };
const viewer = { username: "viewer", role: "viewer" };
const unauthorized: TResponse = [401, { message: "Unauthorized" }];

// Fake server for the tests, routes are like { "GET /auth/me": [200, data] }
// Returns the list of all the requests that are sent
const startFakeServer = (routes: TRoutes) => {
  const requests: { route: string; params: unknown; body: unknown }[] = [];

  api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const route = `${config.method?.toUpperCase()} ${config.url}`;
    const body = config.data && JSON.parse(config.data);
    requests.push({ route, params: config.params, body });

    const result = routes[route] || [404, { message: "Unknown endpoint" }];
    const [status, data] = typeof result === "function" ? result() : result;
    const response = { status, data, config, headers: {} } as AxiosResponse;
    if (status >= 400) {
      throw new AxiosError("Failed", "ERR", config, null, response);
    }
    return response;
  };

  return requests;
};

const renderApp = (path = "/") => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>
        <Toaster />
      </QueryClientProvider>
    </Provider>
  );
};

export { admin, operator, renderApp, startFakeServer, unauthorized, viewer };
