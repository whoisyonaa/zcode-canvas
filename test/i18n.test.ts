import assert from "node:assert/strict";
import { test } from "node:test";
import { common } from "../src/shared/messages/common.ts";
import { cli } from "../src/shared/messages/cli.ts";
import { ui } from "../src/shared/messages/ui.ts";
import {
  detectSystemLang,
  getLang,
  hasMessage,
  LANG_SETTINGS,
  LANGS,
  langFromLocale,
  localizeDom,
  normalizeLangSetting,
  resolveLang,
  setLang,
  t,
  tIn,
} from "../src/shared/i18n.ts";

const CATALOGS: Record<"en" | "ru", Record<string, string>> = {
  en: { ...common.en, ...cli.en, ...ui.en },
  ru: { ...common.ru, ...cli.ru, ...ui.ru },
};

test("both catalogs define exactly the same keys, none empty and none in Chinese", () => {
  const en = Object.keys(CATALOGS.en).sort();
  const ru = Object.keys(CATALOGS.ru).sort();
  assert.deepEqual(ru, en, "ru must mirror every en key");
  for (const lang of LANGS) {
    for (const [key, value] of Object.entries(CATALOGS[lang])) {
      assert.equal(typeof value, "string", `${lang}.${key} is a string`);
      assert.ok(value.trim().length > 0, `${lang}.${key} is not empty`);
      const chinese = /[\u3400-\u9fff]/.exec(value);
      assert.equal(chinese, null, `${lang}.${key} still contains Chinese: ${chinese?.[0]}`);
    }
  }
});

test("catalog placeholders match between en and ru", () => {
  const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
  for (const key of Object.keys(CATALOGS.en)) {
    assert.deepEqual(placeholders(CATALOGS.ru[key]!), placeholders(CATALOGS.en[key]!), key);
  }
});

test("locale and setting resolution", () => {
  assert.deepEqual([...LANGS], ["en", "ru"]);
  assert.deepEqual([...LANG_SETTINGS], ["auto", "en", "ru"]);
  assert.equal(langFromLocale("ru-RU"), "ru");
  assert.equal(langFromLocale("ru_RU"), "ru");
  assert.equal(langFromLocale("ru"), "ru");
  assert.equal(langFromLocale("en-US"), "en");
  assert.equal(langFromLocale("de-DE"), "en");
  assert.equal(langFromLocale(""), undefined);
  assert.equal(langFromLocale(undefined), undefined);
  assert.equal(normalizeLangSetting(" RU "), "ru");
  assert.equal(normalizeLangSetting("auto"), "auto");
  assert.equal(normalizeLangSetting("fr"), undefined);
  assert.equal(normalizeLangSetting(42), undefined);
  assert.equal(resolveLang("ru", "en"), "ru");
  assert.equal(resolveLang("auto", "ru"), "ru");
  assert.equal(resolveLang(undefined, "ru"), "ru");
  assert.equal(resolveLang("en", "ru"), "en");
  assert.equal(detectSystemLang({ LANG: "ru_RU.UTF-8" }), "ru");
  assert.equal(detectSystemLang({ LC_ALL: "ru_RU.UTF-8", LANG: "en_US.UTF-8" }), "ru");
  assert.equal(detectSystemLang({ LANG: "en_US.UTF-8" }), "en");
  assert.equal(detectSystemLang({ LANGUAGE: "ru:en" }), "ru");
  assert.equal(detectSystemLang({}, "ru-RU"), "ru");
  assert.equal(detectSystemLang({}, "en-US"), "en");
});

test("--lang values normalize like stored settings, and language names are translated", () => {
  for (const value of ["en", "ru", " EN ", "Ru"]) {
    assert.equal(normalizeLangSetting(value), value.trim().toLowerCase(), value);
  }
  assert.equal(normalizeLangSetting("auto"), "auto");
  assert.equal(normalizeLangSetting("--lang"), undefined);
  assert.equal(normalizeLangSetting("en-US"), undefined);
  assert.equal(tIn("en", "common.language"), "Language");
  assert.equal(tIn("ru", "common.language"), "Язык");
  assert.equal(tIn("en", "common.lang.auto"), "System");
  assert.equal(tIn("ru", "common.lang.auto"), "Системный");
  assert.equal(tIn("en", "common.lang.en"), "English");
  assert.equal(tIn("ru", "common.lang.en"), "English");
  assert.equal(tIn("en", "common.lang.ru"), "Русский");
  assert.equal(tIn("ru", "common.lang.ru"), "Русский");
  // The `--lang` option accepts exactly the explicit languages, never "auto".
  for (const lang of LANGS) assert.equal(normalizeLangSetting(lang), lang);
});

test("translation substitutes placeholders and falls back safely", () => {
  assert.equal(tIn("ru", "common.language"), "Язык");
  assert.equal(tIn("en", "common.lang.auto"), "System");
  assert.match(tIn("en", "shared.config.notObject", { file: "/tmp/config.json" }), /\/tmp\/config\.json/);
  assert.match(tIn("ru", "shared.config.notObject", { file: "/tmp/config.json" }), /\/tmp\/config\.json/);
  setLang("ru");
  assert.equal(getLang(), "ru");
  assert.equal(t("common.language"), "Язык");
  setLang("en");
  assert.equal(t("common.language"), "Language");
  assert.equal(hasMessage("common.language"), true);
  assert.equal(hasMessage("nope.missing"), false);
});

test("localizeDom fills static text and attributes without touching children", () => {
  const fake = (attrs: Record<string, string>) => ({
    attrs,
    textContent: "",
    getAttribute(name: string) { return this.attrs[name] ?? null; },
    setAttribute(name: string, value: string) { this.attrs[name] = value; },
  });
  const text = fake({ "data-i18n": "common.language" });
  const title = fake({ "data-i18n-title": "common.lang.auto" });
  const elements = [text, title];
  const root = {
    querySelectorAll(selector: string) {
      const attribute = /^\[([a-z0-9-]+)\]$/.exec(selector)?.[1];
      return elements.filter((element) => attribute !== undefined && attribute in element.attrs);
    },
  };
  localizeDom(root as unknown as ParentNode, "ru");
  assert.equal(text.textContent, "Язык");
  assert.equal(title.attrs.title, "Системный");
  localizeDom(root as unknown as ParentNode, "en");
  assert.equal(text.textContent, "Language");
  assert.equal(title.attrs.title, "System");
});
