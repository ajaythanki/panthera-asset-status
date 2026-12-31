import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Toasts use matchMedia, but it is not available in jsdom
vi.stubGlobal("matchMedia", () => ({ matches: false }));

afterEach(cleanup);
