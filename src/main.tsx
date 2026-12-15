import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Theme } from "@radix-ui/themes";
import "@radix-ui/themes/styles.css";
import "./theme.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* Paleta „Warsztat z iskrą”: baza Radix (red + sand), dokładne kolory nadpisane w theme.css */}
    <Theme appearance="light" accentColor="red" grayColor="sand" radius="none" scaling="100%" className="th-theme">
      <App />
    </Theme>
  </StrictMode>,
);
