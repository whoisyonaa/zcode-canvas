// Message catalog: keys shared by the CLI, the installer and the appearance panel.
// Every supported language must define the same keys; test/i18n.test.ts enforces it.
export const common = {
  en: {
    "common.language": "Language",
    "common.lang.auto": "System",
    "common.lang.en": "English",
    "common.lang.ru": "Русский",
    "shared.config.invalidJson":
      "Config file {file} is not valid JSON ({message}).\n  Fix the syntax and try again, or delete the file to reset the theme settings to defaults.",
    "shared.config.notObject":
      "Config file {file} does not contain a JSON object.\n  Fix it and try again, or delete the file to reset the theme settings to defaults.",
  },
  ru: {
    "common.language": "Язык",
    "common.lang.auto": "Системный",
    "common.lang.en": "English",
    "common.lang.ru": "Русский",
    "shared.config.invalidJson":
      "Файл конфигурации {file} не является корректным JSON ({message}).\n  Исправьте синтаксическую ошибку и повторите; или удалите файл — настройки темы вернутся к значениям по умолчанию.",
    "shared.config.notObject":
      "Содержимое файла конфигурации {file} не является JSON-объектом.\n  Исправьте его и повторите; или удалите файл — настройки темы вернутся к значениям по умолчанию.",
  },
} as const;
