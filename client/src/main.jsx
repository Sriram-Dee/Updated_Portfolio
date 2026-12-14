import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./styles/atmosphere.css";
import App from "./App.jsx";

if (typeof window !== "undefined") {
  if ("scrollRestoration" in window.history) {
    window.history.scrollRestoration = "manual";
  }

  const navEntry = window.performance?.getEntriesByType?.("navigation")?.[0];
  const isReload = navEntry?.type === "reload";
  if (isReload && window.location.hash) {
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${window.location.search}`,
    );
  }
  if (isReload || !window.location.hash) {
    window.scrollTo(0, 0);
  }

  window.addEventListener("beforeunload", () => {
    window.scrollTo(0, 0);
  });
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
