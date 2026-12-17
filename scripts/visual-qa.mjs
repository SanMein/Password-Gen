import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.PORT || 4173);
const url = process.env.BASE_URL || `http://127.0.0.1:${port}/index.html`;

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.log("Визуальная проверка не запущена: пакет Playwright не установлен.");
  console.log("Базовая версия проекта не имеет внешних зависимостей. Для полной проверки установите Playwright отдельно и повторите npm run visual-qa.");
  process.exit(0);
}

const browser = await chromium.launch({ headless: true });
const failures = [];
const page = await browser.newPage();
page.on("pageerror", (error) => failures.push(`Ошибка JavaScript: ${error.message}`));
page.on("console", (message) => {
  if (message.type() === "error") failures.push(`Ошибка консоли: ${message.text()}`);
});

try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForSelector("#cryptoStatus");

    const overflow = await page.evaluate(() => ({
      document: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      body: document.body.scrollWidth > document.body.clientWidth
    }));
    if (overflow.document || overflow.body) failures.push(`Горизонтальное переполнение при ширине ${viewport.width}px.`);

    for (const family of ["wolfram", "alloy", "graphite"]) {
      await page.selectOption("#themeFamily", family);
      for (const mode of ["light", "dark"]) {
        const currentMode = await page.locator("html").getAttribute("data-theme");
        if (currentMode !== mode) await page.locator("#themeModeButton").click();
        const actual = await page.locator("html").getAttribute("data-theme-family");
        if (actual !== family) failures.push(`Не применилось семейство темы ${family}.`);
      }
    }

    await page.locator('[data-mode="random"]').click();
    await page.locator("#passwordLength").fill("32");
    await page.locator("#generateButton").click();
    const password = await page.locator("#passwordOutput").innerText();
    if (!password || password.includes("Нажмите") || password.includes("Select Generate")) failures.push(`Пароль не создан при ширине ${viewport.width}px.`);

    await page.screenshot({ path: path.join(root, `qa-${viewport.width}.png`), fullPage: true });
  }
} catch (error) {
  failures.push(error.message);
} finally {
  await browser.close();
}

if (failures.length) {
  console.error("Визуальная проверка обнаружила проблемы:");
  for (const failure of failures) console.error(`  [ОШИБКА] ${failure}`);
  process.exitCode = 1;
} else {
  console.log("Визуальная проверка пройдена для 1440px и 390px. Все три семейства тем переключаются, генерация работает.");
}
