import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { themeSchemaProblems } from "./schema.ts";
import { importWallpaper } from "./wallpaper.ts";
import { buildCss } from "../shared/css.ts";
import { detectSystemLang, getLang, normalizeLangSetting, resolveLang, setLang, t } from "../shared/i18n.ts";
import { isPaletteColor, PALETTE_VARIANTS, type PaletteVariant } from "../shared/palette.ts";
import { parsePetPatch, PET_SCALE, PET_SOUNDS } from "../shared/pet.ts";
import {
  canvasHome,
  checkManifest,
  listThemes,
  loadLook,
  MATERIALS,
  MODES,
  paths,
  readConfig,
  STARTUP_ANIMATIONS,
  themeDescription,
  themeName,
  WALLPAPER_FITS,
  writeConfigAtomic,
  type CanvasConfig,
  type ThemeEntry,
} from "../shared/look.ts";
import { flattenLook, writeTheme } from "../shared/save-theme.ts";
import {
  applyPatch,
  adHocResign,
  deployRuntime,
  hasPendingSwap,
  isZCodeRunning,
  locateZCode,
  packageVersion,
  readState,
  removePatch,
  restoreOwnership,
  runPendingSwap,
  type Installation,
  type ReplaceOutcome,
} from "../installer/zcode.ts";
import {
  keepSignature,
  macSignature,
  putBackInterrupted,
  restoreSignature,
  settlePutBack,
  signatureBackupDir,
  signatureBackupState,
  type MacSignature,
  type RestoredSignature,
} from "../installer/signature.ts";

const cliPath = fileURLToPath(import.meta.url);
/** The package root holding package.json, themes/ and pets/: `dist/cli.js` sits two levels below
 *  it, while `src/cli/index.ts` (run from source through tsx) sits three. Walk up to the nearest
 *  package.json instead of assuming a depth. */
function findPackageRoot(from: string): string {
  let dir = dirname(from);
  for (;;) {
    if (existsSync(join(dir, "package.json"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return dirname(dirname(from));
    dir = parent;
  }
}
const packageRoot = findPackageRoot(cliPath);
const home = canvasHome();
const packagedThemes = join(packageRoot, "themes");

function helpText(): string {
  return t("cli.help", {
    version: packageVersion(packageRoot),
    paletteVariants: PALETTE_VARIANTS.join(" | "),
    wallpaperFits: WALLPAPER_FITS.join(" | "),
    materials: MATERIALS.join(" | "),
    startupAnimations: STARTUP_ANIMATIONS.join(" | "),
    petScaleMin: PET_SCALE.min,
    petScaleMax: PET_SCALE.max,
    petScaleFallback: PET_SCALE.fallback,
    petSounds: PET_SOUNDS.join(" | "),
  });
}

interface Args {
  command: string | undefined;
  positional: string[];
  flags: Record<string, string | true>;
}

/** Raw `--lang` option found anywhere in argv, before any command parsing. */
function langFlagOf(argv: string[]): { present: boolean; value: string | undefined } {
  let present = false;
  let value: string | undefined;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--lang") {
      present = true;
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) {
        value = next;
        i++;
      } else value = undefined;
    } else if (arg.startsWith("--lang=")) {
      present = true;
      value = arg.slice("--lang=".length);
    }
  }
  return { present, value };
}

/** True when `--lang` or ZCODE_CANVAS_LANG chose the language, so config.language must not override it. */
let langLockedByCli = false;

/**
 * Picks the language before any output: --lang, then ZCODE_CANVAS_LANG, then config.language, then
 * the system locale. An invalid --lang is reported in the env/system language; a broken config
 * leaves the flag/env/system language in place for the error its reader throws later.
 */
function applyInitialLanguage(argv: string[]): void {
  const flag = langFlagOf(argv);
  const envSetting = normalizeLangSetting(process.env.ZCODE_CANVAS_LANG);
  if (envSetting) {
    setLang(resolveLang(envSetting));
    langLockedByCli = true;
  } else {
    setLang(detectSystemLang());
  }
  if (flag.present) {
    const raw = flag.value?.trim() ?? "";
    if (!raw) throw new Error(t("cli.error.langMissing"));
    const setting = normalizeLangSetting(raw);
    if (!setting || setting === "auto") throw new Error(t("cli.error.langInvalid", { value: flag.value ?? "" }));
    setLang(setting);
    langLockedByCli = true;
  }
  if (!langLockedByCli) {
    try {
      setLang(resolveLang(readConfig(home).language));
    } catch {
      // The command reading the config reports it in the flag/env/system language.
    }
  }
}

/** Reads config.json and follows its `language` unless --lang or ZCODE_CANVAS_LANG chose one. */
function readCliConfig(): CanvasConfig {
  const config = readConfig(home);
  if (!langLockedByCli) setLang(resolveLang(config.language));
  return config;
}

function parseArgs(argv: string[]): Args {
  const positional: string[] = [];
  const flags: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--lang") {
      i++; // --lang was handled by applyInitialLanguage(); its value is not a positional argument.
      continue;
    }
    if (arg.startsWith("--lang=")) continue;
    if (arg.startsWith("--")) {
      const name = arg.slice(2);
      const next = argv[i + 1];
      if (name === "zcode" && next !== undefined) {
        flags[name] = next;
        i++;
      } else flags[name] = true;
    } else positional.push(arg);
  }
  return { command: positional.shift(), positional, flags };
}

function writeConfig(config: CanvasConfig) {
  writeConfigAtomic(home, config);
  // Under `sudo zcode-canvas apply` this runs as root; hand the file back to the invoking user.
  restoreOwnership(home);
  if (!langLockedByCli) setLang(resolveLang(config.language));
}

const FILE_KEYS = new Set(["wallpaper.image", "wallpaper.dark.image", "wallpaper.light.image", "startup.logo"]);
const DECOR_KEY = /^(darkTier|decor(\.(texture(\.sidebar)?|watermark(\.(style|emblem))?|mark|buttons(\.(texture|motion))?|cardLine|corners))?)$/;
const ALLOWED_KEY = /^(enabled|language|theme|accent|accent\.(dark|light)|colors\.(dark|light)\.(--color-)?[a-z0-9][a-z0-9-]*|radius|palette\.(seed|variant|backdrop)|vars\.((dark|light)\.)?--[\w-]+|wallpaper\.((dark|light)\.)?(image|fit|position|blur|dim|overlay|scale|saturate|brightness|contrast|grayscale)|glass\.(material|opacity|blur)|glass\.regions\.(frame\.opacity|(main|card|input)\.(opacity|blur))|startup\.(background|logo|logoSize|animation)|pet\.(enabled|scale|volume|sound|bubble|tps|desktop))$/;
const UNSETTABLE_GROUP = /^(colors|colors\.(dark|light)|palette|vars|vars\.(dark|light)|wallpaper|wallpaper\.(dark|light)|glass|glass\.regions|glass\.regions\.(frame|main|card|input)|startup|pet)$/;

function parseValue(key: string, raw: string): unknown {
  if (key === "language") {
    const setting = normalizeLangSetting(raw);
    if (!setting) throw new Error(t("cli.error.invalidLanguageSetting", { value: raw }));
    return setting;
  }
  if (key.startsWith("pet.")) {
    const value = raw === "true" || raw === "false" ? raw === "true" : /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw;
    // The same checks as the appearance panel: reject what the runtime would silently replace.
    try {
      parsePetPatch({ [key.slice(4)]: value });
    } catch {
      throw new Error(t("cli.set.invalidPetValue", { key, value: raw }));
    }
    return value;
  }
  // Colors and custom property values are CSS text; "0" must stay a string rather than become a number.
  if (/^(colors|vars|accent|palette)\./.test(key) || key === "accent") {
    if (/^palette\.(seed|backdrop)$/.test(key) && !isPaletteColor(raw))
      throw new Error(t("cli.set.paletteColor", { key }));
    if (key === "palette.variant" && !PALETTE_VARIANTS.includes(raw as PaletteVariant))
      throw new Error(t("cli.set.paletteVariant", { variants: PALETTE_VARIANTS.join(" | ") }));
    return raw;
  }
  if (FILE_KEYS.has(key)) {
    const file = isAbsolute(raw) ? raw : resolve(process.cwd(), raw);
    if (!existsSync(file)) throw new Error(t("cli.set.fileMissing", { file }));
    return file;
  }
  if (raw === "true" || raw === "false" || raw === "null") return JSON.parse(raw);
  if (/^-?\d+(\.\d+)?$/.test(raw)) return Number(raw);
  return raw;
}

function setPath(target: Record<string, unknown>, key: string, value: unknown) {
  const parts = key.split(".");
  let node = target;
  for (const part of parts.slice(0, -1)) {
    if (typeof node[part] !== "object" || node[part] === null) node[part] = {};
    node = node[part] as Record<string, unknown>;
  }
  const last = parts.at(-1)!;
  if (value === undefined) delete node[last];
  else node[last] = value;
}

function describeOutcome(outcome: ReplaceOutcome, action: "apply" | "restore") {
  if (outcome === "replaced")
    console.log(t(action === "apply" ? "cli.outcome.applyReplaced" : "cli.outcome.restoreReplaced"));
  else console.log(t(action === "apply" ? "cli.outcome.applyPending" : "cli.outcome.restorePending"));
}

function permissionTip(): string {
  if (process.platform === "win32") return t("cli.permission.win32");
  if (process.platform === "linux") return t("cli.permission.linux");
  return t("cli.permission.other");
}

function revealInFileManager(path: string) {
  const tool = process.platform === "win32" ? "explorer" : process.platform === "darwin" ? "open" : "xdg-open";
  spawn(tool, [path], { detached: true, stdio: "ignore" }).unref();
}

/** Everything wrong with a theme's manifest: the shallow checks plus the full schema. */
function themeProblems(entry: ThemeEntry): string[] {
  return [...checkManifest(entry.id, entry.manifest), ...themeSchemaProblems(packageRoot, entry.manifest)];
}

function signatureLabel(signature: MacSignature): string {
  if (signature === "developer-id") return t("cli.signature.developerId");
  if (signature === "adhoc") return t("cli.signature.adhoc");
  return t("cli.signature.unknown");
}

/** null where bundles are not signed at all (Windows, Linux). */
const signatureOf = (install: Installation) => (process.platform === "darwin" ? macSignature(install.dir) : null);

/**
 * ZCode's Computer Use serves only officially signed ZCode processes (docs/design.md, section 3),
 * so on macOS it is gone while Canvas is applied: the bundle is re-signed ad-hoc. `restore` brings
 * it back whenever Canvas holds the official signature, which it keeps since it learned to.
 */
function computerUseHint(install: Installation, signature: MacSignature | null): void {
  if (signature !== "adhoc") return;
  const kept = signatureBackupState(home, install.dir) === "ready";
  console.log(t("cli.computerUse.hint") + (kept ? t("cli.computerUse.restorable") : t("cli.computerUse.noBackup")));
}

/** darwin: a run that stopped while putting the official signature back leaves a bundle that no
 *  single signature describes. It is re-signed ad-hoc before anything else. */
function settleInterruptedPutBack(install: Installation): void {
  if (process.platform !== "darwin") return;
  const problem = settlePutBack(home, install.dir, () => adHocResign(install));
  if (problem !== null) throw new Error(t("cli.signature.unfinished", { problem, dir: install.dir }));
}

function describeRestoredSignature(result: RestoredSignature, install: Installation): void {
  if (result.result === "restored") console.log(t("cli.signature.restored"));
  else if (result.result === "interrupted")
    console.log(
      t("cli.signature.interrupted", { detail: result.detail ?? t("cli.error.unknownReason"), dir: install.dir }),
    );
  else if (result.result === "failed")
    console.log(t("cli.signature.couldNotRestore", { detail: result.detail ?? t("cli.error.unknownReason") }));
}

function status(explicit?: string) {
  const install = locateZCode(explicit);
  const state = readState(install);
  const signature = signatureOf(install);
  const config = readCliConfig();
  const runtimeVersionFile = join(paths.runtime(home), "version.json");
  const runtimeVersion = existsSync(runtimeVersionFile)
    ? (JSON.parse(readFileSync(runtimeVersionFile, "utf8")) as { version: string }).version
    : null;
  const { warnings } = loadLook(home, [packagedThemes]);
  console.log(t("cli.status.install", { dir: install.dir }));
  console.log(t("cli.status.version", { version: state.zcodeVersion }));
  const patchState = state.patched
    ? t("cli.status.patched", { version: state.restore?.canvasVersion ?? "" })
    : t("cli.status.notInstalled");
  console.log(
    t("cli.status.patch", {
      state: patchState + (hasPendingSwap(install) ? t("cli.status.pendingSwap") : ""),
    }),
  );
  console.log(
    t("cli.status.runtime", {
      state: runtimeVersion
        ? t("cli.status.runtimeValue", { version: runtimeVersion, path: paths.runtime(home) })
        : t("cli.status.notInstalled"),
    }),
  );
  console.log(t("cli.status.running", { state: isZCodeRunning(install) ? t("cli.status.yes") : t("cli.status.no") }));
  if (signature) console.log(t("cli.signature.label", { label: signatureLabel(signature) }));
  console.log(
    t("cli.status.canvas", { state: config.enabled === false ? t("cli.status.canvasOff") : t("cli.status.canvasOn") }),
  );
  console.log(t("cli.status.theme", { theme: config.theme ?? t("cli.status.noTheme") }));
  const active = config.theme ? listThemes(home, [packagedThemes]).find((entry) => entry.id === config.theme) : undefined;
  for (const warning of [...warnings, ...(active ? themeProblems(active) : [])]) console.log(`! ${warning}`);
  if (signature) computerUseHint(install, signature);
  if (signature && putBackInterrupted(home, install.dir)) console.log(t("cli.signature.interruptedStatus"));
  if (!state.patched) console.log(t("cli.status.applyHint"));
}

function apply(explicit?: string) {
  const install = locateZCode(explicit);
  const version = packageVersion(packageRoot);
  const outcome = applyPatch(install, version, cliPath, {
    setup({ zcodeVersion }) {
      settleInterruptedPutBack(install);
      deployRuntime(packageRoot, home);
      if (!existsSync(paths.config(home))) writeConfig({ enabled: true, theme: null });
      console.log(t("cli.apply.runtimeInstalled", { dir: paths.runtime(home) }));
      console.log(t("cli.apply.zcodeLine", { version: zcodeVersion, dir: install.dir }));
    },
    beforeRewrite(current) {
      if (process.platform !== "darwin") return;
      // Keep the official files before the re-sign overwrites them.
      const kept = keepSignature(home, current.dir, version);
      // Under sudo this runs as root; hand the backup to the invoking user.
      restoreOwnership(home);
      if (kept.result === "saved")
        console.log(
          t("cli.apply.signatureKept", {
            mb: Math.round(kept.bytes / 1e6),
            dir: signatureBackupDir(home, current.dir),
          }),
        );
    },
  });
  if (outcome === "unchanged") console.log(t("cli.apply.unchanged"));
  else describeOutcome(outcome, "apply");
  computerUseHint(install, signatureOf(install));
}

function restore(explicit: string | undefined, purge: boolean) {
  const install = locateZCode(explicit);
  settleInterruptedPutBack(install);
  const outcome = removePatch(install, cliPath);
  if (outcome === "not-patched") console.log(t("cli.restore.notPatched"));
  else describeOutcome(outcome, "restore");
  if (process.platform === "darwin") {
    const signature = restoreSignature(home, install.dir, () => adHocResign(install));
    describeRestoredSignature(signature, install);
    if (signature.result !== "official" && signature.result !== "restored") computerUseHint(install, signatureOf(install));
  }
  if (purge) {
    rmSync(home, { recursive: true, force: true });
    console.log(t("cli.restore.purged", { home }));
  }
}

function themes() {
  const config = readCliConfig();
  const lang = getLang();
  const all = listThemes(home, [packagedThemes]);
  if (all.length === 0) console.log(t("cli.themes.empty"));
  for (const theme of all) {
    const mark = theme.id === config.theme ? "*" : " ";
    const tag = theme.builtin ? "" : t("cli.themes.custom");
    const modes = theme.manifest.modes ?? MODES;
    const fit = modes.length === 1 ? (modes[0] === "dark" ? t("cli.themes.dark") : t("cli.themes.light")) : "";
    const name = themeName(theme.manifest, lang);
    const description = themeDescription(theme.manifest, lang);
    console.log(`${mark} ${theme.id.padEnd(18)} ${name}${fit}${tag}${description ? ` — ${description}` : ""}`);
    for (const problem of themeProblems(theme)) console.log(`    ! ${problem}`);
  }
  console.log(t("cli.themes.userDir", { dir: paths.userThemes(home) }));
}

function use(id: string | undefined) {
  if (!id) throw new Error(t("cli.usage.use"));
  const config = readCliConfig();
  if (id === "none") config.theme = null;
  else {
    const entry = listThemes(home, [packagedThemes]).find((theme) => theme.id === id);
    if (!entry) throw new Error(t("cli.use.notFound", { id }));
    const problems = themeProblems(entry);
    if (problems.length) throw new Error(t("cli.use.invalid", { id, problems: problems.join("\n  - ") }));
    config.theme = id;
  }
  writeConfig(config);
  console.log(t("cli.use.switched", { theme: config.theme ?? t("cli.status.noTheme") }));
}

/**
 * `set` / `unset` of the decor controls and of darkTier. They write one field of config.decor, so
 * the rest of the theme's decor stays; `unset` takes the override away, section by section.
 */
function setDecor(key: string, raw: string | undefined, remove: boolean) {
  const config = readCliConfig() as Record<string, unknown>;
  const fail = (message: string): never => { throw new Error(`${key} ${message}`); };
  const name = () =>
    raw!.trim() && [...raw!].length <= 24 && !/[\u0000-\u001f\u007f]/.test(raw!)
      ? raw!
      : fail(t("cli.decor.nameTooLong"));
  const onOff = <T>(on: T, off: T): T => (raw === "on" ? on : raw === "off" ? off : fail(t("cli.decor.onOff")));
  const bool = () => (raw === "true" ? true : raw === "false" ? false : fail(t("cli.decor.bool")));
  const oneOf = <T extends string>(allowed: readonly T[]): T =>
    allowed.includes(raw as T) ? (raw as T) : fail(t("cli.decor.oneOf", { allowed: allowed.join(" | ") }));
  let written: string;
  if (remove) {
    written = t("cli.set.removed", { key });
    if (key === "darkTier" || key === "decor") delete config[key];
    else {
      const [section, field] = key.split(".").slice(1) as [string, string | undefined];
      const decor: Record<string, unknown> = { ...((config.decor as Record<string, unknown> | null | undefined) ?? {}) };
      if (field === undefined) delete decor[section];
      else if (decor[section] && typeof decor[section] === "object") {
        const own = { ...(decor[section] as Record<string, unknown>) };
        delete own[field];
        if (Object.keys(own).length) decor[section] = own;
        else delete decor[section];
      }
      if (Object.keys(decor).length) config.decor = decor;
      else delete config.decor;
    }
  } else if (key === "darkTier") {
    config.darkTier = name();
    written = t("cli.set.assigned", { key, value: String(JSON.stringify(config.darkTier)) });
  } else {
    const patch: Record<string, unknown> = (() => {
      switch (key) {
        case "decor.texture": return { texture: raw === "off" ? null : { level: oneOf(["light", "full"]) } };
        case "decor.texture.sidebar": return { texture: { sidebar: bool() } };
        case "decor.watermark": return { watermark: onOff({ enabled: true }, { enabled: false }) };
        case "decor.watermark.style": return { watermark: { style: oneOf(["solid", "hatch"]) } };
        case "decor.watermark.emblem": return { watermark: { emblem: name() } };
        // "on" is the theme's own again, i.e. no override left.
        case "decor.mark": return { mark: onOff(undefined, null) };
        case "decor.buttons.texture": return { buttons: { texture: onOff(undefined, null) } };
        case "decor.buttons.motion": return { buttons: { motion: bool() } };
        // "on" is the theme's own again, i.e. no override left.
        case "decor.cardLine": return { cardLine: onOff(undefined, null) };
        case "decor.corners": return { corners: onOff(undefined, null) };
        default: throw new Error(t("cli.error.unknownKey", { key }));
      }
    })();
    const decor: Record<string, unknown> = { ...((config.decor as Record<string, unknown> | null | undefined) ?? {}) };
    for (const [section, value] of Object.entries(patch)) {
      // A section patch merges into what is already overridden; `on` (undefined) drops the override.
      if (value === undefined) delete decor[section];
      else if (value !== null && typeof value === "object") {
        const current = decor[section];
        const own = current && typeof current === "object" ? { ...(current as Record<string, unknown>) } : {};
        for (const [field, override] of Object.entries(value)) {
          if (override === undefined) delete own[field];
          else own[field] = override;
        }
        if (Object.keys(own).length) decor[section] = own;
        else delete decor[section];
      } else decor[section] = value;
    }
    if (Object.keys(decor).length) config.decor = decor;
    else delete config.decor;
    written = t("cli.set.assigned", { key, value: String(JSON.stringify(raw)) });
  }
  writeConfig(config as CanvasConfig);
  console.log(written);
}

function set(key: string | undefined, raw: string | undefined, remove = false) {
  if (!key || (!remove && raw === undefined)) throw new Error(remove ? t("cli.usage.unset") : t("cli.usage.set"));
  if (DECOR_KEY.test(key)) return setDecor(key, raw, remove);
  if (!ALLOWED_KEY.test(key) && !(remove && UNSETTABLE_GROUP.test(key)))
    throw new Error(t("cli.error.unknownKey", { key }));
  const config = readCliConfig() as Record<string, unknown>;
  const value = remove ? undefined : parseValue(key, raw!);
  setPath(config, key, value);
  writeConfig(config as CanvasConfig);
  console.log(
    remove ? t("cli.set.removed", { key }) : t("cli.set.assigned", { key, value: String(JSON.stringify(value)) }),
  );
}

function newTheme(id: string | undefined) {
  if (!id || !/^[\w-]+$/.test(id)) throw new Error(t("cli.usage.new"));
  const config = readCliConfig();
  const current = config.theme ? listThemes(home, [packagedThemes]).find((theme) => theme.id === config.theme) ?? null : null;
  writeTheme(home, id, { name: id }, flattenLook(config, current, home), false);
  console.log(t("cli.new.created", { dir: join(paths.userThemes(home), id) }));
  console.log(t("cli.new.hint", { id }));
}

function importWallpaperCommand(projectDir: string | undefined, preview: boolean) {
  if (!projectDir) throw new Error(t("cli.usage.wallpaperImport"));
  const result = importWallpaper(projectDir, home, preview);
  // importWallpaper already persisted the config atomically; under sudo, hand the files back.
  restoreOwnership(home);
  console.log(t("cli.wallpaper.imported", { destination: result.destination }));
  console.log(t("cli.wallpaper.source", { source: result.source }));
  console.log(t("cli.wallpaper.note"));
}

function openCanvasHome() {
  mkdirSync(home, { recursive: true });
  let running = false;
  try {
    running = isZCodeRunning(locateZCode());
  } catch {
    // If ZCode cannot be located, fall back to opening the Canvas directory.
  }
  if (running) {
    writeFileSync(paths.openRequest(home), `${Date.now()}\n`);
    console.log(t("cli.open.requested"));
    return;
  }
  revealInFileManager(home);
}

function printCss() {
  readCliConfig();
  const { look, warnings } = loadLook(home, [packagedThemes]);
  for (const warning of warnings) console.error(`! ${warning}`);
  if (!look) return console.error(t("cli.css.disabled"));
  const result = buildCss(look);
  for (const warning of result.warnings) console.error(`! ${warning}`);
  process.stdout.write(result.css || `${t("cli.css.empty")}\n`);
  console.error(t("cli.css.material", { material: look.glass.material }));
}

function pet(state: string | undefined) {
  if (state !== "on" && state !== "off") throw new Error(t("cli.usage.pet"));
  const config = readCliConfig();
  config.pet = { ...(config.pet ?? {}), enabled: state === "on" };
  writeConfig(config);
  if (state === "off") return console.log(t("cli.pet.off"));
  console.log(t("cli.pet.on"));
  if (config.enabled === false) console.log(t("cli.pet.canvasOff"));
  if (!existsSync(join(paths.runtime(home), "pets"))) console.log(t("cli.pet.noRuntimeAssets"));
}

async function main() {
  const argv = process.argv.slice(2);
  applyInitialLanguage(argv);
  const { command, positional, flags } = parseArgs(argv);
  const zcode = typeof flags.zcode === "string" ? flags.zcode : undefined;
  switch (command) {
    case "status":
      return status(zcode);
    case "apply":
      return apply(zcode);
    case "restore":
      return restore(zcode, flags.purge === true);
    case "themes":
      return themes();
    case "use":
      return use(positional[0]);
    case "set":
      return set(positional[0], positional.slice(1).join(" ") || undefined);
    case "unset":
      return set(positional[0], undefined, true);
    case "new":
      return newTheme(positional[0]);
    case "wallpaper":
      if (positional[0] !== "import") throw new Error(t("cli.usage.wallpaperImport"));
      return importWallpaperCommand(positional[1], flags.preview === true);
    case "css":
      return printCss();
    case "open":
      return openCanvasHome();
    case "pet":
      return pet(positional[0]);
    case "__swap":
      return runPendingSwap(positional[0]!, positional[1]!);
    case undefined:
    case "help":
    case "-h":
      return console.log(helpText());
    default:
      console.error(`${t("cli.error.unknownCommand", { command })}\n`);
      console.log(helpText());
      process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  const e = error as NodeJS.ErrnoException;
  if (e.code === "EPERM" || e.code === "EACCES" || e.code === "EROFS") {
    console.error(`✗ ${t("cli.error.permissionDenied", { path: e.path ?? "" })}\n${permissionTip()}`);
  } else console.error(`✗ ${e.message ?? String(error)}`);
  process.exitCode = 1;
});

