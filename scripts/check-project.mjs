import { readFile, access } from "node:fs/promises";
import { constants } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const requiredFiles = [
  "index.html", "404.html", "manifest.webmanifest", "service-worker.js", "_headers", "robots.txt",
  "about.html", "sources.html", "privacy.html", "accessibility.html", "terms.html",
  "assets/css/theme.css", "assets/css/style.css", "assets/js/theme.js", "assets/js/app.js", "assets/js/info.js",
  "assets/data/wordlists.js", "assets/icons/icon.svg", "assets/icons/icon-192.png", "assets/icons/icon-512.png",
  "scripts/visual-qa.mjs"
];
const errors = [];
const warnings = [];

async function textFile(relativePath) {
  return readFile(path.join(root, relativePath), "utf8");
}

for (const file of requiredFiles) {
  try { await access(path.join(root, file), constants.R_OK); }
  catch { errors.push(`Не найден обязательный файл: ${file}`); }
}

const html = await textFile("index.html");
const css = await textFile("assets/css/theme.css");
const layout = await textFile("assets/css/style.css");
const app = await textFile("assets/js/app.js");
const worker = await textFile("service-worker.js");

const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
for (const id of new Set(duplicateIds)) errors.push(`Повторяется HTML id: ${id}`);

for (const match of html.matchAll(/\b(?:src|href)=["'](\.[^"'#?]+)["']/g)) {
  const relative = match[1].replace(/^\.\//, "");
  if (relative.startsWith("http")) continue;
  try { await access(path.join(root, relative), constants.R_OK); }
  catch { errors.push(`Локальная ссылка ведёт на отсутствующий файл: ${match[1]}`); }
}

for (const token of ["--bg-canvas", "--bg-surface", "--bg-elevated", "--border-subtle", "--text-primary", "--accent-wolframium", "--radius-lg", "--ease-mechanical"]) {
  if (!css.includes(token)) errors.push(`В системе тем отсутствует токен ${token}`);
}
for (const breakpoint of ["1050px", "900px", "720px", "640px", "420px"]) {
  if (!layout.includes(breakpoint)) warnings.push(`Не найден ожидаемый адаптивный брейкпоинт ${breakpoint}`);
}
if (!layout.includes("prefers-reduced-motion")) errors.push("Не найдена обработка prefers-reduced-motion.");
if (!layout.includes("user-select: none") || !layout.includes("user-select: text")) errors.push("Не найдено разделение выделения интерфейса и полей ввода.");
if (!app.includes("crypto.getRandomValues")) errors.push("Не найден криптографический источник случайных чисел.");
if (app.includes("Math.random")) errors.push("В генераторе обнаружен Math.random; для паролей он не допускается.");
if (!worker.includes("APP_SHELL") || !worker.includes("caches.open")) errors.push("Service Worker не содержит перечень ресурсов и кэширование.");
if (!/Ctrl\/?⌘ K/.test(html) || !app.includes("(event.ctrlKey || event.metaKey) && event.key.toLowerCase() === \"k\"")) warnings.push("Проверьте сочетание Ctrl/⌘ K для глобального поиска.");

const i18nKeys = [...html.matchAll(/\bdata-i18n=["']([^"']+)["']/g)].map((match) => match[1]);
for (const key of new Set(i18nKeys)) {
  if (!app.includes(`${key}:`)) errors.push(`Для data-i18n="${key}" не найден ключ локализации.`);
}

for (const family of ["wolframium", "uranium", "aurum", "argentum", "cuprum"]) {
  for (const mode of ["light", "dark"]) {
    const name = `theme-${family}-${mode}.webmanifest`;
    try {
      const manifest = JSON.parse(await textFile(name));
      if (!manifest.start_url || !manifest.icons?.length) errors.push(`Манифест ${name} неполон.`);
    } catch (error) {
      errors.push(`Некорректный манифест ${name}: ${error.message}`);
    }
  }
}

if (errors.length) {
  console.error(`Проверка завершилась с ошибками (${errors.length}):`);
  for (const error of errors) console.error(`  [ОШИБКА] ${error}`);
} else {
  console.log("Статическая проверка пройдена: обязательные файлы, ссылки, токены, локализация и манифесты на месте.");
}
for (const warning of warnings) console.warn(`  [ПРЕДУПРЕЖДЕНИЕ] ${warning}`);
if (!errors.length && warnings.length === 0) console.log("Критических замечаний не найдено.");
if (errors.length) process.exitCode = 1;
