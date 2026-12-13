import { lazy } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import axios from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/pages/Login", () => ({
  default: function MockLogin() {
    return <div data-testid="login-page">Login Page</div>;
  },
}));

vi.mock("@/pages/Admin", () => ({
  default: function MockAdmin() {
    return <div data-testid="admin-page">Admin Dashboard</div>;
  },
}));

import ProtectedRoute from "../components/ProtectedRoute";
import { AppRoutes } from "../app/router";
import App from "../App";

function MockPortfolioShell() {
  return <div data-testid="portfolio-shell">Portfolio Shell</div>;
}

const LazyMockProjectsGrid = lazy(async () => ({
  default: function MockProjectsGrid() {
    return <div data-testid="projects-grid">Projects Grid</div>;
  },
}));

const LazyMockProjectOverlay = lazy(async () => ({
  default: function MockProjectOverlay() {
    return <div data-testid="project-overlay">Project Overlay</div>;
  },
}));

const testComponents = {
  PortfolioShell: MockPortfolioShell,
  ProjectsGrid: LazyMockProjectsGrid,
  ProjectOverlay: LazyMockProjectOverlay,
};

function createDeferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("SH-03: ProtectedRoute, AppRouter & App", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("axios credentials configuration", () => {
    it("enables axios.defaults.withCredentials = true for cookie auth", () => {
      expect(axios.defaults.withCredentials).toBe(true);
    });
  });

  describe("ProtectedRoute", () => {
    it("keeps children unmounted and displays a role=status indicator while POST /api/verify-token is in flight", async () => {
      const deferred = createDeferred();
      const fetchMock = vi.fn().mockReturnValue(deferred.promise);
      vi.stubGlobal("fetch", fetchMock);
      const getItemSpy = vi.spyOn(Storage.prototype, "getItem");

      render(
        <MemoryRouter initialEntries={["/admin"]}>
          <Routes>
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <div data-testid="secret-admin">Secret Admin Content</div>
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<div>Login Page</div>} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByRole("status")).toBeInTheDocument();
      expect(screen.queryByTestId("secret-admin")).not.toBeInTheDocument();

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/verify-token",
        expect.objectContaining({
          method: "POST",
          credentials: "include",
        })
      );
      expect(getItemSpy).not.toHaveBeenCalledWith("token");

      deferred.resolve({
        ok: true,
        status: 200,
        json: async () => ({ valid: true }),
      });

      await waitFor(() => {
        expect(screen.getByTestId("secret-admin")).toBeInTheDocument();
      });
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });

    it("redirects to /login on 401 without ever mounting protected children", async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ error: "Unauthorized" }),
      });
      vi.stubGlobal("fetch", fetchMock);

      const childMountSpy = vi.fn();
      function SpyAdmin() {
        childMountSpy();
        return <div data-testid="secret-admin">Secret Admin Content</div>;
      }

      render(
        <MemoryRouter initialEntries={["/admin"]}>
          <Routes>
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <SpyAdmin />
                </ProtectedRoute>
              }
            />
            <Route
              path="/login"
              element={<div data-testid="login-route">Login Route</div>}
            />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByTestId("login-route")).toBeInTheDocument();
      });
      expect(childMountSpy).not.toHaveBeenCalled();
      expect(screen.queryByTestId("secret-admin")).not.toBeInTheDocument();
    });

    it("redirects to /login when /api/verify-token returns valid: false", async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ valid: false }),
      });
      vi.stubGlobal("fetch", fetchMock);

      render(
        <MemoryRouter initialEntries={["/admin"]}>
          <Routes>
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <div data-testid="secret-admin">Secret Admin Content</div>
                </ProtectedRoute>
              }
            />
            <Route
              path="/login"
              element={<div data-testid="login-route">Login Route</div>}
            />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByTestId("login-route")).toBeInTheDocument();
      });
      expect(screen.queryByTestId("secret-admin")).not.toBeInTheDocument();
    });

    it("redirects to /login on network error", async () => {
      const fetchMock = vi.fn().mockRejectedValue(new Error("Network error"));
      vi.stubGlobal("fetch", fetchMock);

      render(
        <MemoryRouter initialEntries={["/admin"]}>
          <Routes>
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <div data-testid="secret-admin">Secret Admin Content</div>
                </ProtectedRoute>
              }
            />
            <Route
              path="/login"
              element={<div data-testid="login-route">Login Route</div>}
            />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByTestId("login-route")).toBeInTheDocument();
      });
      expect(screen.queryByTestId("secret-admin")).not.toBeInTheDocument();
    });
  });

  describe("AppRoutes", () => {
    it("renders PortfolioShell on /", async () => {
      render(
        <MemoryRouter initialEntries={["/"]}>
          <AppRoutes components={testComponents} />
        </MemoryRouter>
      );

      expect(await screen.findByTestId("portfolio-shell")).toBeInTheDocument();
    });

    it("renders lazy ProjectsGrid on /projects", async () => {
      render(
        <MemoryRouter initialEntries={["/projects"]}>
          <AppRoutes components={testComponents} />
        </MemoryRouter>
      );

      expect(await screen.findByTestId("projects-grid")).toBeInTheDocument();
    });

    it("renders PortfolioShell and lazy ProjectOverlay on /projects/:id", async () => {
      render(
        <MemoryRouter initialEntries={["/projects/proj-1"]}>
          <AppRoutes components={testComponents} />
        </MemoryRouter>
      );

      expect(await screen.findByTestId("portfolio-shell")).toBeInTheDocument();
      expect(await screen.findByTestId("project-overlay")).toBeInTheDocument();
    });

    it("renders lazy Login page on /login", async () => {
      render(
        <MemoryRouter initialEntries={["/login"]}>
          <AppRoutes components={testComponents} />
        </MemoryRouter>
      );

      expect(await screen.findByTestId("login-page")).toBeInTheDocument();
    });

    it("gates /admin with ProtectedRoute and mounts lazy Admin only after verification", async () => {
      const deferred = createDeferred();
      const fetchMock = vi.fn().mockReturnValue(deferred.promise);
      vi.stubGlobal("fetch", fetchMock);

      render(
        <MemoryRouter initialEntries={["/admin"]}>
          <AppRoutes components={testComponents} />
        </MemoryRouter>
      );

      expect(screen.getByRole("status")).toBeInTheDocument();
      expect(screen.queryByTestId("admin-page")).not.toBeInTheDocument();

      deferred.resolve({
        ok: true,
        status: 200,
        json: async () => ({ valid: true }),
      });

      expect(await screen.findByTestId("admin-page")).toBeInTheDocument();
    });

    it("redirects /admin to /login when token verification fails", async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ valid: false }),
      });
      vi.stubGlobal("fetch", fetchMock);

      render(
        <MemoryRouter initialEntries={["/admin"]}>
          <AppRoutes components={testComponents} />
        </MemoryRouter>
      );

      expect(await screen.findByTestId("login-page")).toBeInTheDocument();
      expect(screen.queryByTestId("admin-page")).not.toBeInTheDocument();
    });

    it("renders an accessible 404 view with a link back to / on unknown routes", async () => {
      render(
        <MemoryRouter initialEntries={["/does-not-exist"]}>
          <AppRoutes components={testComponents} />
        </MemoryRouter>
      );

      expect(
        screen.getByRole("heading", { name: /404|not found/i })
      ).toBeInTheDocument();
      const homeLink = screen.getByRole("link", {
        name: /back|home|portfolio/i,
      });
      expect(homeLink).toHaveAttribute("href", "/");
    });
  });

  describe("App shell root", () => {
    it("wraps the router in ThemeProvider and PortfolioProvider with a single /api/portfolio fetch", async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          profile: { name: "Sriram" },
          settings: {},
        }),
      });
      vi.stubGlobal("fetch", fetchMock);
      window.history.pushState({}, "", "/login");

      render(<App />);

      expect(await screen.findByTestId("login-page")).toBeInTheDocument();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/portfolio",
        expect.objectContaining({
          method: "GET",
          credentials: "include",
        })
      );
    });
  });
});
