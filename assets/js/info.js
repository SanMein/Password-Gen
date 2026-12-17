import { initTheme } from "./theme.js";

const theme = initTheme();
const button = document.getElementById("themeModeButton");
const label = button?.querySelector(".theme-mode-label");

function updateThemeLabel() {
  const dark = theme.mode === "dark";
  if (label) label.textContent = dark ? "Тёмная" : "Светлая";
  if (button) button.setAttribute("aria-label", dark ? "Включить светлую тему" : "Включить тёмную тему");
}

button?.addEventListener("click", () => window.requestAnimationFrame(updateThemeLabel));
updateThemeLabel();
