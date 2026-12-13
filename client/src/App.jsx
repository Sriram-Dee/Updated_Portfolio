import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import axios from "axios";
import { ThemeProvider } from "@/theme/ThemeProvider";
import { PortfolioProvider } from "@/app/PortfolioContext";
import { AppRoutes } from "@/app/router";

axios.defaults.withCredentials = true;

function App() {
  return (
    <ThemeProvider>
      <PortfolioProvider>
        <BrowserRouter>
          <Toaster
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
              success: {
                iconTheme: {
                  primary: "var(--color-success, #4ADE80)",
                  secondary: "var(--color-on-accent, #0B1220)",
                },
              },
              error: {
                iconTheme: {
                  primary: "var(--color-error, #F87171)",
                  secondary: "var(--color-on-accent, #0B1220)",
                },
              },
            }}
          />
          <AppRoutes />
        </BrowserRouter>
      </PortfolioProvider>
    </ThemeProvider>
  );
}

export default App;
