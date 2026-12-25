import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { exeName } from "../src/installer/zcode.ts";
import { writeFuseFixture } from "./fuse-fixture.ts";
import { makeArchive } from "./make-archive.ts";

const cli = fileURLToPath(new URL("../src/cli/index.ts", import.meta.url));

/** Deterministic environment: English system locale and no inherited language override. */
function envFor(home: string, extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, ZCODE_CANVAS_HOME: home, LANG: "C.UTF-8" };
  delete env.LC_ALL;
  delete env.LC_MESSAGES;
  delete env.LANGUAGE;
  delete env.ZCODE_CANVAS_LANG;
  return { ...env, ...extra };
}

function runWithEnv(home: string, extra: Record<string, string>, ...args: string[]) {
  return spawnSync(process.execPath, ["--import", "tsx", cli, ...args], { env: envFor(home, extra), encoding: "utf8" });
}

function run(home: string, ...args: string[]) {
  return runWithEnv(home, {}, ...args);
}

test("set without a value fails before changing the config", (t) => {
  const home = mkdtempSync(join(tmpdir(), "zc-cli-set-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const file = join(home, "config.json");
  const original = JSON.stringify({ accent: "#112233", decor: { buttons: { motion: false } }, darkTier: "微暖" });
  writeFileSync(file, original);
  for (const key of ["accent", "decor.buttons.motion", "darkTier"]) {
    const result = run(home, "set", key);
    assert.equal(result.status, 1, key);
    assert.match(result.stderr, /Usage: zcode-canvas set <key> <value>/);
    assert.equal(readFileSync(file, "utf8"), original);
  }
});

test("unset refuses invalid decor paths before writing any part of the config", (t) => {
  const home = mkdtempSync(join(tmpdir(), "zc-cli-unset-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const file = join(home, "config.json");
  const original = JSON.stringify({ decor: { buttons: { motion: false }, mark: null } });
  writeFileSync(file, original);
  for (const key of ["decor.buttons.motion.extra", "decor.buttons.unknown", "decor.mark.", "decor.unknown"]) {
    const result = run(home, "unset", key);
    assert.equal(result.status, 1, key);
    assert.match(result.stderr, /Unknown key/);
    assert.equal(readFileSync(file, "utf8"), original);
  }
  assert.equal(run(home, "unset", "decor.buttons").status, 0);
  assert.deepEqual(JSON.parse(readFileSync(file, "utf8")).decor, { mark: null });
});

test("restoring the theme's button texture keeps motion overrides and prunes empty sections", (t) => {
  const home = mkdtempSync(join(tmpdir(), "zc-cli-buttons-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const file = join(home, "config.json");
  for (const buttons of [{ motion: false }, {}]) {
    writeFileSync(file, JSON.stringify({ decor: { buttons } }));
    assert.equal(run(home, "set", "decor.buttons.texture", "off").status, 0);
    assert.deepEqual(JSON.parse(readFileSync(file, "utf8")).decor, { buttons: { ...buttons, texture: null } });
    assert.equal(run(home, "set", "decor.buttons.texture", "on").status, 0);
    assert.deepEqual(JSON.parse(readFileSync(file, "utf8")).decor, "motion" in buttons ? { buttons } : undefined);
  }
});

test("the CLI sets and clears the pet's desktop mode with the same checks as the panel", () => {
  const home = mkdtempSync(join(tmpdir(), "zc-cli-pet-"));
  const config = () => JSON.parse(readFileSync(join(home, "config.json"), "utf8")) as { pet?: Record<string, unknown> };
  assert.equal(run(home, "set", "pet.desktop", "true").status, 0);
  assert.equal(config().pet?.desktop, true);
  const bad = run(home, "set", "pet.desktop", "yes");
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /Invalid value "yes" for pet\.desktop/);
  assert.equal(config().pet?.desktop, true, "a rejected value leaves the config alone");
  assert.equal(run(home, "unset", "pet.desktop").status, 0);
  assert.equal("desktop" in (config().pet ?? {}), false);
});

test("--help follows --lang in both positions, --lang=, and ZCODE_CANVAS_LANG", (t) => {
  const home = mkdtempSync(join(tmpdir(), "zc-cli-lang-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));

  const english = run(home, "--help");
  assert.equal(english.status, 0);
  assert.match(english.stdout, /Usage: zcode-canvas <command> \[options\]/);
  assert.match(english.stdout, /--lang <en\|ru>/);
  assert.match(english.stdout, /Configurable keys:/);
  assert.doesNotMatch(english.stdout, /Использование:/);

  const russian = run(home, "--lang", "ru", "--help");
  assert.equal(russian.status, 0);
  assert.match(russian.stdout, /Использование: zcode-canvas <команда> \[параметры\]/);
  assert.match(russian.stdout, /--lang <en\|ru>/);
  assert.match(russian.stdout, /Настраиваемые ключи:/);
  assert.doesNotMatch(russian.stdout, /Usage: zcode-canvas/);

  // The flag works after the command and in --lang=value form.
  assert.match(run(home, "help", "--lang", "ru").stdout, /Использование: zcode-canvas <команда> \[параметры\]/);
  assert.match(run(home, "--lang=ru", "--help").stdout, /Использование: zcode-canvas/);
  assert.match(run(home, "help", "--lang=en").stdout, /Usage: zcode-canvas <command> \[options\]/);

  // ZCODE_CANVAS_LANG also chooses the language, and an explicit flag wins over it.
  const envRu = runWithEnv(home, { ZCODE_CANVAS_LANG: "ru" }, "--help");
  assert.equal(envRu.status, 0);
  assert.match(envRu.stdout, /Использование: zcode-canvas/);
  assert.match(envRu.stdout, /Настраиваемые ключи:/);
  const flagEn = runWithEnv(home, { ZCODE_CANVAS_LANG: "ru" }, "--lang", "en", "--help");
  assert.equal(flagEn.status, 0);
  assert.match(flagEn.stdout, /Usage: zcode-canvas <command> \[options\]/);
  assert.doesNotMatch(flagEn.stdout, /Использование:/);
  const envEn = runWithEnv(home, { ZCODE_CANVAS_LANG: "en" }, "--lang", "ru", "--help");
  assert.equal(envEn.status, 0);
  assert.match(envEn.stdout, /Использование: zcode-canvas/);
});

test("an invalid or missing --lang fails before running any command", (t) => {
  const home = mkdtempSync(join(tmpdir(), "zc-cli-lang-bad-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));

  const invalid = run(home, "--lang", "fr", "help");
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /Invalid value "fr" for --lang; use en or ru\./);
  const auto = run(home, "--lang", "auto", "help");
  assert.equal(auto.status, 1);
  assert.match(auto.stderr, /Invalid value "auto" for --lang; use en or ru\./);
  const missing = run(home, "--lang", "--help");
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /Option --lang needs a value: en or ru\./);
  // Reported in the environment's language when the flag itself is bad.
  const russian = runWithEnv(home, { ZCODE_CANVAS_LANG: "ru" }, "--lang", "nope", "help");
  assert.equal(russian.status, 1);
  assert.match(russian.stderr, /Недопустимое значение "nope" для --lang; используйте en или ru\./);
  assert.equal(existsSync(join(home, "config.json")), false);
});

test("language can be set, reset and unset, and config.language localizes messages", (t) => {
  const home = mkdtempSync(join(tmpdir(), "zc-cli-language-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const file = join(home, "config.json");
  const config = () => JSON.parse(readFileSync(file, "utf8")) as { language?: string };

  const setRu = run(home, "set", "language", "ru");
  assert.equal(setRu.status, 0, setRu.stderr);
  assert.equal(config().language, "ru");
  // Without a flag or env, the stored language drives command output and errors.
  const russianUsage = run(home, "set", "accent");
  assert.equal(russianUsage.status, 1);
  assert.match(russianUsage.stderr, /Использование: zcode-canvas set <ключ> <значение>/);
  const russianUnknown = run(home, "unset", "bogus");
  assert.equal(russianUnknown.status, 1);
  assert.match(russianUnknown.stderr, /Неизвестный ключ/);
  // --lang and ZCODE_CANVAS_LANG override the stored language.
  const flagEn = run(home, "--lang", "en", "set", "accent");
  assert.equal(flagEn.status, 1);
  assert.match(flagEn.stderr, /Usage: zcode-canvas set <key> <value>/);
  const envEn = runWithEnv(home, { ZCODE_CANVAS_LANG: "en" }, "set", "accent");
  assert.equal(envEn.status, 1);
  assert.match(envEn.stderr, /Usage: zcode-canvas set <key> <value>/);

  assert.equal(run(home, "set", "language", "en").status, 0);
  assert.equal(config().language, "en");
  assert.match(run(home, "set", "accent").stderr, /Usage: zcode-canvas set <key> <value>/);
  assert.match(run(home, "unset", "bogus").stderr, /Unknown key/);

  assert.equal(run(home, "set", "language", "auto").status, 0);
  assert.equal(config().language, "auto");
  // auto follows the system locale; run() pins LANG=C.UTF-8 (English).
  assert.match(run(home, "set", "accent").stderr, /Usage: zcode-canvas set <key> <value>/);
  const envRu = runWithEnv(home, { LANG: "ru_RU.UTF-8" }, "set", "accent");
  assert.equal(envRu.status, 1);
  assert.match(envRu.stderr, /Использование: zcode-canvas set <ключ> <значение>/);

  assert.equal(run(home, "unset", "language").status, 0);
  assert.equal("language" in config(), false);

  // A config written by hand is read too.
  writeFileSync(file, JSON.stringify({ language: "ru" }));
  assert.match(run(home, "set", "accent").stderr, /Использование: zcode-canvas set <ключ> <значение>/);
  const themes = run(home, "themes");
  assert.equal(themes.status, 0);
  assert.match(themes.stdout, /Каталог пользовательских тем:/);
  assert.match(themes.stdout, /Полярное сияние/);

  // Invalid values are rejected without touching the config.
  const original = JSON.stringify({ accent: "#112233" });
  writeFileSync(file, original);
  const bad = run(home, "set", "language", "fr");
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /Invalid value "fr" for language; use auto, en or ru\./);
  assert.equal(readFileSync(file, "utf8"), original);
});

test("CLI apply stops before deploying the runtime when ASAR integrity is enabled", (t) => {
  const root = mkdtempSync(join(tmpdir(), "zc-cli-integrity-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const home = join(root, "canvas");
  const mac = process.platform === "darwin";
  const dir = join(root, mac ? "ZCode.app" : "ZCode");
  const exe = mac ? join(dir, "Contents", "MacOS", "ZCode") : join(dir, exeName(process.platform));
  const resources = mac ? join(dir, "Contents", "Resources") : join(dir, "resources");
  mkdirSync(dirname(exe), { recursive: true });
  mkdirSync(resources, { recursive: true });
  writeFileSync(exe, "");
  const asar = makeArchive(resources);
  writeFuseFixture({ dir, exe, asar }, 0x31);
  const original = readFileSync(asar);

  // `apply` uses the installed CLI layout to find its package.json.
  const packageRoot = join(root, "package");
  mkdirSync(packageRoot);
  writeFileSync(join(packageRoot, "package.json"), JSON.stringify({ version: "0.0.0-test", type: "module" }));
  const command = join(packageRoot, "dist", "cli.js");
  buildSync({ entryPoints: [cli], outfile: command, bundle: true, platform: "node", format: "esm" });
  const result = spawnSync(process.execPath, [command, "apply", "--zcode", dir], {
    env: envFor(home),
    encoding: "utf8",
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /ASAR integrity checking is enabled/);
  assert.equal(existsSync(home), false);
  assert.deepEqual(readFileSync(asar), original);
  assert.equal(existsSync(`${asar}.canvas-tmp`), false);
});
