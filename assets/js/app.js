import { initTheme } from "./theme.js";
import { WORDLISTS } from "../data/wordlists.js";

(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const theme = initTheme();
  const HISTORY_LIMIT = 50;
  const SETTINGS_KEY = "password-gen-w-settings-v2";
  const HISTORY_KEY = "password-gen-w-history-v2";
  const LOWER = "abcdefghijklmnopqrstuvwxyz";
  const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const DIGITS = "0123456789";
  const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.<>?";
  const AMBIGUOUS = new Set("0O1lI|`'\"");
  const LEET = Object.freeze({ A: "4", S: "$", E: "3", O: "0", I: "1", T: "7" });
  const GUESSES_PER_SECOND = 10_000_000_000;

  const DEFAULTS = Object.freeze({
    lang: "ru",
    mode: "structured",
    showStructure: true,
    projectIndex: "",
    projectName: "",
    convertLabels: false,
    includeVersion: true,
    versionNumber: 1,
    passwordLength: 24,
    wordCount: 6,
    wordLanguage: "ru",
    wordSeparator: "-",
    capitalizeWords: true,
    appendNumber: false,
    pinLength: 6,
    uniquePin: false,
    passwordPattern: "AA-####-!!",
    useLower: true,
    useUpper: true,
    useDigits: true,
    useSymbols: true,
    extraCharacters: "",
    excludedCharacters: "",
    excludeSimilar: false,
    guaranteeClasses: true,
    noRepeats: false,
    batchCount: 1,
    rememberHistory: false
  });

  const state = {
    ...DEFAULTS,
    current: null,
    batch: [],
    history: [],
    toastTimer: null
  };

  const I18N = {
    ru: {
      skipLink: "Перейти к содержимому", navTools: "Генератор",
      modeStructured: "Структурный", modeRandom: "Случайный", modePassphrase: "Парольная фраза", modePin: "PIN-код", modePattern: "По шаблону",
      localStatus: "Локальная обработка", cryptoChecking: "Проверка генератора случайных чисел…", cryptoReady: "Криптографический генератор доступен.", cryptoFailed: "Браузер не предоставляет криптографический генератор.", noUpload: "Пароли не отправляются на сервер.",
      crumbTools: "Инструменты", crumbGenerator: "Генератор паролей", searchLabel: "Поиск по режимам и настройкам", searchPlaceholder: "Найти режим или настройку",
      themeFamily: "Цветовая схема", familyAlloy: "Сплав", familyGraphite: "Графит", themeLight: "Светлая", themeDark: "Тёмная", enableDark: "Включить тёмную тему", enableLight: "Включить светлую тему",
      pageEyebrow: "ИНСТРУМЕНТЫ / БЕЗОПАСНОСТЬ", pageTitle: "Генератор паролей", pageLead: "Создавайте случайные пароли, PIN-коды и парольные фразы. Генерация выполняется непосредственно в браузере.",
      privacyNotice: "Генератор не передаёт введённые данные и готовые пароли в сеть. Сохранение истории с паролями выключено по умолчанию.",
      configuration: "КОНФИГУРАЦИЯ", settingsTitle: "Параметры генерации", output: "РЕЗУЛЬТАТ", generatedPassword: "Сгенерированный пароль", generatedLocally: "Создано на этом устройстве", showStructure: "Показать структуру", outputPlaceholder: "Нажмите «Сгенерировать», чтобы создать пароль.",
      modeTitle: {
        structured: "Структурный пароль", random: "Случайный пароль", passphrase: "Парольная фраза", pin: "PIN-код", pattern: "Пароль по шаблону"
      },
      modeDescription: {
        structured: "Добавляет к случайной последовательности выбранные обозначения проекта и номер версии.",
        random: "Создаёт пароль из выбранных букв, цифр и специальных символов.",
        passphrase: "Собирает пароль из случайно выбранных слов на русском или английском языке.",
        pin: "Создаёт цифровой код заданной длины. При необходимости цифры не повторяются.",
        pattern: "Заполняет заданный шаблон случайными символами, сохраняя фиксированные знаки."
      },
      projectIndex: "Индекс проекта", projectName: "Название сервиса", projectIndexHelp: "Необязательная метка в начале пароля.", projectNameHelp: "Необязательная метка после индекса.", convertLabels: "Преобразовывать похожие буквы", convertLabelsHelp: "Например, A → 4, E → 3, S → $.", includeVersion: "Добавлять номер версии", includeVersionHelp: "Номер будет отдельным сегментом.", versionNumber: "Номер версии",
      structuredWarning: "Метки и номер версии предсказуемы. Они не увеличивают оценку энтропии; для важных учётных записей безопаснее использовать случайный режим.",
      passwordLength: "Длина пароля", wordCount: "Количество слов", wordLanguage: "Язык слов", wordSeparator: "Разделитель", capitalizeWords: "Начинать слова с заглавной буквы", appendNumber: "Добавлять случайное число", appendNumberHelp: "Четырёхзначное число в конце фразы.", pinLength: "Длина PIN-кода", uniquePin: "Не повторять цифры", uniquePinHelp: "Длина PIN-кода не может превышать 10 цифр.", passwordPattern: "Шаблон пароля", patternHelp: "Используйте обозначения ниже. Все остальные символы останутся без изменений.", tokenUpper: "Заглавная", tokenLower: "Строчная", tokenDigit: "Цифра", tokenSymbol: "Спецсимвол", tokenAlphaNum: "Буква или цифра", tokenAny: "Любой символ",
      quickExamples: "БЫСТРЫЕ НАСТРОЙКИ", presetStructured: "Стандартная структура", presetStandard: "Стандартный · 20", presetLong: "Длинный · 32", presetMaximum: "Максимальный · 48", presetPhraseSix: "6 слов", presetPhraseTen: "10 слов", presetPinSix: "6 цифр", presetPinEight: "8 цифр",
      characterSet: "Набор символов", lowercase: "Строчные буквы", uppercase: "Заглавные буквы", digits: "Цифры", symbols: "Спецсимволы", extraCharacters: "Дополнительные символы", extraCharactersHelp: "Эти символы добавятся к выбранному набору.", excludedCharacters: "Исключить символы", excludeSimilar: "Исключать похожие символы", excludeSimilarHelp: "Убирает 0, O, 1, l и I.", guaranteeClasses: "Включить каждый выбранный тип", guaranteeClassesHelp: "В пароле будет хотя бы один символ каждого выбранного типа.", noRepeats: "Не повторять символы", noRepeatsHelp: "Символы случайной части не будут повторяться.",
      batchCount: "Количество паролей за один запуск", generate: "Сгенерировать", reset: "Сбросить настройки", inputError: "Проверьте параметры", entropyError: "Не удалось рассчитать набор символов.",
      copyPassword: "Копировать пароль", copied: "Скопировано", regenerate: "Создать ещё", estimatedStrength: "Оценка стойкости", weak: "Низкая", high: "Высокая", randomSpace: "Размер пространства вариантов", crackEstimate: "Среднее время перебора", estimateNote: "Это математическая оценка, а не прогноз реального взлома. Для расчёта условно принята скорость 10 млрд проверок в секунду и перебор половины возможных вариантов. Реальная скорость зависит от способа хранения пароля и оборудования.",
      batchOutput: "ПАКЕТНАЯ ГЕНЕРАЦИЯ", batchCreated: "Созданные пароли", copyAll: "Копировать все", exportTxt: "Скачать TXT", legendLabel: "Метки", legendRandom: "Случайная часть", legendVersion: "Версия",
      sessionData: "ДАННЫЕ СЕАНСА", historyTitle: "Недавние результаты", rememberHistory: "Сохранять историю на устройстве", clearHistory: "Очистить", historyWarning: "Сохранение включено: готовые пароли будут записываться в локальное хранилище этого браузера. Не включайте эту настройку на общедоступном устройстве.", historyEmptyTitle: "Здесь пока нет результатов", historyEmptyText: "Созданные в этом сеансе пароли появятся в этом списке.", copyRow: "Копировать", restoreRow: "Показать", deleteRow: "Удалить", historyType: "Режим", historyCopied: "Пароль скопирован.", historyRestored: "Результат восстановлен.", historyDeleted: "Запись удалена.", historyCleared: "История очищена.",
      confirmRemember: "Включить сохранение? История будет записываться в локальное хранилище браузера в открытом виде. Любой пользователь с доступом к этому профилю браузера сможет её прочитать.", confirmClearHistory: "Удалить всю историю паролей? Это действие нельзя отменить.",
      toastCopied: "Пароль скопирован в буфер обмена.", toastCopyFailed: "Не удалось скопировать пароль. Проверьте разрешения браузера.", toastBatchCopied: "Список паролей скопирован.", toastExported: "Файл подготовлен.", toastSettingsReset: "Настройки сброшены.", toastPresetApplied: "Настройки применены.", toastCryptoUnavailable: "Генерация остановлена: недоступен криптографический генератор.",
      strengthLevels: ["Слабый", "Умеренный", "Хороший", "Высокий", "Очень высокий"], chars: "симв.", words: "слов", digitsLabel: "цифр", alphabetSize: "символов в наборе", bits: "бит", variants: "вариантов",
      searchNoResults: "Совпадений нет", searchMode: "РЕЖИМ", searchSetting: "НАСТРОЙКА", searchBatch: "Пакетная генерация", searchCharset: "Набор символов", searchHistory: "История результатов",
      footerDescription: "Локальный инструмент для создания паролей и парольных фраз.", aboutLink: "О проекте", sourcesLink: "Источники", privacyLink: "Конфиденциальность", accessibilityLink: "Доступность", termsLink: "Условия",
      emptyPattern: "Введите шаблон пароля.", emptyAlphabet: "Выберите хотя бы один тип символов или укажите дополнительные символы.", lengthExceedsAlphabet: "Длина пароля превышает количество доступных уникальных символов. Уменьшите длину или разрешите повторы.",
      insufficientClasses: "Длина слишком мала для включения каждого выбранного типа. Увеличьте длину или отключите обязательное включение типов.", tooManyPinDigits: "PIN-код без повторяющихся цифр не может быть длиннее 10 символов.", missingPatternClass: "В выбранном наборе отсутствуют символы для одного из обозначений шаблона. Проверьте набор символов и исключения.", patternTooShort: "Шаблон не содержит случайных обозначений. Добавьте A, a, #, !, X или *.",
      crackUnderSecond: "менее секунды", crackSeconds: "сек.", crackMinutes: "мин.", crackHours: "ч.", crackDays: "дн.", crackYears: "лет", hugeEstimate: "практически недостижимо",
      modeShort: { structured: "Структурный", random: "Случайный", passphrase: "Фраза", pin: "PIN", pattern: "Шаблон" },
      placeholders: { projectIndex: "Например, MSF-043", projectName: "Например, Mail", extraCharacters: "Например: _-+=", excludedCharacters: "Например: 0O1lI", globalSearch: "Найти режим или настройку" },
      switchToDark: "Включить тёмную тему", switchToLight: "Включить светлую тему"
    },
    en: {
      skipLink: "Skip to content", navTools: "Generator",
      modeStructured: "Structured", modeRandom: "Random", modePassphrase: "Passphrase", modePin: "PIN code", modePattern: "Pattern",
      localStatus: "Local processing", cryptoChecking: "Checking the random number generator…", cryptoReady: "Cryptographic random generator is available.", cryptoFailed: "This browser does not provide a cryptographic random generator.", noUpload: "Passwords are not sent to a server.",
      crumbTools: "Tools", crumbGenerator: "Password generator", searchLabel: "Search modes and settings", searchPlaceholder: "Find a mode or setting",
      themeFamily: "Color scheme", familyAlloy: "Alloy", familyGraphite: "Graphite", themeLight: "Light", themeDark: "Dark", enableDark: "Enable dark theme", enableLight: "Enable light theme",
      pageEyebrow: "TOOLS / SECURITY", pageTitle: "Password generator", pageLead: "Create random passwords, PIN codes, and passphrases. Generation takes place directly in your browser.",
      privacyNotice: "The generator does not send entered data or generated passwords over the network. Password history is not saved by default.",
      configuration: "CONFIGURATION", settingsTitle: "Generation settings", output: "OUTPUT", generatedPassword: "Generated password", generatedLocally: "Created on this device", showStructure: "Show structure", outputPlaceholder: "Select Generate to create a password.",
      modeTitle: { structured: "Structured password", random: "Random password", passphrase: "Passphrase", pin: "PIN code", pattern: "Pattern-based password" },
      modeDescription: {
        structured: "Combines project labels and a version number with a random character sequence.",
        random: "Creates a password from the selected letters, digits, and special characters.",
        passphrase: "Builds a password from randomly selected Russian or English words.",
        pin: "Creates a numeric code of the selected length. Repeated digits can be disabled.",
        pattern: "Fills a template with random characters while keeping its fixed characters."
      },
      projectIndex: "Project index", projectName: "Service name", projectIndexHelp: "Optional label at the beginning of the password.", projectNameHelp: "Optional label after the index.", convertLabels: "Replace similar letters", convertLabelsHelp: "For example, A → 4, E → 3, S → $.", includeVersion: "Add a version number", includeVersionHelp: "The number is added as a separate segment.", versionNumber: "Version number",
      structuredWarning: "Labels and version numbers are predictable. They do not increase the entropy estimate. For important accounts, the random mode is safer.",
      passwordLength: "Password length", wordCount: "Number of words", wordLanguage: "Word language", wordSeparator: "Separator", capitalizeWords: "Capitalize the first letter of each word", appendNumber: "Append a random number", appendNumberHelp: "A four-digit number at the end of the phrase.", pinLength: "PIN length", uniquePin: "Do not repeat digits", uniquePinHelp: "A PIN without repeated digits cannot exceed 10 digits.", passwordPattern: "Password pattern", patternHelp: "Use the tokens below. All other characters remain unchanged.", tokenUpper: "Uppercase", tokenLower: "Lowercase", tokenDigit: "Digit", tokenSymbol: "Symbol", tokenAlphaNum: "Letter or digit", tokenAny: "Any character",
      quickExamples: "QUICK PRESETS", presetStructured: "Standard structure", presetStandard: "Standard · 20", presetLong: "Long · 32", presetMaximum: "Maximum · 48", presetPhraseSix: "6 words", presetPhraseTen: "10 words", presetPinSix: "6 digits", presetPinEight: "8 digits",
      characterSet: "Character set", lowercase: "Lowercase letters", uppercase: "Uppercase letters", digits: "Digits", symbols: "Special characters", extraCharacters: "Additional characters", extraCharactersHelp: "These characters are added to the selected set.", excludedCharacters: "Exclude characters", excludeSimilar: "Exclude similar characters", excludeSimilarHelp: "Removes 0, O, 1, l, and I.", guaranteeClasses: "Include every selected character type", guaranteeClassesHelp: "At least one character from each selected type is included.", noRepeats: "Do not repeat characters", noRepeatsHelp: "Characters in the random part will not repeat.",
      batchCount: "Passwords per generation", generate: "Generate", reset: "Reset settings", inputError: "Check the settings", entropyError: "Could not calculate the character set.",
      copyPassword: "Copy password", copied: "Copied", regenerate: "Generate again", estimatedStrength: "Estimated strength", weak: "Low", high: "High", randomSpace: "Size of the search space", crackEstimate: "Average exhaustive search time", estimateNote: "This is a mathematical estimate, not a prediction of a real attack. It assumes 10 billion checks per second and an average search of half the possible values. Actual speed depends on password storage and hardware.",
      batchOutput: "BATCH GENERATION", batchCreated: "Generated passwords", copyAll: "Copy all", exportTxt: "Download TXT", legendLabel: "Labels", legendRandom: "Random part", legendVersion: "Version",
      sessionData: "SESSION DATA", historyTitle: "Recent results", rememberHistory: "Save history on this device", clearHistory: "Clear", historyWarning: "Saving is enabled: generated passwords will be written in plain text to this browser's local storage. Do not enable this on a shared device.", historyEmptyTitle: "No results yet", historyEmptyText: "Passwords generated in this session will appear here.", copyRow: "Copy", restoreRow: "Show", deleteRow: "Delete", historyType: "Mode", historyCopied: "Password copied.", historyRestored: "Result restored.", historyDeleted: "Entry deleted.", historyCleared: "History cleared.",
      confirmRemember: "Enable password history? Generated passwords will be stored in plain text in this browser profile. Anyone with access to this browser profile may be able to read them.", confirmClearHistory: "Delete the entire password history? This cannot be undone.",
      toastCopied: "Password copied to the clipboard.", toastCopyFailed: "Could not copy the password. Check browser permissions.", toastBatchCopied: "Password list copied.", toastExported: "File is ready.", toastSettingsReset: "Settings reset.", toastPresetApplied: "Preset applied.", toastCryptoUnavailable: "Generation stopped: the cryptographic generator is unavailable.",
      strengthLevels: ["Weak", "Fair", "Good", "Strong", "Very strong"], chars: "chars", words: "words", digitsLabel: "digits", alphabetSize: "characters in set", bits: "bits", variants: "variants",
      searchNoResults: "No matches", searchMode: "MODE", searchSetting: "SETTING", searchBatch: "Batch generation", searchCharset: "Character set", searchHistory: "Result history",
      footerDescription: "A local tool for generating passwords and passphrases.", aboutLink: "About", sourcesLink: "Sources", privacyLink: "Privacy", accessibilityLink: "Accessibility", termsLink: "Terms",
      emptyPattern: "Enter a password pattern.", emptyAlphabet: "Select at least one character type or enter additional characters.", lengthExceedsAlphabet: "The password is longer than the available set of unique characters. Reduce the length or allow repeated characters.",
      insufficientClasses: "The password is too short to include every selected character type. Increase the length or disable the requirement.", tooManyPinDigits: "A PIN without repeated digits cannot be longer than 10 digits.", missingPatternClass: "The selected character set does not contain characters required by one of the pattern tokens. Check the character set and exclusions.", patternTooShort: "The pattern has no random tokens. Add A, a, #, !, X, or *.",
      crackUnderSecond: "less than a second", crackSeconds: "sec", crackMinutes: "min", crackHours: "hr", crackDays: "days", crackYears: "years", hugeEstimate: "practically unreachable",
      modeShort: { structured: "Structured", random: "Random", passphrase: "Phrase", pin: "PIN", pattern: "Pattern" },
      placeholders: { projectIndex: "For example, MSF-043", projectName: "For example, Mail", extraCharacters: "For example: _-+=", excludedCharacters: "For example: 0O1lI", globalSearch: "Find a mode or setting" },
      switchToDark: "Enable dark theme", switchToLight: "Enable light theme"
    }
  };

  const SEARCH_ENTRIES = [
    { key: "modeStructured", mode: "structured" }, { key: "modeRandom", mode: "random" },
    { key: "modePassphrase", mode: "passphrase" }, { key: "modePin", mode: "pin" }, { key: "modePattern", mode: "pattern" },
    { key: "searchCharset", target: "charset-options" }, { key: "searchBatch", target: "batchCount" }, { key: "searchHistory", target: "historyTitle" },
    { key: "passwordLength", target: "passwordLength" }, { key: "wordCount", target: "wordCount" }, { key: "pinLength", target: "pinLength" }
  ];

  const SAFE_SETTINGS = new Set(Object.keys(DEFAULTS));
  const modeTabs = [...document.querySelectorAll("[data-mode]")];
  const modePanels = [...document.querySelectorAll("[data-mode-panel]")];
  const searchInput = $("globalSearch");
  const suggestions = $("searchSuggestions");
  let suggestionItems = [];
  let activeSuggestion = -1;

  function t(key) {
    const value = I18N[state.lang][key];
    return value === undefined ? key : value;
  }

  function safeStorageGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function safeStorageSet(key, value) {
    try { localStorage.setItem(key, value); return true; } catch { return false; }
  }

  function safeStorageRemove(key) {
    try { localStorage.removeItem(key); } catch { /* Хранилище может быть отключено политикой браузера. */ }
  }

  function clampNumber(value, min, max, fallback) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(max, Math.max(min, Math.round(number)));
  }

  function loadSettings() {
    const raw = safeStorageGet(SETTINGS_KEY);
    if (raw) {
      try {
        const saved = JSON.parse(raw);
        if (saved && typeof saved === "object" && !Array.isArray(saved)) {
          for (const [key, value] of Object.entries(saved)) {
            if (!SAFE_SETTINGS.has(key)) continue;
            const defaultValue = DEFAULTS[key];
            if (typeof value === typeof defaultValue) state[key] = value;
          }
        }
      } catch {
        safeStorageRemove(SETTINGS_KEY);
      }
    }

    state.lang = state.lang === "en" ? "en" : "ru";
    state.mode = ["structured", "random", "passphrase", "pin", "pattern"].includes(state.mode) ? state.mode : DEFAULTS.mode;
    state.passwordLength = clampNumber(state.passwordLength, 8, 128, DEFAULTS.passwordLength);
    state.wordCount = clampNumber(state.wordCount, 3, 16, DEFAULTS.wordCount);
    state.pinLength = clampNumber(state.pinLength, 4, 24, DEFAULTS.pinLength);
    state.versionNumber = clampNumber(state.versionNumber, 0, 9999, DEFAULTS.versionNumber);
    state.batchCount = clampNumber(state.batchCount, 1, 20, DEFAULTS.batchCount);
    state.wordLanguage = WORDLISTS[state.wordLanguage] ? state.wordLanguage : "ru";
    if (state.rememberHistory) {
      const historyRaw = safeStorageGet(HISTORY_KEY);
      if (historyRaw) {
        try {
          const parsed = JSON.parse(historyRaw);
          if (Array.isArray(parsed)) {
            state.history = parsed.filter(isValidHistoryEntry).slice(0, HISTORY_LIMIT);
          }
        } catch {
          safeStorageRemove(HISTORY_KEY);
        }
      }
    }
  }

  function isValidHistoryEntry(item) {
    return Boolean(item && typeof item === "object" &&
      typeof item.password === "string" && item.password.length > 0 && item.password.length <= 2048 &&
      Array.isArray(item.segments) && item.segments.length > 0 &&
      item.segments.every((segment) => segment && typeof segment.value === "string" && typeof segment.kind === "string") &&
      Number.isFinite(item.bits) && item.meta && typeof item.meta === "object" &&
      ["structured", "random", "passphrase", "pin", "pattern"].includes(item.mode) &&
      Number.isFinite(item.ts));
  }

  function collectSettings() {
    return {
      lang: state.lang,
      mode: state.mode,
      showStructure: $("showStructure").checked,
      projectIndex: $("projectIndex").value,
      projectName: $("projectName").value,
      convertLabels: $("convertLabels").checked,
      includeVersion: $("includeVersion").checked,
      versionNumber: clampNumber($("versionNumber").value, 0, 9999, 1),
      passwordLength: Number($("passwordLength").value),
      wordCount: Number($("wordCount").value),
      wordLanguage: $("wordLanguage").value,
      wordSeparator: $("wordSeparator").value,
      capitalizeWords: $("capitalizeWords").checked,
      appendNumber: $("appendNumber").checked,
      pinLength: Number($("pinLength").value),
      uniquePin: $("uniquePin").checked,
      passwordPattern: $("passwordPattern").value,
      useLower: $("useLower").checked,
      useUpper: $("useUpper").checked,
      useDigits: $("useDigits").checked,
      useSymbols: $("useSymbols").checked,
      extraCharacters: $("extraCharacters").value,
      excludedCharacters: $("excludedCharacters").value,
      excludeSimilar: $("excludeSimilar").checked,
      guaranteeClasses: $("guaranteeClasses").checked,
      noRepeats: $("noRepeats").checked,
      batchCount: Number($("batchCount").value),
      rememberHistory: state.rememberHistory
    };
  }

  function saveSettings() {
    const settings = collectSettings();
    if (!safeStorageSet(SETTINGS_KEY, JSON.stringify(settings))) {
      showToast(state.lang === "ru" ? "Не удалось сохранить настройки браузера." : "Could not save browser settings.");
    }
  }

  function saveHistory() {
    if (!state.rememberHistory) {
      safeStorageRemove(HISTORY_KEY);
      return;
    }
    const stored = state.history.slice(0, HISTORY_LIMIT).map((entry) => ({
      mode: entry.mode,
      password: entry.password,
      segments: entry.segments,
      bits: entry.bits,
      meta: entry.meta,
      ts: entry.ts
    }));
    if (!safeStorageSet(HISTORY_KEY, JSON.stringify(stored))) {
      showToast(state.lang === "ru" ? "Браузер не разрешил сохранить историю." : "The browser did not allow history to be saved.");
    }
  }

  function randomInt(maxExclusive) {
    if (!Number.isSafeInteger(maxExclusive) || maxExclusive < 1 || maxExclusive > 0x100000000) {
      throw new RangeError("Invalid random integer range.");
    }
    const cryptoProvider = globalThis.crypto;
    if (!cryptoProvider || typeof cryptoProvider.getRandomValues !== "function") {
      throw new Error("CRYPTO_UNAVAILABLE");
    }
    const range = 0x100000000;
    const limit = Math.floor(range / maxExclusive) * maxExclusive;
    const buffer = new Uint32Array(1);
    let value;
    do {
      cryptoProvider.getRandomValues(buffer);
      value = buffer[0];
    } while (value >= limit);
    return value % maxExclusive;
  }

  function secureShuffle(items) {
    for (let index = items.length - 1; index > 0; index -= 1) {
      const swapIndex = randomInt(index + 1);
      [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
    }
    return items;
  }

  function uniqueCharacters(value) {
    return [...new Set([...value])].join("");
  }

  function getAlphabetConfig() {
    const exclusions = new Set([...$("excludedCharacters").value]);
    if ($("excludeSimilar").checked) {
      for (const character of AMBIGUOUS) exclusions.add(character);
    }

    const filterExcluded = (value) => [...value].filter((character) => !exclusions.has(character)).join("");
    const classMap = {
      lower: $("useLower").checked ? filterExcluded(LOWER) : "",
      upper: $("useUpper").checked ? filterExcluded(UPPER) : "",
      digits: $("useDigits").checked ? filterExcluded(DIGITS) : "",
      symbols: $("useSymbols").checked ? filterExcluded(SYMBOLS) : ""
    };
    const extra = filterExcluded($("extraCharacters").value);
    const alphabet = uniqueCharacters(Object.values(classMap).join("") + extra);
    const requiredClasses = Object.values(classMap).filter((value) => value.length > 0);
    return { alphabet, classMap, requiredClasses };
  }

  function randomString(length, alphabet, requiredClasses = [], noRepeats = false, guarantee = false) {
    const characters = [...alphabet];
    if (characters.length === 0) throw new Error(t("emptyAlphabet"));
    if (noRepeats && length > characters.length) throw new Error(t("lengthExceedsAlphabet"));

    const selected = [];
    const used = new Set();
    if (guarantee && requiredClasses.length) {
      if (length < requiredClasses.length) throw new Error(t("insufficientClasses"));
      for (const group of requiredClasses) {
        let options = [...group];
        if (noRepeats) options = options.filter((character) => !used.has(character));
        if (!options.length) throw new Error(t("insufficientClasses"));
        const choice = options[randomInt(options.length)];
        selected.push(choice);
        if (noRepeats) used.add(choice);
      }
    }

    if (noRepeats) {
      const pool = secureShuffle(characters.filter((character) => !used.has(character)));
      while (selected.length < length) selected.push(pool.pop());
    } else {
      while (selected.length < length) selected.push(characters[randomInt(characters.length)]);
    }
    return secureShuffle(selected).join("");
  }

  function bigintLog2(value) {
    if (value <= 0n) return 0;
    const bitLength = value.toString(2).length;
    if (bitLength <= 53) return Math.log2(Number(value));
    const shift = BigInt(bitLength - 53);
    const leading = Number(value >> shift);
    return Math.log2(leading) + Number(shift);
  }

  function permutationCount(total, length) {
    if (length > total) return 0n;
    let result = 1n;
    for (let index = 0; index < length; index += 1) result *= BigInt(total - index);
    return result;
  }

  function possiblePasswordCount(length, alphabet, requiredClasses = [], noRepeats = false) {
    const total = alphabet.length;
    if (length < 1 || total < 1 || (noRepeats && length > total)) return 0n;
    const groups = requiredClasses.map((group) => new Set(group));
    const combinations = 1 << groups.length;
    let count = 0n;

    for (let mask = 0; mask < combinations; mask += 1) {
      const excluded = new Set();
      let parity = 0;
      for (let groupIndex = 0; groupIndex < groups.length; groupIndex += 1) {
        if ((mask & (1 << groupIndex)) === 0) continue;
        parity += 1;
        for (const character of groups[groupIndex]) excluded.add(character);
      }
      const available = total - excluded.size;
      const possibilities = noRepeats
        ? permutationCount(available, length)
        : (available > 0 ? BigInt(available) ** BigInt(length) : 0n);
      count += parity % 2 === 0 ? possibilities : -possibilities;
    }
    return count > 0n ? count : 0n;
  }

  function entropyForAlphabet(length, config, noRepeats, guarantee) {
    const count = possiblePasswordCount(length, config.alphabet, guarantee ? config.requiredClasses : [], noRepeats);
    return bigintLog2(count);
  }

  function formatSpace(bits) {
    if (!Number.isFinite(bits) || bits <= 0) return "—";
    return `≈ 2^${Math.round(bits).toLocaleString(state.lang === "ru" ? "ru-RU" : "en-US")}`;
  }

  function pluralWord(value, forms) {
    const number = Math.abs(value) % 100;
    const last = number % 10;
    if (number > 10 && number < 20) return forms[2];
    if (last > 1 && last < 5) return forms[1];
    if (last === 1) return forms[0];
    return forms[2];
  }

  function formatCrackTime(bits) {
    if (!Number.isFinite(bits) || bits <= 0) return "—";
    const log10Seconds = (bits - 1) * Math.LOG10E * Math.LN2 - Math.log10(GUESSES_PER_SECOND);
    if (log10Seconds < -0.15) return t("crackUnderSecond");
    if (log10Seconds < Math.log10(60)) {
      const seconds = Math.max(1, Math.round(10 ** log10Seconds));
      return `${seconds} ${t("crackSeconds")}`;
    }
    if (log10Seconds < Math.log10(3600)) {
      const minutes = Math.max(1, Math.round(10 ** log10Seconds / 60));
      return `${minutes} ${t("crackMinutes")}`;
    }
    if (log10Seconds < Math.log10(86400)) {
      const hours = Math.max(1, Math.round(10 ** log10Seconds / 3600));
      return `${hours} ${t("crackHours")}`;
    }
    const yearsLog = log10Seconds - Math.log10(31557600);
    if (yearsLog < 3) {
      const years = Math.max(1, Math.round(10 ** yearsLog));
      return state.lang === "ru"
        ? `${years} ${pluralWord(years, ["год", "года", "лет"])}`
        : `${years} ${t("crackYears")}`;
    }
    if (yearsLog > 300) return t("hugeEstimate");
    return `≈ 10^${Math.round(yearsLog)} ${t("crackYears")}`;
  }

  function strengthLevel(bits) {
    if (bits < 40) return 0;
    if (bits < 60) return 1;
    if (bits < 80) return 2;
    if (bits < 110) return 3;
    return 4;
  }

  function transformLabel(value) {
    let result = value.trim().replace(/[\s-]+/g, "");
    if ($("convertLabels").checked) {
      result = [...result.toUpperCase()].map((character) => LEET[character] || character).join("");
    }
    return result.slice(0, 20);
  }

  function makeStructured() {
    const config = getAlphabetConfig();
    const length = Number($("passwordLength").value);
    const randomPart = randomString(length, config.alphabet, config.requiredClasses, $("noRepeats").checked, $("guaranteeClasses").checked);
    const segments = [];
    const index = transformLabel($("projectIndex").value);
    const name = transformLabel($("projectName").value);
    if (index) segments.push({ kind: "label", value: index });
    if (name) segments.push({ kind: "label", value: name });
    segments.push({ kind: "random", value: randomPart });
    if ($("includeVersion").checked) segments.push({ kind: "version", value: `V${clampNumber($("versionNumber").value, 0, 9999, 1)}` });
    const bits = entropyForAlphabet(length, config, $("noRepeats").checked, $("guaranteeClasses").checked);
    return makeResult("structured", segments, bits, { randomLength: length, alphabetSize: config.alphabet.length });
  }

  function makeRandom() {
    const config = getAlphabetConfig();
    const length = Number($("passwordLength").value);
    const value = randomString(length, config.alphabet, config.requiredClasses, $("noRepeats").checked, $("guaranteeClasses").checked);
    const bits = entropyForAlphabet(length, config, $("noRepeats").checked, $("guaranteeClasses").checked);
    return makeResult("random", [{ kind: "random", value }], bits, { length, alphabetSize: config.alphabet.length });
  }

  function cleanSeparator(value) {
    const safe = [...value].filter((character) => !/[\r\n\t]/.test(character)).join("").slice(0, 3);
    return safe || "-";
  }

  function makePassphrase() {
    const language = $("wordLanguage").value;
    const wordlist = WORDLISTS[language] || WORDLISTS.ru;
    const count = Number($("wordCount").value);
    const words = [];
    for (let index = 0; index < count; index += 1) {
      let word = wordlist[randomInt(wordlist.length)];
      if ($("capitalizeWords").checked) word = word.charAt(0).toLocaleUpperCase(language === "ru" ? "ru-RU" : "en-US") + word.slice(1);
      words.push(word);
    }
    const separator = cleanSeparator($("wordSeparator").value);
    let password = words.join(separator);
    let bits = count * Math.log2(wordlist.length);
    if ($("appendNumber").checked) {
      const suffix = String(randomInt(10000)).padStart(4, "0");
      password += separator + suffix;
      bits += Math.log2(10000);
    }
    return makeResult("passphrase", [{ kind: "random", value: password }], bits, { words: count, dictionarySize: wordlist.length, language });
  }

  function makePin() {
    const length = Number($("pinLength").value);
    const unique = $("uniquePin").checked;
    if (unique && length > 10) throw new Error(t("tooManyPinDigits"));
    let digits;
    if (unique) {
      digits = secureShuffle([...DIGITS]).slice(0, length).join("");
    } else {
      digits = randomString(length, DIGITS);
    }
    const bits = unique ? bigintLog2(permutationCount(10, length)) : length * Math.log2(10);
    return makeResult("pin", [{ kind: "random", value: digits }], bits, { length, unique });
  }

  function makePattern() {
    const config = getAlphabetConfig();
    const pattern = $("passwordPattern").value;
    if (!pattern) throw new Error(t("emptyPattern"));
    const tokens = {
      A: config.classMap.upper,
      a: config.classMap.lower,
      "#": config.classMap.digits,
      "!": config.classMap.symbols,
      X: uniqueCharacters(config.classMap.upper + config.classMap.lower + config.classMap.digits),
      "*": config.alphabet
    };
    let password = "";
    let bits = 0;
    let tokenCount = 0;
    for (const character of pattern) {
      if (Object.hasOwn(tokens, character)) {
        const available = tokens[character];
        if (!available.length) throw new Error(t("missingPatternClass"));
        password += available[randomInt(available.length)];
        bits += Math.log2(available.length);
        tokenCount += 1;
      } else {
        password += character;
      }
    }
    if (tokenCount === 0) throw new Error(t("patternTooShort"));
    return makeResult("pattern", [{ kind: "random", value: password }], bits, { pattern, tokenCount, length: password.length });
  }

  function makeResult(mode, segments, bits, meta) {
    return {
      mode,
      password: segments.map((segment) => segment.value).join("-"),
      segments,
      bits: Math.max(0, bits),
      meta,
      ts: Date.now()
    };
  }

  function generateOne() {
    switch (state.mode) {
      case "structured": return makeStructured();
      case "random": return makeRandom();
      case "passphrase": return makePassphrase();
      case "pin": return makePin();
      case "pattern": return makePattern();
      default: throw new Error("Unknown generation mode.");
    }
  }

  function showError(message) {
    $("formErrorMessage").textContent = message;
    $("formError").hidden = false;
  }

  function clearError() {
    $("formError").hidden = true;
    $("formErrorMessage").textContent = "";
  }

  function generateBatch(event) {
    if (event) event.preventDefault();
    clearError();
    if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== "function") {
      showError(t("cryptoFailed"));
      showToast(t("toastCryptoUnavailable"));
      return;
    }
    try {
      const count = clampNumber($("batchCount").value, 1, 20, 1);
      const generated = [];
      for (let index = 0; index < count; index += 1) generated.push(generateOne());
      state.batch = generated;
      state.current = generated[0];
      state.history = [...generated, ...state.history].slice(0, HISTORY_LIMIT);
      saveSettings();
      saveHistory();
      renderResult(true);
      renderBatch();
      renderHistory();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      showError(message || t("entropyError"));
    }
  }

  function renderResult(animate = false) {
    const output = $("passwordOutput");
    output.replaceChildren();
    const current = state.current;
    if (!current) {
      const placeholder = document.createElement("span");
      placeholder.className = "output-placeholder";
      placeholder.textContent = t("outputPlaceholder");
      output.append(placeholder);
      $("outputMeta").hidden = true;
      $("strengthSection").hidden = true;
      $("copyButton").disabled = true;
      $("regenerateButton").disabled = true;
      $("resultLegend").hidden = true;
      return;
    }

    const showSegments = $("showStructure").checked && current.segments.length > 1;
    if (showSegments) {
      current.segments.forEach((segment, index) => {
        if (index > 0) {
          const separator = document.createElement("span");
          separator.className = "segment-separator";
          separator.textContent = "-";
          output.append(separator);
        }
        const node = document.createElement("span");
        node.className = `password-segment ${segment.kind}-segment`;
        node.textContent = segment.value;
        output.append(node);
      });
    } else {
      output.textContent = current.password;
    }

    if (animate) {
      output.classList.remove("updated");
      void output.offsetWidth;
      output.classList.add("updated");
    }

    const totalLength = [...current.password].length;
    $("lengthMeta").textContent = `${totalLength} ${t("chars")}`;
    $("modeMeta").textContent = t("modeShort")[current.mode];
    if (current.meta.alphabetSize) {
      $("charsetMeta").textContent = `${current.meta.alphabetSize} ${t("alphabetSize")}`;
    } else if (current.meta.dictionarySize) {
      $("charsetMeta").textContent = `${current.meta.dictionarySize} ${t("words")}`;
    } else {
      $("charsetMeta").textContent = current.meta.length ? `${current.meta.length} ${t("chars")}` : `${current.meta.tokenCount || 0} ${t("chars")}`;
    }
    $("outputMeta").hidden = false;
    $("copyButton").disabled = false;
    $("regenerateButton").disabled = false;

    const bits = current.bits;
    const level = strengthLevel(bits);
    $("strengthSection").hidden = false;
    $("strengthLabel").textContent = t("strengthLevels")[level];
    $("entropyValue").textContent = `≈ ${Math.round(bits)} ${t("bits")}`;
    $("strengthMeter").dataset.progress = String(Math.max(0, Math.min(8, Math.round(bits / 128 * 8))));
    $("strengthMeter").setAttribute("aria-valuenow", String(Math.round(Math.min(128, bits))));
    $("spaceValue").textContent = formatSpace(bits);
    $("crackTimeValue").textContent = formatCrackTime(bits);
    $("resultLegend").hidden = !(showSegments && current.segments.some((segment) => segment.kind !== "random"));
  }

  function renderBatch() {
    const section = $("batchSection");
    const list = $("batchList");
    list.replaceChildren();
    if (state.batch.length <= 1) {
      section.hidden = true;
      return;
    }
    section.hidden = false;
    $("batchCountLabel").textContent = String(state.batch.length);
    state.batch.forEach((entry, index) => {
      const item = document.createElement("li");
      item.className = "batch-item";
      const code = document.createElement("code");
      code.textContent = entry.password;
      code.title = entry.password;
      const copy = document.createElement("button");
      copy.type = "button";
      copy.textContent = "⧉";
      copy.setAttribute("aria-label", `${t("copyRow")} ${index + 1}`);
      copy.addEventListener("click", async () => {
        const success = await copyText(entry.password);
        showToast(success ? t("toastCopied") : t("toastCopyFailed"));
      });
      item.append(code, copy);
      list.append(item);
    });
  }

  function formatTime(timestamp) {
    return new Intl.DateTimeFormat(state.lang === "ru" ? "ru-RU" : "en-US", { hour: "2-digit", minute: "2-digit" }).format(new Date(timestamp));
  }

  function renderHistory() {
    const list = $("historyList");
    list.replaceChildren();
    const hasEntries = state.history.length > 0;
    $("historyEmpty").hidden = hasEntries;
    $("clearHistoryButton").disabled = !hasEntries;
    $("historyWarning").hidden = !state.rememberHistory;
    $("rememberHistory").checked = state.rememberHistory;

    state.history.forEach((entry, index) => {
      const row = document.createElement("div");
      row.className = "history-item";
      const password = document.createElement("span");
      password.className = "history-password";
      password.textContent = entry.password;
      password.title = entry.password;
      const details = document.createElement("span");
      details.className = "history-details";
      const mode = document.createElement("span");
      mode.textContent = t("modeShort")[entry.mode];
      const time = document.createElement("time");
      time.dateTime = new Date(entry.ts).toISOString();
      time.textContent = formatTime(entry.ts);
      details.append(mode, time);

      const actions = document.createElement("div");
      actions.className = "history-row-actions";
      const copy = document.createElement("button");
      copy.type = "button";
      copy.textContent = "⧉";
      copy.title = t("copyRow");
      copy.setAttribute("aria-label", `${t("copyRow")}: ${entry.password}`);
      copy.addEventListener("click", async () => {
        const success = await copyText(entry.password);
        showToast(success ? t("historyCopied") : t("toastCopyFailed"));
      });
      const restore = document.createElement("button");
      restore.type = "button";
      restore.textContent = "↗";
      restore.title = t("restoreRow");
      restore.setAttribute("aria-label", t("restoreRow"));
      restore.addEventListener("click", () => {
        state.current = entry;
        state.batch = [entry];
        state.mode = entry.mode;
        setMode(entry.mode, false);
        renderResult(true);
        renderBatch();
        showToast(t("historyRestored"));
      });
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "×";
      remove.title = t("deleteRow");
      remove.setAttribute("aria-label", `${t("deleteRow")}: ${entry.password}`);
      remove.addEventListener("click", () => {
        state.history.splice(index, 1);
        saveHistory();
        renderHistory();
        showToast(t("historyDeleted"));
      });
      actions.append(copy, restore, remove);
      row.append(password, details, actions);
      list.append(row);
    });
  }

  async function copyText(value) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
        return true;
      }
    } catch {
      // Ниже используется совместимый резервный способ.
    }
    try {
      const field = document.createElement("textarea");
      field.value = value;
      field.setAttribute("readonly", "");
      field.className = "clipboard-fallback";
      document.body.append(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      return copied;
    } catch {
      return false;
    }
  }

  function showToast(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function setMode(mode, persist = true) {
    if (!modeTabs.some((tab) => tab.dataset.mode === mode)) return;
    state.mode = mode;
    modeTabs.forEach((tab) => {
      const active = tab.dataset.mode === mode;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    modePanels.forEach((panel) => { panel.hidden = panel.dataset.modePanel !== mode; });
    $("generator-panel").setAttribute("aria-labelledby", `tab-${mode}`);
    $("modeTitle").textContent = t("modeTitle")[mode];
    $("modeDescription").textContent = t("modeDescription")[mode];
    const isAlphabetMode = ["structured", "random", "pattern"].includes(mode);
    $("charset-options").hidden = !isAlphabetMode;
    $("guaranteeRow").hidden = mode === "pattern";
    $("uniqueRow").hidden = mode === "pattern";
    $("versionField").hidden = !$("includeVersion").checked || mode !== "structured";
    updateCharsetCount();
    if (persist) saveSettings();
  }

  function updateThemeLabel() {
    const dark = theme.mode === "dark";
    $("themeModeButton").setAttribute("aria-label", dark ? t("switchToLight") : t("switchToDark"));
    $("themeModeButton").setAttribute("aria-pressed", String(dark));
    $("themeModeButton").querySelector(".theme-mode-label").textContent = dark ? t("themeDark") : t("themeLight");
  }

  function applyLanguage() {
    state.lang = "ru";
    document.documentElement.lang = "ru";
    document.title = "Password-Gen — генератор паролей";
    document.querySelectorAll("[data-i18n]").forEach((element) => {
      const key = element.dataset.i18n;
      const translated = t(key);
      if (typeof translated === "string") element.textContent = translated;
    });
    for (const [id, placeholder] of Object.entries(t("placeholders"))) {
      const element = $(id);
      if (element) element.placeholder = placeholder;
    }
    $("globalSearch").placeholder = t("searchPlaceholder");
    const wordLanguage = $("wordLanguage");
    wordLanguage.options[0].textContent = state.lang === "ru" ? "Русский" : "Russian";
    wordLanguage.options[1].textContent = "English";
    updateThemeLabel();
    updateCryptoStatus();
    $("versionDown").setAttribute("aria-label", state.lang === "ru" ? "Уменьшить номер версии" : "Decrease version number");
    $("versionUp").setAttribute("aria-label", state.lang === "ru" ? "Увеличить номер версии" : "Increase version number");
    clearError();
    $("modeTitle").textContent = t("modeTitle")[state.mode];
    $("modeDescription").textContent = t("modeDescription")[state.mode];
    renderResult(false);
    renderBatch();
    renderHistory();
    renderSuggestions(searchInput.value);
  }

  function updateRange(inputId, outputId) {
    const input = $(inputId);
    const output = $(outputId);
    if (!input || !output) return;
    output.value = input.value;
    output.textContent = input.value;
    // Индикатор диапазона остаётся нативным; значение отображается рядом с ползунком.
  }

  function updateAllRanges() {
    updateRange("passwordLength", "passwordLengthOutput");
    updateRange("wordCount", "wordCountOutput");
    updateRange("pinLength", "pinLengthOutput");
    updateRange("batchCount", "batchCountOutput");
  }

  function updateCharsetCount() {
    if (!["structured", "random", "pattern"].includes(state.mode)) return;
    try {
      $("charsetCount").textContent = String(getAlphabetConfig().alphabet.length);
    } catch {
      $("charsetCount").textContent = "—";
    }
  }

  function syncInputs() {
    $("projectIndex").value = state.projectIndex;
    $("projectName").value = state.projectName;
    $("convertLabels").checked = state.convertLabels;
    $("includeVersion").checked = state.includeVersion;
    $("versionNumber").value = state.versionNumber;
    $("passwordLength").value = state.passwordLength;
    $("wordCount").value = state.wordCount;
    $("wordLanguage").value = state.wordLanguage;
    $("wordSeparator").value = state.wordSeparator;
    $("capitalizeWords").checked = state.capitalizeWords;
    $("appendNumber").checked = state.appendNumber;
    $("pinLength").value = state.pinLength;
    $("uniquePin").checked = state.uniquePin;
    $("passwordPattern").value = state.passwordPattern;
    $("useLower").checked = state.useLower;
    $("useUpper").checked = state.useUpper;
    $("useDigits").checked = state.useDigits;
    $("useSymbols").checked = state.useSymbols;
    $("extraCharacters").value = state.extraCharacters;
    $("excludedCharacters").value = state.excludedCharacters;
    $("excludeSimilar").checked = state.excludeSimilar;
    $("guaranteeClasses").checked = state.guaranteeClasses;
    $("noRepeats").checked = state.noRepeats;
    $("batchCount").value = state.batchCount;
    $("showStructure").checked = state.showStructure;
    $("rememberHistory").checked = state.rememberHistory;
    updateAllRanges();
    $("versionField").hidden = !state.includeVersion || state.mode !== "structured";
  }

  function applyPreset(name) {
    const presets = {
      "structured-basic": () => {
        $("projectIndex").value = "";
        $("projectName").value = "";
        $("includeVersion").checked = true;
        $("versionNumber").value = "1";
        $("passwordLength").value = "20";
        setMode("structured", false);
      },
      "random-standard": () => { $("passwordLength").value = "20"; setMode("random", false); },
      "random-long": () => { $("passwordLength").value = "32"; setMode("random", false); },
      "random-max": () => { $("passwordLength").value = "48"; setMode("random", false); },
      "phrase-six": () => { $("wordCount").value = "6"; setMode("passphrase", false); },
      "phrase-ten": () => { $("wordCount").value = "10"; setMode("passphrase", false); },
      "pin-six": () => { $("pinLength").value = "6"; $("uniquePin").checked = false; setMode("pin", false); },
      "pin-eight": () => { $("pinLength").value = "8"; $("uniquePin").checked = false; setMode("pin", false); },
      "pattern-default": () => { $("passwordPattern").value = "AA-####-!!"; setMode("pattern", false); },
      "pattern-long": () => { $("passwordPattern").value = "XXXX-XXXX-XXXX"; setMode("pattern", false); }
    };
    const action = presets[name];
    if (!action) return;
    action();
    updateAllRanges();
    updateCharsetCount();
    saveSettings();
    generateBatch();
    showToast(t("toastPresetApplied"));
  }

  function renderSuggestions(query) {
    const normalized = query.trim().toLocaleLowerCase(state.lang === "ru" ? "ru-RU" : "en-US");
    suggestions.replaceChildren();
    activeSuggestion = -1;
    suggestionItems = [];
    if (!normalized) {
      suggestions.hidden = true;
      searchInput.setAttribute("aria-expanded", "false");
      searchInput.removeAttribute("aria-activedescendant");
      return;
    }
    const matches = SEARCH_ENTRIES.filter((entry) => t(entry.key).toLocaleLowerCase(state.lang === "ru" ? "ru-RU" : "en-US").includes(normalized)).slice(0, 8);
    if (!matches.length) {
      const empty = document.createElement("div");
      empty.className = "suggestion-empty";
      empty.textContent = t("searchNoResults");
      suggestions.append(empty);
    } else {
      matches.forEach((entry, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.id = `search-suggestion-${index}`;
        button.className = "suggestion-item";
        button.setAttribute("role", "option");
        button.setAttribute("aria-selected", "false");
        const label = document.createElement("span");
        label.textContent = t(entry.key);
        const category = document.createElement("small");
        category.textContent = entry.mode ? t("searchMode") : t("searchSetting");
        button.append(label, category);
        button.addEventListener("click", () => activateSearchEntry(entry));
        suggestions.append(button);
        suggestionItems.push(button);
        if (index === 0) button.dataset.first = "true";
      });
    }
    suggestions.hidden = false;
    searchInput.setAttribute("aria-expanded", "true");
  }

  function activateSearchEntry(entry) {
    if (entry.mode) {
      setMode(entry.mode);
      $(`tab-${entry.mode}`).focus();
    } else if (entry.target) {
      const target = $(entry.target);
      if (target) {
        target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
        if (target.matches("input, select, textarea, button")) target.focus();
      }
    }
    searchInput.value = "";
    renderSuggestions("");
  }

  function focusTabByIndex(index) {
    const next = modeTabs[(index + modeTabs.length) % modeTabs.length];
    if (next) {
      setMode(next.dataset.mode);
      next.focus();
    }
  }

  function updateCryptoStatus() {
    const available = Boolean(globalThis.crypto && typeof globalThis.crypto.getRandomValues === "function");
    $("cryptoIndicator").classList.toggle("ready", available);
    $("cryptoIndicator").classList.toggle("failed", !available);
    $("cryptoStatus").textContent = available ? t("cryptoReady") : t("cryptoFailed");
    $("generateButton").disabled = !available;
    return available;
  }

  async function copyCurrent() {
    if (!state.current) return;
    const success = await copyText(state.current.password);
    showToast(success ? t("toastCopied") : t("toastCopyFailed"));
  }

  async function copyBatch() {
    if (!state.batch.length) return;
    const success = await copyText(state.batch.map((entry) => entry.password).join("\n"));
    showToast(success ? t("toastBatchCopied") : t("toastCopyFailed"));
  }

  function exportBatch() {
    if (!state.batch.length) return;
    const content = state.batch.map((entry) => entry.password).join("\n") + "\n";
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `password-gen-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t("toastExported"));
  }

  function resetSettings() {
    const existingHistory = state.history;
    const retainHistory = state.rememberHistory;
    Object.assign(state, DEFAULTS, { rememberHistory: retainHistory });
    state.history = existingHistory;
    syncInputs();
    setMode(DEFAULTS.mode, false);
    applyLanguage();
    saveSettings();
    saveHistory();
    generateBatch();
    showToast(t("toastSettingsReset"));
  }

  function bindEvents() {
    $("generatorForm").addEventListener("submit", generateBatch);
    $("regenerateButton").addEventListener("click", generateBatch);
    $("resetButton").addEventListener("click", resetSettings);
    $("copyButton").addEventListener("click", copyCurrent);
    $("copyBatchButton").addEventListener("click", copyBatch);
    $("exportBatchButton").addEventListener("click", exportBatch);
    $("showStructure").addEventListener("change", () => {
      state.showStructure = $("showStructure").checked;
      saveSettings();
      renderResult(false);
    });

    modeTabs.forEach((tab, index) => {
      tab.addEventListener("click", () => setMode(tab.dataset.mode));
      tab.addEventListener("keydown", (event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowRight") {
          event.preventDefault();
          focusTabByIndex(index + 1);
        } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
          event.preventDefault();
          focusTabByIndex(index - 1);
        } else if (event.key === "Home") {
          event.preventDefault();
          focusTabByIndex(0);
        } else if (event.key === "End") {
          event.preventDefault();
          focusTabByIndex(modeTabs.length - 1);
        }
      });
    });

    $("themeFamily").addEventListener("change", () => updateThemeLabel());
    $("themeModeButton").addEventListener("click", () => window.requestAnimationFrame(updateThemeLabel));

    document.querySelectorAll("[data-preset]").forEach((button) => {
      button.addEventListener("click", () => applyPreset(button.dataset.preset));
    });

    const textSettings = ["projectIndex", "projectName", "wordSeparator", "passwordPattern", "extraCharacters", "excludedCharacters"];
    textSettings.forEach((id) => $(id).addEventListener("input", () => {
      updateCharsetCount();
      saveSettings();
    }));
    const checkboxSettings = ["convertLabels", "includeVersion", "capitalizeWords", "appendNumber", "uniquePin", "useLower", "useUpper", "useDigits", "useSymbols", "excludeSimilar", "guaranteeClasses", "noRepeats"];
    checkboxSettings.forEach((id) => $(id).addEventListener("change", () => {
      if (id === "includeVersion") $("versionField").hidden = !$(id).checked || state.mode !== "structured";
      updateCharsetCount();
      saveSettings();
    }));
    ["passwordLength", "wordCount", "pinLength", "batchCount"].forEach((id) => $(id).addEventListener("input", () => {
      const map = { passwordLength: "passwordLengthOutput", wordCount: "wordCountOutput", pinLength: "pinLengthOutput", batchCount: "batchCountOutput" };
      updateRange(id, map[id]);
      saveSettings();
    }));
    $("versionNumber").addEventListener("change", () => {
      $("versionNumber").value = clampNumber($("versionNumber").value, 0, 9999, 1);
      saveSettings();
    });
    $("versionDown").addEventListener("click", () => {
      $("versionNumber").value = clampNumber(Number($("versionNumber").value) - 1, 0, 9999, 1);
      saveSettings();
    });
    $("versionUp").addEventListener("click", () => {
      $("versionNumber").value = clampNumber(Number($("versionNumber").value) + 1, 0, 9999, 1);
      saveSettings();
    });
    $("wordLanguage").addEventListener("change", saveSettings);

    $("rememberHistory").addEventListener("change", (event) => {
      if (event.target.checked) {
        if (!window.confirm(t("confirmRemember"))) {
          event.target.checked = false;
          return;
        }
        state.rememberHistory = true;
        saveHistory();
      } else {
        state.rememberHistory = false;
        safeStorageRemove(HISTORY_KEY);
      }
      saveSettings();
      renderHistory();
    });

    $("clearHistoryButton").addEventListener("click", () => {
      if (!state.history.length) return;
      if (!window.confirm(t("confirmClearHistory"))) return;
      state.history = [];
      saveHistory();
      renderHistory();
      showToast(t("historyCleared"));
    });

    searchInput.addEventListener("input", () => renderSuggestions(searchInput.value));
    searchInput.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" && suggestionItems.length) {
        event.preventDefault();
        activeSuggestion = Math.min(activeSuggestion + 1, suggestionItems.length - 1);
        updateActiveSuggestion();
      } else if (event.key === "ArrowUp" && suggestionItems.length) {
        event.preventDefault();
        activeSuggestion = Math.max(activeSuggestion - 1, 0);
        updateActiveSuggestion();
      } else if (event.key === "Enter" && activeSuggestion >= 0) {
        event.preventDefault();
        suggestionItems[activeSuggestion]?.click();
      } else if (event.key === "Escape") {
        renderSuggestions("");
      }
    });
    document.addEventListener("pointerdown", (event) => {
      if (!event.target.closest(".global-search-wrap")) renderSuggestions("");
    });

    document.addEventListener("keydown", (event) => {
      const target = event.target;
      const isTyping = target instanceof HTMLElement && (target.matches("input, textarea, select, [contenteditable='true']") || target.isContentEditable);
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInput.focus();
        searchInput.select();
      } else if (event.key === "/" && !isTyping && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        searchInput.focus();
      } else if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        generateBatch();
      } else if (event.key === "Escape" && !suggestions.hidden) {
        renderSuggestions("");
        searchInput.blur();
      }
    });
  }

  function updateActiveSuggestion() {
    suggestionItems.forEach((item, index) => {
      const active = index === activeSuggestion;
      item.setAttribute("aria-selected", String(active));
      if (active) item.scrollIntoView({ block: "nearest" });
    });
  }

  function initPwa() {
    if (!("serviceWorker" in navigator)) return;
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./service-worker.js").catch(() => {
        // Приложение остаётся работоспособным без установки service worker.
      });
    }, { once: true });
  }

  function init() {
    loadSettings();
    syncInputs();
    setMode(state.mode, false);
    applyLanguage();
    updateCryptoStatus();
    bindEvents();
    renderHistory();
    renderResult(false);
    initPwa();
    saveSettings();
  }

  init();
})();
