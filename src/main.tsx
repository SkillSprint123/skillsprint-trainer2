import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

const container = document.getElementById("root");

if (!container) {
  throw new Error("Trainer root element is missing");
}

createRoot(container).render(
  <StrictMode>
    <main>
      <h1>SkillSprint Trainer</h1>
    </main>
  </StrictMode>,
);
