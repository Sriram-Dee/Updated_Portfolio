import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

/**
 * Route guard that verifies admin cookie session via POST /api/verify-token
 * before mounting protected children, redirecting to /login on failure.
 */
const ProtectedRoute = ({ children }) => {
  const [status, setStatus] = useState("checking"); // "checking" | "authorized" | "unauthorized"

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function verifySession() {
      try {
        const response = await fetch("/api/verify-token", {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
          signal: controller.signal,
        });

        if (!response.ok) {
          if (!cancelled) {
            setStatus("unauthorized");
          }
          return;
        }

        const payload = await response.json().catch(() => null);
        if (!cancelled) {
          setStatus(payload?.valid === true ? "authorized" : "unauthorized");
        }
      } catch (err) {
        if (err?.name === "AbortError") {
          return;
        }
        if (!cancelled) {
          setStatus("unauthorized");
        }
      }
    }

    verifySession();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  if (status === "checking") {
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
            className="h-10 w-10 animate-spin rounded-full border-2 border-t-transparent"
            style={{
              borderColor: "var(--color-accent, #22D3EE)",
              borderTopColor: "transparent",
            }}
          />
          <p className="text-sm font-medium">Verifying admin session...</p>
        </div>
      </div>
    );
  }

  if (status === "unauthorized") {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
