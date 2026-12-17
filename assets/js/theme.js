const FAMILY_NAMES = new Set(["wolframium", "uranium", "aurum", "argentum", "cuprum"]);
const MODES = new Set(["light", "dark"]);

function readPreference(key, allowed, fallback) {
  try {
    const value = localStorage.getItem(key);
    return allowed.has(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export function initTheme() {
  const root = document.documentElement;
  const familySelect = document.getElementById("themeFamily");
  const modeButton = document.getElementById("themeModeButton");
  const colorMeta = document.querySelector('meta[name="theme-color"]');
  const manifestLink = document.getElementById("app-manifest");

  const theme = {
    family: readPreference("wolframium.theme-family", FAMILY_NAMES, "wolframium"),
    mode: readPreference("wolframium.theme-mode", MODES, "light")
  };

  function apply() {
    root.dataset.themeFamily = theme.family;
    root.dataset.theme = theme.mode;

    if (familySelect) familySelect.value = theme.family;
    if (modeButton) modeButton.setAttribute("aria-pressed", String(theme.mode === "dark"));

    if (colorMeta) {
      const colors = {
        wolframium: { light: "#ECEEEF", dark: "#121417" },
        uranium: { light: "#ECEFE9", dark: "#0D110E" },
        aurum: { light: "#EFECE6", dark: "#11100E" },
        argentum: { light: "#ECEEF0", dark: "#101113" },
        cuprum: { light: "#EFECE5", dark: "#12100E" }
      };
      colorMeta.content = colors[theme.family][theme.mode];
    }

    if (manifestLink) {
      manifestLink.href = `./theme-${theme.family}-${theme.mode}.webmanifest`;
    }

    try {
      localStorage.setItem("wolframium.theme-family", theme.family);
      localStorage.setItem("wolframium.theme-mode", theme.mode);
    } catch {
      // Приложение продолжает работать, даже если хранилище браузера недоступно.
    }
  }

  function setFamily(family) {
    if (!FAMILY_NAMES.has(family)) return;
    theme.family = family;
    apply();
  }

  function setMode(mode) {
    if (!MODES.has(mode)) return;
    theme.mode = mode;
    apply();
  }

  function toggleMode() {
    setMode(theme.mode === "light" ? "dark" : "light");
  }

  familySelect?.addEventListener("change", (event) => setFamily(event.target.value));
  modeButton?.addEventListener("click", toggleMode);

  apply();
  return {
    get family() { return theme.family; },
    get mode() { return theme.mode; },
    setFamily,
    setMode,
    toggleMode,
    apply
  };
}
