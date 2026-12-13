import { Suspense, lazy } from "react";
import { Link, Outlet, Route, Routes } from "react-router-dom";
import axios from "axios";
import ProtectedRoute from "@/components/ProtectedRoute";

axios.defaults.withCredentials = true;

const portfolioShellModules = import.meta.glob("./PortfolioShell.jsx", {
  eager: true,
});

const lazySectionModules = import.meta.glob([
  "../sections/ProjectsGrid.jsx",
  "../sections/ProjectOverlay.jsx",
]);

function DefaultPortfolioFallback() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="min-h-dvh w-full px-6 py-16"
      style={{
        backgroundColor: "var(--color-main, #0B1220)",
        color: "var(--color-text-primary, #F8FAFC)",
      }}
    >
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-body">Portfolio content is loading.</p>
      </div>
    </main>
  );
}

function createLazyModule(modules, key, fallbackComponent) {
  const loader = modules[key];
  if (!loader) {
    return fallbackComponent;
  }
  return lazy(loader);
}

const DefaultPortfolioShell =
  portfolioShellModules["./PortfolioShell.jsx"]?.default ??
  DefaultPortfolioFallback;

const LazyProjectsGrid = createLazyModule(
  lazySectionModules,
  "../sections/ProjectsGrid.jsx",
  function MissingProjectsGrid() {
    return <NotFoundPage />;
  }
);

const LazyProjectOverlay = createLazyModule(
  lazySectionModules,
  "../sections/ProjectOverlay.jsx",
  function MissingProjectOverlay() {
    return null;
  }
);

const LazyLogin = lazy(() => import("@/pages/Login"));
const LazyAdmin = lazy(() => import("@/pages/Admin"));
const LazyToaster = lazy(() =>
  import("react-hot-toast").then((mod) => ({ default: mod.Toaster }))
);

function AdminToaster() {
  return (
    <Suspense fallback={null}>
      <LazyToaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: "var(--color-surface-elevated, #162033)",
            color: "var(--color-text-primary, #F8FAFC)",
            border: "1px solid var(--color-border, #3A4353)",
            borderRadius: "12px",
            boxShadow:
              "var(--shadow-lg, 0 12px 24px -4px rgba(0, 0, 0, 0.45))",
          },
        }}
      />
    </Suspense>
  );
}

/**
 * Accessible Suspense fallback displayed while lazy route chunks load.
 */
export function RouteFallback({ label = "Loading page..." }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-dvh w-full items-center justify-center px-6 py-16"
      style={{
        backgroundColor: "var(--color-main, #0B1220)",
        color: "var(--color-text-primary, #F8FAFC)",
      }}
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <div
          aria-hidden="true"
          className="h-9 w-9 animate-spin rounded-full border-2 border-t-transparent"
          style={{
            borderColor: "var(--color-accent, #22D3EE)",
            borderTopColor: "transparent",
          }}
        />
        <p className="text-sm font-medium">{label}</p>
      </div>
    </div>
  );
}

/**
 * Accessible 404 Not Found view with navigation back to the portfolio home route.
 */
export function NotFoundPage() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-dvh w-full items-center justify-center px-6 py-16"
      style={{
        backgroundColor: "var(--color-main, #0B1220)",
        color: "var(--color-text-primary, #F8FAFC)",
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border p-8 text-center shadow-lg"
        style={{
          backgroundColor: "var(--color-surface, #162033)",
          borderColor: "var(--color-border, #3A4353)",
        }}
      >
        <p
          className="text-sm font-semibold uppercase tracking-widest"
          style={{ color: "var(--color-accent, #22D3EE)" }}
        >
          404
        </p>
        <h1 className="mt-2 text-h2">Page not found</h1>
        <p
          className="mt-3 text-body"
          style={{ color: "var(--color-text-secondary, #CBD5E1)" }}
        >
          The page you are looking for does not exist or may have moved.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl px-6 py-2.5 text-sm font-semibold transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{
            backgroundColor: "var(--color-accent, #22D3EE)",
            color: "var(--color-on-accent, #0B1220)",
          }}
        >
          Back to portfolio
        </Link>
      </div>
    </main>
  );
}

function PortfolioOverlayLayout({ PortfolioShellComponent }) {
  return (
    <>
      <PortfolioShellComponent renderOutlet={false} />
      <Outlet />
    </>
  );
}

/**
 * Application route tree exported separately from BrowserRouter so tests can mount
 * routes inside MemoryRouter and optionally override route components.
 */
export function AppRoutes({ components = {} } = {}) {
  const PortfolioShellComponent =
    components.PortfolioShell ?? DefaultPortfolioShell;
  const ProjectsGridComponent = components.ProjectsGrid ?? LazyProjectsGrid;
  const ProjectOverlayComponent =
    components.ProjectOverlay ?? LazyProjectOverlay;
  const LoginComponent = components.Login ?? LazyLogin;
  const AdminComponent = components.Admin ?? LazyAdmin;
  const NotFoundComponent = components.NotFound ?? NotFoundPage;

  return (
    <Routes>
      <Route
        element={
          <PortfolioOverlayLayout
            PortfolioShellComponent={PortfolioShellComponent}
          />
        }
      >
        <Route path="/" element={null} />
        <Route
          path="/projects/:id"
          element={
            <Suspense
              fallback={<RouteFallback label="Loading project details..." />}
            >
              <ProjectOverlayComponent />
            </Suspense>
          }
        />
      </Route>
      <Route
        path="/projects"
        element={
          <Suspense fallback={<RouteFallback label="Loading projects..." />}>
            <ProjectsGridComponent />
          </Suspense>
        }
      />
      <Route
        path="/login"
        element={
          <Suspense fallback={<RouteFallback label="Loading login..." />}>
            <AdminToaster />
            <LoginComponent />
          </Suspense>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <Suspense fallback={<RouteFallback label="Loading admin..." />}>
              <AdminToaster />
              <AdminComponent />
            </Suspense>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<NotFoundComponent />} />
    </Routes>
  );
}

export default AppRoutes;
