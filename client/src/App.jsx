import { BrowserRouter } from "react-router-dom";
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
          <AppRoutes />
        </BrowserRouter>
      </PortfolioProvider>
    </ThemeProvider>
  );
}

export default App;
