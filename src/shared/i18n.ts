// Language support shared by the CLI (Node) and the appearance panel (ZCode renderer/preload).
// This fork ships English and Russian; every user-facing string goes through this module.
import { common } from "./messages/common.ts";
import { cli } from "./messages/cli.ts";
import { ui } from "./messages/ui.ts";

export const LANGS = ["en", "ru"] as const;
export type Lang = (typeof LANGS)[number];

/** The stored per-user setting: an explicit language, or "auto" to follow the system locale. */
export const LANG_SETTINGS = ["auto", ...LANGS] as const;
export type LangSetting = (typeof LANG_SETTINGS)[number];

const EN = { ...common.en, ...cli.en, ...ui.en };
export type MessageKey = keyof typeof EN;
const RU: Record<MessageKey, string> = { ...common.ru, ...cli.ru, ...ui.ru };
const CATALOGS: Record<Lang, Record<MessageKey, string>> = { en: EN, ru: RU };

export function isLang(value: unknown): value is Lang {
  return value === "en" || value === "ru";
}

/** Accepts "auto", "en" or "ru" (any case, trimmed); anything else is not a setting. */
export function normalizeLangSetting(value: unknown): LangSetting | undefined {
  if (typeof value !== "string") return undefined;
  const lower = value.trim().toLowerCase();
  return (LANG_SETTINGS as readonly string[]).includes(lower) ? (lower as LangSetting) : undefined;
}

/** Russian for any `ru`/`ru-*` locale, English for every other known locale. */
export function langFromLocale(locale: string | undefined | null): Lang | undefined {
  if (!locale) return undefined;
  const tag = locale.trim().toLowerCase().replace(/_/g, "-");
  if (!tag) return undefined;
  return tag === "ru" || tag.startsWith("ru-") ? "ru" : "en";
}

/** System language: locale environment variables first, then the runtime's navigator locale. */
export function detectSystemLang(
  env?: Record<string, string | undefined>,
  navigatorLanguage?: string,
): Lang {
  let environment = env;
  if (!environment) {
    try {
      environment = typeof process !== "undefined" && process.env ? process.env : {};
    } catch {
      environment = {};
    }
  }
  const envLocale = environment.LC_ALL || environment.LC_MESSAGES || environment.LANG || environment.LANGUAGE?.split(":")[0];
  const fromEnv = langFromLocale(envLocale);
  if (fromEnv) return fromEnv;
  let nav = navigatorLanguage;
  if (nav === undefined) {
    try {
      nav = typeof navigator !== "undefined" ? navigator.language : undefined;
    } catch {
      nav = undefined;
    }
  }
  return langFromLocale(nav) ?? "en";
}

/** The effective language for a stored setting: explicit en/ru wins, "auto" or unknown follows the system. */
export function resolveLang(setting: unknown, system: Lang = detectSystemLang()): Lang {
  const normalized = normalizeLangSetting(setting);
  return normalized && normalized !== "auto" ? normalized : system;
}

let current: Lang = detectSystemLang();

/** Sets the process-wide language used by `t()` (the CLI calls this once after parsing `--lang`). */
export function setLang(lang: Lang): void {
  current = lang;
}
export function getLang(): Lang {
  return current;
}

export function hasMessage(key: string): key is MessageKey {
  return Object.hasOwn(EN, key);
}

/** Translates `key` in a specific language; `{name}` placeholders are replaced from `params`. */
export function tIn(lang: Lang, key: MessageKey, params?: Record<string, string | number>): string {
  const template = CATALOGS[lang][key] ?? EN[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}

/** Translates `key` in the current process-wide language (`setLang` / `getLang`). */
export function t(key: MessageKey, params?: Record<string, string | number>): string {
  return tIn(current, key, params);
}

/**
 * Fills the static markup of a mounted panel with the current language without rebuilding it
 * (listeners stay attached): `data-i18n` sets textContent, `data-i18n-title`,
 * `data-i18n-aria-label` and `data-i18n-placeholder` set that attribute.
 */
export function localizeDom(root: ParentNode, lang: Lang): void {
  for (const element of root.querySelectorAll<HTMLElement>("[data-i18n]")) {
    const key = element.getAttribute("data-i18n");
    if (key && hasMessage(key)) element.textContent = tIn(lang, key);
  }
  for (const attribute of ["title", "aria-label", "placeholder"] as const) {
    for (const element of root.querySelectorAll<HTMLElement>(`[data-i18n-${attribute}]`)) {
      const key = element.getAttribute(`data-i18n-${attribute}`);
      if (key && hasMessage(key)) element.setAttribute(attribute, tIn(lang, key));
    }
  }
}
