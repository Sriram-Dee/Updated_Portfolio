import { BrowserRouter, useLocation } from "react-router-dom";
import axios from "axios";
import { ThemeProvider } from "@/theme/ThemeProvider";
import { PortfolioProvider, usePortfolio } from "@/app/PortfolioContext";
import { AppRoutes } from "@/app/router";
import IntroCurtain from "@/components/portfolio/IntroCurtain";

axios.defaults.withCredentials = true;

function IntroCurtainRouteGate() {
  const { pathname } = useLocation();
  const { data } = usePortfolio();

  if (pathname !== "/") return null;
  return <IntroCurtain ownerName={data?.profile?.name} />;
}

function App() {
  return (
    <ThemeProvider>
      <PortfolioProvider>
        <BrowserRouter>
          <AppRoutes />
          <IntroCurtainRouteGate />
        </BrowserRouter>
      </PortfolioProvider>
    </ThemeProvider>
  );
}

export default App;
