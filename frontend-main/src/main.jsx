import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { AuthProvider } from "./context/AuthContext";
import { CurrencyProvider } from "./context/CurrencyContext";
import { LedgerProvider } from "./context/LedgerContext";
import { ThemeProvider } from "./context/ThemeContext";
import "./index.css";
import { router } from "./router";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <CurrencyProvider>
          <LedgerProvider>
            <RouterProvider router={router} />
          </LedgerProvider>
        </CurrencyProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
);
