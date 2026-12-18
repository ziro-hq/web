import "@fontsource-variable/geist-mono";
import { IconContext } from "@phosphor-icons/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <IconContext.Provider value={{ weight: "regular" }}>
      <App />
    </IconContext.Provider>
  </StrictMode>,
);
