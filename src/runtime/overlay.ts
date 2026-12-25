import type { PanelData, PanelInput } from "./panel.ts";
import { overlayStyle } from "./overlay-style.ts";
import { mountStudio, studioMarkup } from "./overlay-studio.ts";
import { createRegionHighlight, diagnose, petPlacementNote, displayNumber, formatKnob, fromSlider, inputKey, isTransparency, knobLabel, knobRangeText, knobs, knobValue, parseKnobInput, regionOf, SLIDER_SPAN, stepKnob, toSlider, trackFraction, type Knob, type Size } from "./overlay-preview.ts";
import { GLASS_REGIONS, type GlassRegion } from "../shared/glass.ts";
import { localizeDom, tIn, type Lang, type MessageKey } from "../shared/i18n.ts";
import type { StartupAnimation, WallpaperFit } from "../shared/look.ts";
import { extractColors, generatePalette, PALETTE_VARIANTS, type PaletteVariant } from "../shared/palette.ts";
import { PET_SCALE, resolvePet } from "../shared/pet.ts";
import { decorIsEmpty, type ResolvedDecor, type TextureLevel } from "../shared/decor.ts";

export interface OverlayApi {
  get(): Promise<PanelData>;
  apply(input: PanelInput): Promise<unknown>;
  selectWallpaper(id: string): Promise<unknown>;
  pickWallpaper(): Promise<{ canceled: boolean }>;
  /** `{ name }` saves the look as a new theme, `{}` into the active user theme. */
  saveTheme(request: { name?: string }): Promise<unknown>;
  preview(input: PanelInput): Promise<void>;
  clearPreview(): void;
  /** Outline the host surfaces of a glass region while its controls are in use; null removes it. */
  highlight(region: GlassRegion | null): void;
  log(message: string): void;
}

const PREF_KEY = "zcode-canvas:entry:v1";
type Preferences = { hidden: boolean; side: "left" | "right"; y: number | null; seen: boolean; advanced: boolean };
const defaults = (): Preferences => ({ hidden: false, side: "right", y: null, seen: false, advanced: false });
const VARIANT_KEYS = {
  natural: "panel.variant.natural", vivid: "panel.variant.vivid", soft: "panel.variant.soft",
  oled: "panel.variant.oled", contrast: "panel.variant.contrast",
} as const satisfies Record<PaletteVariant, MessageKey>;
const STARTUP_KEYS = {
  pop: "panel.startup.pop", fade: "panel.startup.fade", rail: "panel.startup.rail", none: "panel.startup.none",
} as const satisfies Record<StartupAnimation, MessageKey>;
const TEXTURE_KEYS = { off: "panel.texture.off", light: "panel.texture.light", full: "panel.texture.full" } as const satisfies Record<"off" | TextureLevel, MessageKey>;
const REGION_KNOBS = { frame: "frameTransparency", main: "mainTransparency", card: "cardTransparency", input: "inputTransparency" } as const;
const REGION_BLUR_KNOBS = { main: "mainBlur", card: "cardBlur", input: "inputBlur" } as const;
/** Longest side of the downscaled copy colors are read from. */
const SAMPLE_SIZE = 96;
const paletteIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.5-3.3 1.5 1.5 0 0 1 1.1-2.5H18A3 3 0 0 0 21 12a9 9 0 0 0-9-9Z"/><circle cx="7.5" cy="10" r=".8"/><circle cx="11" cy="6.8" r=".8"/><circle cx="15.5" cy="8" r=".8"/></svg>';

function pickerColor(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const color = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(color)) return color.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(color)) return `#${[...color.slice(1)].map((digit) => digit + digit).join("").toLowerCase()}`;
  const rgb = /^rgb\(([^)]+)\)$/i.exec(color);
  if (!rgb) return null;
  const channels = rgb[1]?.split(/[\s,]+/).filter(Boolean) ?? [];
  if (channels.length !== 3 || channels.some((channel) => !/^\d{1,3}(?:\.\d+)?$/.test(channel))) return null;
  const values = channels.map(Number);
  if (values.some((channel) => channel < 0 || channel > 255)) return null;
  return `#${values.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;
}

type DecorControls = Record<string,
  Pick<HTMLButtonElement, "dataset" | "setAttribute" | "disabled">[] | Pick<HTMLSelectElement, "value" | "disabled">>;

/** Two choices always use buttons, even when the values are style or emblem names. */
export function syncDecorControls(controls: DecorControls, decor: ResolvedDecor, off: boolean): void {
  const sync = (name: string, value: string, unusable = false) => {
    const control = controls[name];
    if (!control) return;
    const disabled = off || unusable;
    if (Array.isArray(control)) {
      for (const button of control) {
        button.setAttribute("aria-pressed", String(button.dataset.value === value));
        button.disabled = disabled;
      }
    } else {
      control.value = value;
      control.disabled = disabled;
    }
  };
  const toggle = (name: string, on: boolean, unusable = false) => sync(name, on ? "on" : "off", unusable);
  sync("texture", decor.texture?.level ?? "off");
  toggle("textureSidebar", !!decor.texture?.sidebar, !decor.texture);
  toggle("watermark", !!decor.watermark?.enabled);
  sync("watermarkStyle", decor.watermark?.style ?? "", !decor.watermark?.enabled);
  sync("watermarkEmblem", decor.watermark?.emblemName ?? "", !decor.watermark?.enabled);
  toggle("buttonTexture", !!decor.buttons?.texture);
  toggle("buttonMotion", !!decor.buttons?.motion);
  toggle("cardLine", !!decor.cardLine);
  toggle("corners", !!decor.corners);
  toggle("mark", !!decor.mark);
}

/** Isolated, owned DOM only. No global bridge, host selectors, polling, or notification observer. */
export function mountOverlay(api: OverlayApi): { open(): void; refresh(): void } {
  const host = document.createElement("zcode-canvas-overlay");
  host.style.cssText = "all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483000;";
  const root = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = overlayStyle + ".entry,.panel,.menu{pointer-events:auto}";
  root.append(style);
  const shell = document.createElement("div");
  shell.className = "canvas-shell";
  // This template is constant. User filenames, theme names and errors only ever use textContent.
  shell.innerHTML = `
    <button class="entry" aria-label="Appearance · themes and wallpapers" data-i18n-aria-label="panel.entry.label" aria-expanded="false" aria-controls="panel">${paletteIcon}<span class="entry-intro" data-i18n="panel.entry.intro">Appearance</span></button>
    <section id="panel" class="panel" role="dialog" aria-label="Appearance" data-i18n-aria-label="panel.title" hidden>
      <header><div class="brand">${paletteIcon}</div><div><h1 data-i18n="panel.title">Appearance</h1><div class="sub">CANVAS</div></div><div class="spacer"></div>
        <span class="mode-switch" role="group" aria-label="Canvas master switch" data-i18n-aria-label="panel.master.label" title="Turning it off restores ZCode's own look; all settings are kept" data-i18n-title="panel.master.title"><button id="canvas-off" type="button" data-i18n="panel.off">Off</button><button id="canvas-on" type="button" data-i18n="panel.on">On</button></span>
        <button class="icon" id="options" aria-label="More options" data-i18n-aria-label="panel.menu.label" aria-haspopup="true">···</button>
        <button class="icon" id="close" aria-label="Close appearance panel" data-i18n-aria-label="panel.close.label"><svg viewBox="0 0 24 24"><path d="m7 7 10 10M17 7 7 17"/></svg></button></header>
      <div class="content">
        <div class="label"><span data-i18n="panel.themes.title">Themes</span><span id="theme-custom" class="custom-tag" data-i18n="panel.custom" hidden>Customized</span><span class="spacer"></span><small data-i18n="panel.themes.note">Independent palettes, switch freely</small></div><div class="themes" id="themes"></div>
        <div class="label wallpaper-heading"><span data-i18n="panel.wallpapers.title">My wallpapers</span><small id="count"></small><span class="spacer"></span><button id="pick" class="text-button" data-i18n="panel.wallpapers.add">+ Add image</button></div>
        <div class="library" id="library" aria-label="Wallpaper library" data-i18n-aria-label="panel.wallpapers.library"></div>
        <div class="current"><span id="current"></span><button id="clear" class="text-button" title="Clear the personal wallpaper override and restore the theme's own wallpaper" data-i18n-title="panel.wallpapers.clear.title" data-i18n="panel.wallpapers.clear">Restore theme wallpaper</button></div>
        <div class="palette">
          <div class="label"><span data-i18n="panel.palette.title">Smart palette</span><span id="palette-on" class="custom-tag" data-i18n="panel.palette.active" hidden>In use</span><span class="spacer"></span><button id="palette-clear" class="text-button" title="Remove the personal smart palette and restore the theme's own colors" data-i18n-title="panel.palette.clear.title" data-i18n="panel.palette.clear" hidden>Restore theme colors</button></div>
          <div class="seeds" id="seeds" role="group" aria-label="Seed colors" data-i18n-aria-label="panel.palette.seeds"></div>
          <div class="variants" id="variants" role="group" aria-label="Palette styles" data-i18n-aria-label="panel.palette.variants"></div>
          <div id="palette-hint" class="hint palette-hint" role="note" hidden></div>
        </div>
        <div class="tuning"><div class="label compact"><span data-i18n="panel.tuning.title">Common controls</span><span class="spacer"></span><span class="mode-switch" role="group" aria-label="Number of controls" data-i18n-aria-label="panel.tuning.amount"><button id="mode-simple" type="button" data-i18n="panel.mode.simple">Simple</button><button id="mode-advanced" type="button" data-i18n="panel.mode.advanced">Advanced</button></span></div><div id="primary-knobs"></div><div id="primary-hint" class="hint notice" role="note" hidden></div>
          <div id="overlay-notice" class="overlay-notice" hidden><span data-i18n="panel.overlay.notice">An old overlay is active</span> <button id="clear-overlay" class="text-button" data-i18n="panel.overlay.clear">Clear overlay</button></div>
          <details id="theme-details" class="advanced"><summary><span data-i18n="panel.themeDetails">Theme details</span><span id="theme-detail-custom" class="custom-tag" data-i18n="panel.custom" hidden>Customized</span></summary><div id="theme-knobs"></div>
            <label class="select-row"><span data-i18n="panel.accent">Accent color</span><span class="spacer"></span><small id="accent-current" class="accent-current"></small><input type="color" id="accent" aria-label="Accent color" data-i18n-aria-label="panel.accent"></label>
            <label class="select-row" id="material-row"><span data-i18n="panel.material">Native material</span><select id="material" aria-label="Native material" data-i18n-aria-label="panel.material"><option value="none" data-i18n="panel.material.none">None</option><option value="acrylic" data-i18n="panel.material.acrylic">Acrylic</option><option value="mica" data-i18n="panel.material.mica">Mica</option><option value="tabbed" data-i18n="panel.material.tabbed">Tabbed mica</option></select></label>
            <div id="material-hint" class="hint" role="note" hidden></div>
            <label class="select-row" id="tier-row" hidden><span data-i18n="panel.darkTier">Dark tier</span><select id="dark-tier" aria-label="Dark tier" data-i18n-aria-label="panel.darkTier"></select></label>
            <label class="select-row" id="startup-row" title="The startup screen plays when ZCode starts" data-i18n-title="panel.startup.title"><span data-i18n="panel.startup">Startup screen</span><select id="startup-animation" aria-label="Startup screen" data-i18n-aria-label="panel.startup"></select></label>
            <button id="reset-theme" class="text-button" title="Restore the theme's default look, keeping the current wallpaper" data-i18n-title="panel.resetTheme.title" data-i18n="panel.resetTheme">Reset theme defaults</button>
          </details>
          <details id="decor-details" class="advanced" hidden><summary><span data-i18n="panel.decor.title">Theme decor</span><span id="decor-custom" class="custom-tag" data-i18n="panel.custom" hidden>Customized</span></summary>
            <div id="decor-rows"></div>
            <div id="decor-hint" class="hint" role="note" hidden></div>
          </details>
          <details id="region-details" class="advanced"><summary><span data-i18n="panel.regions.title">Per-region glass</span><span id="region-custom" class="custom-tag" data-i18n="panel.custom" hidden>Customized</span></summary>
            <div class="hint" data-i18n="panel.regions.hint">Regions you have not tuned follow "Transparency" and "Interface blur". Menus, dialogs and tooltips always stay opaque.</div>
            <div id="region-knobs"></div>
            <div id="region-hint" class="hint notice" role="note" hidden></div>
            <button id="reset-regions" class="text-button" title="Remove all per-region settings and follow the global transparency and blur" data-i18n-title="panel.regions.reset.title" data-i18n="panel.regions.reset">Follow global</button>
          </details>
          <details id="wallpaper-details" class="advanced"><summary><span data-i18n="panel.wallpaperDetails">Wallpaper details</span><span id="wallpaper-custom" class="custom-tag" data-i18n="panel.custom" hidden>Customized</span></summary><div id="wallpaper-knobs"></div>
            <label class="select-row"><span data-i18n="panel.fit">Fit</span><select id="fit" aria-label="Fit" data-i18n-aria-label="panel.fit"><option value="cover" data-i18n="panel.fit.cover">Cover</option><option value="contain" data-i18n="panel.fit.contain">Contain</option><option value="fill" data-i18n="panel.fit.fill">Stretch</option><option value="center" data-i18n="panel.fit.center">Center</option><option value="tile" data-i18n="panel.fit.tile">Tile</option></select></label>
            <div id="wallpaper-hint" class="hint" role="note"></div>
            <button id="center-position" class="text-button" title="Restore horizontal and vertical position to 50%" data-i18n-title="panel.position.center.title" data-i18n="panel.position.center">Center image</button>
            <button id="reset-tuning" class="text-button" data-i18n="panel.wallpaper.reset">Reset wallpaper tuning</button>
          </details>
        </div>
        <div class="pet-settings">
          <div class="label"><span data-i18n="panel.pet.title">Desktop pet</span><span class="spacer"></span><small data-i18n="panel.pet.note">Reacts while the AI thinks, works and waits for you</small><span class="mode-switch" role="group" aria-label="Desktop pet switch" data-i18n-aria-label="panel.pet.switch"><button id="pet-off" type="button" data-i18n="panel.off">Off</button><button id="pet-on" type="button" data-i18n="panel.on">On</button></span></div>
          <div id="pet-rows">
            <label class="select-row"><span data-i18n="panel.pet.scale">Size</span><span class="pet-range"><input type="range" id="pet-scale" min="${PET_SCALE.min}" max="${PET_SCALE.max}" step="${PET_SCALE.step}" aria-label="Desktop pet size" data-i18n-aria-label="panel.pet.scale.aria"><small id="pet-scale-value"></small></span></label>
            <label class="select-row"><span data-i18n="panel.pet.sound">Sound</span><select id="pet-sound" aria-label="Desktop pet sound" data-i18n-aria-label="panel.pet.sound.aria"><option value="duck" data-i18n="panel.pet.sound.duck">Rubber duck</option><option value="fx1" data-i18n="panel.pet.sound.fx1">Sound 1</option></select></label>
            <label class="select-row"><span data-i18n="panel.pet.volume">Volume</span><span class="pet-range"><input type="range" id="pet-volume" min="0" max="1" step="0.05" aria-label="Desktop pet volume" data-i18n-aria-label="panel.pet.volume.aria"><small id="pet-volume-value"></small></span></label>
            <div class="select-row"><span data-i18n="panel.pet.bubble">Speech</span><span class="mode-switch" role="group" aria-label="Desktop pet speech bubbles" data-i18n-aria-label="panel.pet.bubble.aria"><button id="pet-quiet" type="button" data-i18n="panel.off">Off</button><button id="pet-talk" type="button" data-i18n="panel.on">On</button></span></div>
            <div class="select-row"><span data-i18n="panel.pet.tps">Speed readout</span><span class="mode-switch" role="group" aria-label="Desktop pet speed readout" data-i18n-aria-label="panel.pet.tps.aria"><button id="pet-tps-off" type="button" data-i18n="panel.off">Off</button><button id="pet-tps-on" type="button" data-i18n="panel.on">On</button></span></div>
            <div class="select-row"><span data-i18n="panel.pet.desktop">Desktop mode</span><span class="mode-switch" role="group" aria-label="Desktop pet desktop mode" data-i18n-aria-label="panel.pet.desktop.aria"><button id="pet-window" type="button" data-i18n="panel.off">Off</button><button id="pet-desktop" type="button" data-i18n="panel.on">On</button></span></div>
            <div id="pet-hint" class="hint"></div>
          </div>
        </div>
      </div>
      ${studioMarkup()}
      <footer><span class="dot"></span><span id="status" role="status" aria-live="polite" data-i18n="panel.status.ready">Ready · all windows in sync</span><kbd>Esc</kbd></footer>
    </section>
    <div class="menu" id="menu" role="menu" hidden></div>`;
  root.append(shell);
  document.documentElement.append(host);
  const $ = <T extends HTMLElement = HTMLElement>(id: string): T => root.getElementById(id) as T;
  const entry = root.querySelector<HTMLButtonElement>(".entry")!;
  const panel = $("panel");
  const menu = $("menu");
  let prefs = defaults();
  let data: PanelData | undefined;
  const lang = (): Lang => data?.language ?? "en";
  const tr = (key: MessageKey, params?: Record<string, string | number>): string => tIn(lang(), key, params);
  const variantLabel = (variant: PaletteVariant): string => tr(VARIANT_KEYS[variant]);
  const startupLabel = (animation: StartupAnimation): string => tr(STARTUP_KEYS[animation]);
  const textureLabel = (level: "off" | TextureLevel): string => tr(TEXTURE_KEYS[level]);
  const shortcut = navigator.platform.toLowerCase().includes("mac") ? "⌘⌥⇧O" : "Ctrl+Alt+Shift+O";
  let currentLang: Lang | null = null;
  let previousFocus: HTMLElement | null = null;
  let busy = false;
  let revision = 0;
  let draggingSlider = false;
  let pending: PanelInput = {};
  let activeSlider: HTMLInputElement | null = null;
  let entryDrag: { x: number; y: number; moved: boolean } | null = null;
  let suppressClick = false;
  let librarySignature = "";
  const frozen = new Map<string, string>();
  let transient = "";
  const values = {} as Record<Knob, number>;
  /** Natural image sizes by URL; null = unmeasurable (e.g. an SVG without intrinsic size). */
  const imageSizes = new Map<string, Size | null>();
  /** Smart Palette state: seeds read from the painted wallpaper, which URL they came from, the pick. */
  let seeds: string[] = [];
  let average: string | null = null;
  let sampledUrl: string | null | undefined;
  let sampleTicket = 0;
  let sampleFailed = false;
  let selectedSeed: string | null = null;
  let paletteSignature = "";
  const report = (error: unknown) => {
    api.log(String(error));
    $("status").textContent = tr("panel.status.failed");
  };
  const safe = (action: () => void | Promise<unknown>) => () => {
    try { Promise.resolve(action()).catch(report); } catch (error) { report(error); }
  };
  const highlight = createRegionHighlight((region) => {
    try { api.highlight(region); } catch (error) { api.log(`highlight: ${String(error)}`); }
  });
  function listen(target: EventTarget, name: string, action: (event: Event) => void | Promise<unknown>) {
    target.addEventListener(name, (event) => safe(() => action(event))());
  }
  function readPreferences() {
    try {
      const saved = JSON.parse(localStorage.getItem(PREF_KEY) ?? "null");
      prefs = saved ? { hidden: saved.hidden === true, side: saved.side === "left" ? "left" : "right",
        y: typeof saved.y === "number" && Number.isFinite(saved.y) ? Math.min(1, Math.max(0, saved.y)) : null, seen: saved.seen === true,
        advanced: saved.advanced === true } : defaults();
    } catch { prefs = defaults(); }
  }
  function savePreferences() {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (error) { api.log(`entry preferences: ${String(error)}`); }
  }
  function position() {
    const y = Math.max(44, Math.min(innerHeight - 84, prefs.y === null ? innerHeight - 260 : prefs.y * innerHeight));
    entry.style.top = `${y}px`;
    entry.style.bottom = "auto";
    entry.style.left = prefs.side === "left" ? "10px" : "auto";
    entry.style.right = prefs.side === "right" ? "10px" : "auto";
    entry.dataset.side = prefs.side;
    entry.hidden = prefs.hidden;
    entry.dataset.intro = String(!prefs.seen);
    if (!panel.hidden) {
      panel.style.maxHeight = `${Math.max(120, innerHeight - 64)}px`;
      const width = Math.min(400, innerWidth - 24);
      const gutter = prefs.hidden ? 16 : entry.offsetWidth + 20;
      const left = prefs.side === "right" ? innerWidth - width - gutter : gutter;
      panel.style.left = `${Math.max(12, Math.min(innerWidth - width - 12, left))}px`;
      panel.style.top = `${Math.max(32, Math.min(y + 40 - panel.offsetHeight, innerHeight - panel.offsetHeight - 32))}px`;
      panel.style.transformOrigin = `${prefs.side === "right" ? "right" : "left"} bottom`;
    }
  }
  function dismiss(restoreFocus: boolean) {
    if (panel.hidden && menu.hidden) return;
    if (Object.keys(pending).length) safe(commitPending)();
    highlight.clear();
    panel.hidden = true;
    menu.hidden = true;
    entry.setAttribute("aria-expanded", "false");
    if (restoreFocus && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  }
  async function refresh() {
    if (panel.hidden || busy || draggingSlider) return;
    const request = ++revision;
    const next = await api.get();
    if (request !== revision || busy || draggingSlider) return;
    data = next;
    render();
  }
  async function open() {
    if (!panel.hidden) return;
    if (document.activeElement instanceof HTMLElement && document.activeElement !== host) previousFocus = document.activeElement;
    panel.hidden = false;
    menu.hidden = true;
    entry.setAttribute("aria-expanded", "true");
    prefs.seen = true;
    savePreferences();
    position();
    $("close").focus({ preventScroll: true });
    await refresh();
    root.querySelector<HTMLElement>(".tile[aria-pressed=true]")?.scrollIntoView({ block: "nearest" });
  }
  function setBusy(value: boolean) {
    busy = value;
    panel.setAttribute("aria-busy", String(value));
    for (const control of root.querySelectorAll<HTMLButtonElement | HTMLInputElement | HTMLSelectElement>(".content button,.content input,.content select,.studio button,.studio input")) control.disabled = value;
  }
  async function mutate(action: () => Promise<unknown>, message: string | ((data: PanelData) => string)) {
    if (busy) return;
    ++revision;
    setBusy(true);
    $("status").textContent = tr("panel.status.applying");
    let committed = false;
    try {
      const result = await action();
      committed = true;
      data = await api.get();
      transient = result && typeof result === "object" && "canceled" in result && result.canceled ? tr("panel.status.canceled")
        : typeof message === "function" ? message(data) : message;
    } catch (error) {
      transient = committed ? tr("panel.status.appliedStale") : tr("panel.status.failedRevert");
      api.log(String(error));
      try { data = await api.get(); } catch (readError) { api.log(String(readError)); }
    } finally {
      api.clearPreview();
      setBusy(false);
      if (data) render();
      $("status").textContent = transient;
    }
  }
  async function commitPending(message = tr("panel.status.applied")) {
    const patch = pending;
    pending = {};
    draggingSlider = false;
    activeSlider = null;
    if (Object.keys(patch).length) await mutate(() => api.apply(patch), message);
  }
  function mode() { return document.documentElement.classList.contains("dark") ? "dark" : "light"; }
  /** The value the theme gives this control, i.e. what "reset to default" returns to. */
  function defaultOf(key: Knob): number {
    const region = regionOf(key);
    if (data && region) {
      const own = data.regionDefaults[region];
      return isTransparency(key) ? Math.round((1 - own.opacity) * 100) : own.blur;
    }
    return data ? knobValue(data.defaults, data.defaults.wallpaper[mode()], key) : knobs[key].fallback;
  }
  function syncReset(key: Knob) {
    const reset = $<HTMLButtonElement>(`${key}-reset`);
    const fallback = defaultOf(key);
    reset.disabled = busy || $<HTMLInputElement>(key).disabled || Math.abs(values[key] - fallback) < knobs[key].step / 2;
    reset.title = tr("panel.knob.reset.title", { value: formatKnob(key, fallback) });
    $(`${key}-track`).style.setProperty("--default", String(trackFraction(key, fallback)));
    $(`${key}-track`).title = tr("panel.knob.default.title", { value: formatKnob(key, fallback) });
  }
  function updateKnob(key: Knob, value: number) {
    const input = $<HTMLInputElement>(key);
    input.value = String(toSlider(key, value));
    input.style.setProperty("--fill", `${100 * trackFraction(key, value)}%`);
    input.setAttribute("aria-valuetext", formatKnob(key, value));
    $(`${key}-value`).textContent = formatKnob(key, value);
    values[key] = value;
    syncReset(key);
  }
  /** Preview one control's new value; the caller commits it (release, Enter, keyboard step). */
  function stage(key: Knob, value: number) {
    if (isTransparency(key)) (pending as Record<string, unknown>)[inputKey(key)] = Number((1 - value / 100).toFixed(4));
    else if (key === "positionX" || key === "positionY") {
      pending.positionX = key === "positionX" ? value : values.positionX;
      pending.positionY = key === "positionY" ? value : values.positionY;
    }
    else (pending as Record<string, unknown>)[key] = value;
    updateKnob(key, value);
    const region = regionOf(key);
    if (region) highlight.nudge(region);
    // Regions nobody tuned move with the global controls, on screen as they do in the sheet.
    if (data && (key === "transparency" || key === "glassBlur")) {
      for (const region of GLASS_REGIONS) {
        const follows = data.regionFollows[region];
        if (key === "transparency" && follows.opacity) updateKnob(REGION_KNOBS[region], value);
        if (key === "glassBlur" && region !== "frame" && follows.blur) updateKnob(REGION_BLUR_KNOBS[region], value);
      }
    }
    if (isTransparency(key) || key === "scale" || key === "blur" || key.endsWith("Blur")) updateHints();
    if (data && data.config.enabled !== false) void api.preview({ ...pending }).catch(report);
  }
  function measure(url: string | null | undefined): Size | null {
    if (!url) return null;
    if (imageSizes.has(url)) return imageSizes.get(url)!;
    imageSizes.set(url, null);
    const probe = new Image();
    probe.decoding = "async";
    probe.onload = () => {
      imageSizes.set(url, probe.naturalWidth > 0 && probe.naturalHeight > 0 ? { width: probe.naturalWidth, height: probe.naturalHeight } : null);
      probe.removeAttribute("src");
      safe(updateHints)();
    };
    probe.onerror = () => probe.removeAttribute("src");
    probe.src = url;
    return null;
  }
  /** Disable controls that cannot work right now and say why, right next to them. */
  function updateHints() {
    if (!data || busy) return;
    const off = data.config.enabled === false;
    const wallpaper = data.effective.wallpaper[mode()];
    const { disabled, hints } = diagnose({
      wallpaper, transparency: values.transparency, fit: $<HTMLSelectElement>("fit").value as WallpaperFit,
      regions: { frame: values.frameTransparency, main: values.mainTransparency, card: values.cardTransparency, input: values.inputTransparency },
      scale: values.scale, blur: values.blur, image: measure(data.imageUrl?.[mode()]),
      viewport: { width: innerWidth, height: innerHeight },
    }, lang());
    for (const key of Object.keys(knobs) as Knob[]) {
      const reason = disabled[key];
      $<HTMLInputElement>(key).disabled = off || reason !== undefined;
      $<HTMLButtonElement>(`${key}-value`).disabled = off || reason !== undefined;
      $(`${key}-row`).title = reason ?? "";
      syncReset(key);
    }
    const show = (id: string, text: string | null) => { $(id).textContent = text ?? ""; $(id).hidden = !text; };
    show("primary-hint", hints.primary);
    show("region-hint", hints.region);
    show("material-hint", data.platform === "win32" ? hints.material : null);
    show("wallpaper-hint", hints.wallpaper ?? tr("panel.position.hint"));
  }
  for (const key of Object.keys(knobs) as Knob[]) {
    const spec = knobs[key];
    const curved = "curve" in spec;
    const row = document.createElement("div");
    row.className = "knob"; row.id = `${key}-row`;
    const label = document.createElement("label");
    label.id = `${key}-label`;
    label.textContent = knobLabel(key, lang()); label.htmlFor = key;
    const track = document.createElement("span"); track.className = "track"; track.id = `${key}-track`;
    const input = document.createElement("input");
    input.type = "range"; input.id = key;
    input.min = curved ? "0" : String(spec.min); input.max = curved ? String(SLIDER_SPAN) : String(spec.max); input.step = curved ? "1" : String(spec.step);
    input.setAttribute("aria-label", knobLabel(key, lang()));
    track.append(input);
    const cell = document.createElement("span"); cell.className = "value-cell";
    const valueButton = document.createElement("button");
    valueButton.type = "button"; valueButton.className = "value"; valueButton.id = `${key}-value`;
    valueButton.setAttribute("aria-label", tIn(lang(), "panel.knob.value.aria", { label: knobLabel(key, lang()) }));
    valueButton.title = tr("panel.knob.value.title");
    const editor = document.createElement("input");
    editor.className = "value-edit"; editor.id = `${key}-edit`; editor.hidden = true; editor.inputMode = "decimal"; editor.autocomplete = "off";
    editor.setAttribute("aria-label", tIn(lang(), "panel.knob.edit.aria", { label: knobLabel(key, lang()), range: knobRangeText(key) }));
    cell.append(valueButton, editor);
    const reset = document.createElement("button");
    reset.type = "button"; reset.className = "knob-reset"; reset.id = `${key}-reset`; reset.textContent = "↺"; reset.disabled = true;
    reset.setAttribute("aria-label", tIn(lang(), "panel.knob.reset.aria", { label: knobLabel(key, lang()) }));
    row.append(label, track, cell, reset);
    $(`${spec.group}-knobs`).append(row);
    listen(valueButton, "click", () => {
      editor.value = String(displayNumber(key, values[key]));
      valueButton.hidden = true; editor.hidden = false;
      editor.focus(); editor.select();
    });
    const finishEdit = async (commit: boolean, refocus: boolean) => {
      if (editor.hidden) return;
      editor.hidden = true; valueButton.hidden = false;
      if (refocus) valueButton.focus({ preventScroll: true });
      if (!commit) return;
      const parsed = parseKnobInput(key, editor.value);
      if (!parsed) { $("status").textContent = tr("panel.knob.edit.invalid", { range: knobRangeText(key) }); return; }
      if (Math.abs(parsed.value - values[key]) < spec.step / 2) return;
      stage(key, parsed.value);
      await commitPending(parsed.clamped ? tr("panel.knob.clamped", { range: knobRangeText(key) }) : undefined);
    };
    listen(editor, "keydown", (event) => {
      const e = event as KeyboardEvent;
      if (e.key !== "Enter" && e.key !== "Escape") return;
      // Escape cancels the edit only; it must not also close the panel.
      e.preventDefault(); e.stopPropagation();
      return finishEdit(e.key === "Enter", true);
    });
    listen(editor, "blur", () => finishEdit(true, false));
    listen(reset, "click", () => mutate(() => api.apply({ unset: [inputKey(key)] }), tr("panel.knob.reset.done", { label: knobLabel(key, lang()) })));
    listen(input, "pointerdown", (event) => {
      draggingSlider = true; activeSlider = input;
      input.setPointerCapture((event as PointerEvent).pointerId);
    });
    listen(input, "input", () => {
      activeSlider = input;
      stage(key, fromSlider(key, Number(input.value)));
    });
    // Curved tracks step in the value's own unit, not in track positions.
    if (curved) listen(input, "keydown", (event) => {
      const e = event as KeyboardEvent;
      const direction = ({ ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1 } as Record<string, number>)[e.key];
      const next = e.key === "Home" ? spec.min : e.key === "End" ? spec.max
        : direction ? stepKnob(key, values[key], direction, e.shiftKey || e.key.startsWith("Page")) : null;
      if (next === null) return;
      e.preventDefault();
      stage(key, next);
      return commitPending();
    });
    listen(input, "change", () => commitPending());
    listen(input, "pointerup", () => { draggingSlider = false; return commitPending(); });
    listen(input, "pointercancel", () => { draggingSlider = false; return commitPending(); });
    listen(input, "blur", () => { if (activeSlider === input) return commitPending(); });
    const region = regionOf(key);
    if (region) {
      listen(row, "pointerenter", () => highlight.hover(region, true));
      listen(row, "pointerleave", () => highlight.hover(region, false));
      // Only keyboard focus: a slider clicked with the mouse keeps focus after the pointer has left.
      listen(row, "focusin", (event) => highlight.focus(region, (event.target as Element).matches(":focus-visible")));
      listen(row, "focusout", () => highlight.focus(region, false));
      listen(input, "pointerdown", () => highlight.press(region));
      // A captured pointer sends no pointerleave until it moves again, so a release outside the row
      // ends the hover here.
      listen(input, "pointerup", (event) => {
        const { clientX: x, clientY: y } = event as PointerEvent;
        const box = row.getBoundingClientRect();
        if (x < box.left || x > box.right || y < box.top || y > box.bottom) highlight.hover(region, false);
        highlight.release();
      });
      listen(input, "pointercancel", () => { highlight.hover(region, false); highlight.release(); });
    }
  }
  /** Re-applies the knob labels and accessible names after a language switch. */
  function refreshKnobText() {
    for (const key of Object.keys(knobs) as Knob[]) {
      const name = knobLabel(key, lang());
      $(`${key}-label`).textContent = name;
      $(key).setAttribute("aria-label", name);
      $<HTMLButtonElement>(`${key}-value`).setAttribute("aria-label", tIn(lang(), "panel.knob.value.aria", { label: name }));
      $<HTMLButtonElement>(`${key}-value`).title = tr("panel.knob.value.title");
      $<HTMLInputElement>(`${key}-edit`).setAttribute("aria-label", tIn(lang(), "panel.knob.edit.aria", { label: name, range: knobRangeText(key) }));
      $<HTMLButtonElement>(`${key}-reset`).setAttribute("aria-label", tIn(lang(), "panel.knob.reset.aria", { label: name }));
    }
  }
  /** Read seed colors from a small copy of the painted wallpaper; a stale answer is dropped. */
  function sampleWallpaper(url: string | null) {
    const ticket = ++sampleTicket;
    seeds = []; average = null; sampleFailed = false;
    if (!url) { renderPalette(); return; }
    const image = new Image();
    image.decoding = "async";
    image.onload = () => safe(() => {
      if (ticket !== sampleTicket) return;
      try {
        const width = image.naturalWidth || SAMPLE_SIZE, height = image.naturalHeight || SAMPLE_SIZE;
        const k = Math.min(1, SAMPLE_SIZE / Math.max(width, height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(width * k)); canvas.height = Math.max(1, Math.round(height * k));
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("sample canvas unavailable");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const found = extractColors(context.getImageData(0, 0, canvas.width, canvas.height).data);
        seeds = found?.seeds ?? []; average = found?.average ?? null; sampleFailed = !found;
      } catch (error) {
        sampleFailed = true;
        api.log(`palette sample: ${String(error)}`);
      } finally {
        image.removeAttribute("src");
      }
      renderPalette();
    })();
    image.onerror = () => { if (ticket !== sampleTicket) return; sampleFailed = true; image.removeAttribute("src"); safe(renderPalette)(); };
    image.src = url;
  }
  function palettePayload(variant: PaletteVariant): PanelInput["palette"] {
    return { seed: selectedSeed, variant, ...(average ? { backdrop: average } : {}) };
  }
  function renderPalette() {
    if (!data) return;
    const own = data.config.palette ?? null;
    const off = data.config.enabled === false;
    if (!selectedSeed || (!seeds.includes(selectedSeed) && selectedSeed !== own?.seed && selectedSeed !== $<HTMLInputElement>("seed-custom")?.value))
      selectedSeed = own?.seed ?? seeds[0] ?? null;
    const shown = selectedSeed && !seeds.includes(selectedSeed) ? [selectedSeed, ...seeds] : seeds;
    const current = mode();
    const signature = JSON.stringify([shown, selectedSeed, own, current, off, lang()]);
    if (signature !== paletteSignature) {
      paletteSignature = signature;
      const seedRow = $("seeds");
      seedRow.replaceChildren();
      for (const seed of shown) {
        const button = document.createElement("button");
        button.type = "button"; button.className = "seed"; button.style.background = seed;
        button.title = seed.toUpperCase(); button.setAttribute("aria-label", tIn(lang(), "panel.palette.seed.aria", { seed: seed.toUpperCase() }));
        button.setAttribute("aria-pressed", String(seed === selectedSeed)); button.disabled = off;
        listen(button, "click", () => pickSeed(seed));
        seedRow.append(button);
      }
      const custom = document.createElement("input");
      custom.type = "color"; custom.id = "seed-custom"; custom.className = "seed-custom";
      custom.title = tr("panel.palette.seed.custom"); custom.setAttribute("aria-label", tr("panel.palette.seed.custom")); custom.disabled = off;
      custom.value = selectedSeed ?? "#8b7cf5";
      listen(custom, "change", () => pickSeed(custom.value.toLowerCase()));
      seedRow.append(custom);
      const variantRow = $("variants");
      variantRow.replaceChildren();
      for (const variant of PALETTE_VARIANTS) {
        const colors = selectedSeed ? generatePalette({ seed: selectedSeed, variant })?.colors[current] : undefined;
        const button = document.createElement("button");
        button.type = "button"; button.className = "variant"; button.dataset.variant = variant;
        button.setAttribute("aria-pressed", String(!!own && own.seed === selectedSeed && (own.variant ?? "natural") === variant));
        button.setAttribute("aria-label", tIn(lang(), "panel.palette.variant.aria", { name: variantLabel(variant) }));
        button.disabled = off || !colors;
        const chip = document.createElement("span"); chip.className = "chip";
        const card = document.createElement("i");
        const dot = document.createElement("b");
        if (colors) {
          chip.style.background = colors.background ?? ""; chip.style.borderColor = colors.border ?? "";
          card.style.background = colors.card ?? ""; dot.style.background = colors.brand ?? "";
        }
        chip.append(card, dot);
        const name = document.createElement("span"); name.className = "variant-name"; name.textContent = variantLabel(variant);
        button.append(chip, name);
        const previewVariant = () => { if (!busy && selectedSeed && !off) void api.preview({ palette: palettePayload(variant) }).catch(report); };
        const endPreview = () => { if (!busy) api.clearPreview(); };
        listen(button, "pointerenter", previewVariant); listen(button, "focus", previewVariant);
        listen(button, "pointerleave", endPreview); listen(button, "blur", endPreview);
        listen(button, "click", () => mutate(() => api.apply({ palette: palettePayload(variant) }), tr("panel.palette.applied", { name: variantLabel(variant) })));
        variantRow.append(button);
      }
    }
    $("palette-on").hidden = !own;
    $<HTMLButtonElement>("palette-clear").hidden = !own;
    $<HTMLButtonElement>("palette-clear").disabled = off;
    const readability = data.effective.palette?.readability[current];
    const wallpaper = data.effective.wallpaper[current];
    const note = readability && !readability.ok
      ? tr("panel.palette.hint.contrast", { contrast: readability.contrast.toFixed(1) })
      : own && seeds.length && !seeds.includes(own.seed) && wallpaper ? tr("panel.palette.hint.changed")
      : sampleFailed ? tr("panel.palette.hint.unreadable")
      : !wallpaper ? tr("panel.palette.hint.noWallpaper")
      : null;
    $("palette-hint").textContent = note ?? "";
    $("palette-hint").hidden = !note;
  }
  function pickSeed(seed: string) {
    selectedSeed = seed;
    renderPalette();
    const own = data?.config.palette;
    // With a palette in use, a new seed recolors right away in the same style.
    if (own) return mutate(() => api.apply({ palette: palettePayload(own.variant ?? "natural") }), tr("panel.palette.seed.updated"));
  }
  function applyMode() {
    panel.dataset.simple = String(!prefs.advanced);
    $("mode-simple").setAttribute("aria-pressed", String(!prefs.advanced));
    $("mode-advanced").setAttribute("aria-pressed", String(prefs.advanced));
  }
  function render() {
    if (!data) return;
    if (data.language !== currentLang) {
      currentLang = data.language;
      localizeDom(root, currentLang);
      // Dynamic lists rebuild only when their signature changes, so clear the ones whose text is
      // localized; startup options carry their language in dataset.lang.
      $("themes").dataset.signature = "";
      librarySignature = "";
      paletteSignature = "";
      delete $("decor-rows").dataset.signature;
      $("dark-tier").dataset.signature = "";
      refreshKnobText();
    }
    entry.title = tr("panel.entry.title", { shortcut });
    applyMode();
    const themes = $("themes");
    const wanted = [{ id: "", name: tr("panel.theme.native"), swatch: { background: "#292c34", accent: "#a2a9b8" } }, ...data.themes];
    // Keep controls and focus stable across global watcher updates.
    if (themes.dataset.signature !== JSON.stringify(wanted)) {
      themes.dataset.signature = JSON.stringify(wanted);
      themes.replaceChildren();
      for (const item of wanted) {
        const button = document.createElement("button"); button.className = "theme"; button.dataset.id = item.id;
        button.title = item.name; button.setAttribute("aria-label", tIn(lang(), "panel.theme.aria", { name: item.name }));
        const swatch = document.createElement("span"); swatch.className = "swatch";
        swatch.style.background = item.swatch.background; swatch.style.setProperty("--swatch-accent", item.swatch.accent);
        const name = document.createElement("span"); name.className = "theme-name"; name.textContent = item.name;
        button.append(swatch, name);
        listen(button, "click", () => mutate(() => api.apply({ theme: item.id || null }), tIn(lang(), "panel.theme.changed", { name: item.name })));
        themes.append(button);
      }
    }
    for (const button of themes.querySelectorAll<HTMLButtonElement>("button")) button.setAttribute("aria-pressed", String(button.dataset.id === (data.config.theme ?? "")));
    const library = $("library");
    const signature = JSON.stringify(data.wallpapers);
    if (librarySignature !== signature) {
      librarySignature = signature;
      library.replaceChildren();
      for (const item of data.wallpapers) {
        const button = document.createElement("button"); button.className = "tile"; button.dataset.id = item.id; button.title = item.name;
        button.setAttribute("aria-label", tIn(lang(), "panel.wallpaper.aria", { name: item.name }));
        const img = document.createElement("img"); img.alt = ""; img.loading = "lazy"; img.decoding = "async"; img.width = 240; img.height = 166;
        if (item.animated && !frozen.has(item.url)) {
          listen(img, "load", () => {
            if (!img.isConnected) return;
            try {
              const canvas = document.createElement("canvas");
              const scale = Math.min(240 / img.naturalWidth, 166 / img.naturalHeight);
              canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
              canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
              const context = canvas.getContext("2d");
              if (!context) throw new Error("thumbnail canvas unavailable");
              context.drawImage(img, 0, 0, canvas.width, canvas.height);
              frozen.set(item.url, canvas.toDataURL("image/png"));
              // Replace, then release the animated image's resource. No animated thumbnails remain.
              img.replaceWith(canvas); img.removeAttribute("src");
            } catch (error) {
              img.removeAttribute("src"); img.remove();
              button.textContent = "GIF";
              api.log(`thumbnail: ${String(error)}`);
            }
          });
        }
        listen(img, "error", () => { img.remove(); const text = document.createElement("span"); text.className = "broken"; text.textContent = tr("panel.wallpaper.broken"); button.append(text); });
        img.src = frozen.get(item.url) ?? item.url;
        button.append(img);
        listen(button, "click", () => mutate(() => api.selectWallpaper(item.id), (next) =>
          next.effective.glass.regions.frame.opacity >= 1 ? tIn(next.language, "panel.wallpaper.selected.opaque")
            : next.config.palette ? tIn(next.language, "panel.wallpaper.selected.palette") : tIn(next.language, "panel.wallpaper.selected")));
        library.append(button);
      }
      if (!data.wallpapers.length) {
        const empty = document.createElement("div"); empty.className = "empty";
        const title = document.createElement("strong"); title.textContent = tr("panel.wallpapers.empty.title");
        empty.append(title, tr("panel.wallpapers.empty.body")); library.append(empty);
      }
    }
    for (const button of library.querySelectorAll<HTMLButtonElement>("button")) button.setAttribute("aria-pressed", String(button.dataset.id === data.wallpaper.id));
    $("count").textContent = tr("panel.wallpapers.count", { count: data.wallpapers.length });
    const current = data.wallpaper.file ?? (data.wallpaper.fromTheme ? tr("panel.wallpaper.fromTheme") : tr("panel.wallpaper.unset"));
    $("current").textContent = current; $("current").title = current;
    $<HTMLButtonElement>("clear").hidden = !data.config.wallpaper;
    const wallpaper = data.effective.wallpaper[mode()];
    for (const key of Object.keys(knobs) as Knob[]) updateKnob(key, knobValue(data.effective, wallpaper, key));
    $<HTMLSelectElement>("fit").value = wallpaper?.fit ?? "cover";
    updateHints();
    $<HTMLSelectElement>("fit").disabled = !wallpaper || data.config.enabled === false;
    $("theme-custom").hidden = !data.overrides?.theme;
    $("theme-detail-custom").hidden = !data.overrides?.theme;
    $("wallpaper-custom").hidden = !data.overrides?.wallpaper;
    const regionsTuned = !!data.config.glass?.regions && Object.keys(data.config.glass.regions).length > 0;
    $("region-custom").hidden = !regionsTuned;
    $<HTMLButtonElement>("reset-regions").disabled = !regionsTuned || data.config.enabled === false;
    $<HTMLButtonElement>("reset-theme").disabled = !data.overrides?.theme || data.config.enabled === false;
    $<HTMLButtonElement>("reset-tuning").disabled = !data.overrides?.wallpaper || data.config.enabled === false;
    $("material-row").hidden = data.platform !== "win32";
    $<HTMLSelectElement>("material").value = data.effective.glass.material;
    $<HTMLSelectElement>("material").disabled = data.config.enabled === false;
    const colors = data.effective.colors[mode()];
    const accent = [colors.primary, colors["--color-primary"], data.effective.accent[mode()],
      getComputedStyle(document.documentElement).getPropertyValue("--color-primary")]
      .map(pickerColor).find((color) => color !== null) ?? null;
    const accentInput = $<HTMLInputElement>("accent");
    accentInput.value = accent ?? "#000000";
    accentInput.classList.toggle("unknown", !accent);
    accentInput.title = accent ? tr("panel.accent.current.title", { color: accent }) : tr("panel.accent.theme.title");
    $("accent-current").textContent = accent ? accent.toUpperCase() : tr("panel.accent.follows");
    accentInput.disabled = data.config.enabled === false;
    $<HTMLButtonElement>("center-position").disabled = !wallpaper || data.config.enabled === false;
    $("overlay-notice").hidden = !wallpaper || wallpaper.dim <= 0;
    $<HTMLButtonElement>("clear-overlay").disabled = data.config.enabled === false;
    $("status").textContent = data.config.enabled === false ? tr("panel.status.disabled") : tr("panel.status.ready");
    $("canvas-on").setAttribute("aria-pressed", String(data.config.enabled !== false));
    $("canvas-off").setAttribute("aria-pressed", String(data.config.enabled === false));
    const painted = data.imageUrl?.[mode()] ?? null;
    if (painted !== sampledUrl) { sampledUrl = painted; sampleWallpaper(painted); }
    else renderPalette();
    studio.render();
    renderDecor();
    renderPet();
    position();
  }
  /** The decor controls of the active theme, by name: the buttons of a switch or the dropdown. */
  let decorControls: DecorControls = {};

  /**
   * The decor controls exist only for what the active theme defines. Rows are built once per theme
   * and only their state is refreshed afterwards, so an open dropdown keeps its focus while the
   * panel re-renders.
   */
  function renderDecor() {
    if (!data) return;
    const panelData = data;
    const defaults = data.defaults.decor;
    const effective = data.effective.decor;
    const off = data.config.enabled === false;
    const rows = $("decor-rows");
    if (rows.dataset.signature !== (data.config.theme ?? "")) {
      rows.dataset.signature = data.config.theme ?? "";
      rows.replaceChildren();
      decorControls = {};
      const row = (name: string, label: string, options: ReadonlyArray<readonly [string, string]>, pick: (value: string) => Promise<unknown>, message: string | ((data: PanelData) => string) = () => tr("panel.decor.updated")) => {
        const line = document.createElement(options.length === 2 ? "div" : "label");
        line.className = "select-row";
        const text = document.createElement("span"); text.textContent = label; line.append(text);
        if (options.length === 2) {
          const group = document.createElement("span"); group.className = "mode-switch"; group.setAttribute("role", "group"); group.setAttribute("aria-label", label);
          const buttons = options.map(([value, title]) => {
            const button = document.createElement("button"); button.type = "button"; button.dataset.value = value; button.textContent = title;
            listen(button, "click", () => mutate(() => pick(value), message));
            group.append(button);
            return button;
          });
          line.append(group);
          decorControls[name] = buttons;
        } else {
          const select = document.createElement("select"); select.setAttribute("aria-label", label);
          for (const [value, title] of options) { const option = document.createElement("option"); option.value = value; option.textContent = title; select.append(option); }
          listen(select, "change", () => mutate(() => pick(select.value), message));
          line.append(select);
          decorControls[name] = select;
        }
        rows.append(line);
      };
      const toggle = (name: string, label: string, input: (on: boolean) => PanelInput, message?: string | ((data: PanelData) => string)) =>
        row(name, label, [["off", tr("panel.off")], ["on", tr("panel.on")]], (value) => api.apply(input(value === "on")), message);
      const textureOptions = Object.entries(TEXTURE_KEYS).map(([value, key]) => [value, tr(key)] as const);
      if (defaults.texture) {
        row("texture", tr("panel.decor.texture"), textureOptions, (value) => api.apply({ texture: value === "off" ? null : value }),
          (next: PanelData) => (next.effective.decor.texture
            ? tIn(next.language, "panel.decor.texture.on", { level: tIn(next.language, TEXTURE_KEYS[next.effective.decor.texture.level]) })
            : tIn(next.language, "panel.decor.texture.off")));
        toggle("textureSidebar", tr("panel.decor.textureSidebar"), (on) => ({ textureSidebar: on }));
      }
      if (defaults.watermark?.wordmark || defaults.watermark?.emblem) {
        toggle("watermark", tr("panel.decor.watermark"), (on) => ({ watermark: on }),
          (next: PanelData) => tIn(next.language, next.effective.decor.watermark?.enabled ? "panel.decor.watermark.on" : "panel.decor.watermark.off"));
        row("watermarkStyle", tr("panel.decor.watermarkStyle"), [
          ["solid", tr("panel.decor.watermarkStyle.solid")], ["hatch", tr("panel.decor.watermarkStyle.hatch")],
        ], (value) => api.apply({ watermarkStyle: value }));
        if (defaults.watermark?.emblems.length) row("watermarkEmblem", tr("panel.decor.watermarkEmblem"),
          defaults.watermark.emblems.map((name) => [name, panelData.labels[name] ?? name] as const), (value) => api.apply({ watermarkEmblem: value }));
      }
      if (defaults.buttons?.texture) toggle("buttonTexture", tr("panel.decor.buttonTexture"), (on) => ({ buttonTexture: on }),
        (next: PanelData) => tIn(next.language, next.effective.decor.buttons?.texture ? "panel.decor.buttonTexture.on" : "panel.decor.buttonTexture.off"));
      if (defaults.buttons) toggle("buttonMotion", tr("panel.decor.buttonMotion"), (on) => ({ buttonMotion: on }),
        (next: PanelData) => tIn(next.language, next.effective.decor.buttons?.motion ? "panel.decor.buttonMotion.on" : "panel.decor.buttonMotion.off"));
      if (defaults.cardLine) toggle("cardLine", tr("panel.decor.cardLine"), (on) => ({ cardLine: on }),
        (next: PanelData) => tIn(next.language, next.effective.decor.cardLine ? "panel.decor.cardLine.on" : "panel.decor.cardLine.off"));
      if (defaults.corners) toggle("corners", tr("panel.decor.corners"), (on) => ({ corners: on }),
        (next: PanelData) => tIn(next.language, next.effective.decor.corners ? "panel.decor.corners.on" : "panel.decor.corners.off"));
      if (defaults.mark) toggle("mark", tr("panel.decor.mark"), (on) => ({ mark: on }),
        (next: PanelData) => tIn(next.language, next.effective.decor.mark ? "panel.decor.mark.on" : "panel.decor.mark.off"));
    }
    syncDecorControls(decorControls, effective, off);
    $("decor-details").hidden = decorIsEmpty(defaults) && decorIsEmpty(effective);
    $("decor-custom").hidden = !data.config.decor;
    // The dark tiers the theme offers, and the startup screen.
    const tiers = data.effective.darkTiers;
    const tierSelect = $<HTMLSelectElement>("dark-tier");
    const options = data.defaults.darkTier == null && tiers.length ? ["", ...tiers] : tiers;
    const tierLabel = (name: string, source: PanelData = panelData) => (name ? source.labels[name] ?? name : tIn(source.language, "panel.darkTier.default"));
    const tierSignature = JSON.stringify(options.map((name) => [name, tierLabel(name)]));
    if ((tierSelect.dataset.signature ?? "") !== tierSignature) {
      tierSelect.dataset.signature = tierSignature;
      tierSelect.replaceChildren(...options.map((name) => { const option = document.createElement("option"); option.value = name; option.textContent = tierLabel(name); return option; }));
    }
    $("tier-row").hidden = tiers.length === 0;
    tierSelect.value = data.effective.darkTier ?? "";
    tierSelect.disabled = off;
    const startup = $<HTMLSelectElement>("startup-animation");
    if (startup.dataset.lang !== lang()) {
      startup.dataset.lang = lang();
      startup.replaceChildren(...Object.entries(STARTUP_KEYS).map(([value, key]) => {
        const option = document.createElement("option"); option.value = value; option.textContent = tr(key); return option;
      }));
    }
    startup.value = data.effective.startup.animation;
    startup.disabled = off;
    const rail = data.effective.startup.animation === "rail";
    $("decor-hint").textContent = rail ? tr("panel.startup.railHint") : tr("panel.startup.hint");
    $("decor-hint").hidden = !rail && $("decor-details").hidden;
  }
  function renderPet() {
    if (!data) return;
    const placement = petPlacementNote(data.petDesktop, data.config.pet?.desktop === true, lang());
    const pet = resolvePet(data.config.pet, true, placement.available);
    const off = data.config.enabled === false;
    const press = (id: string, value: boolean) => $(id).setAttribute("aria-pressed", String(value));
    press("pet-on", pet.enabled); press("pet-off", !pet.enabled);
    press("pet-talk", pet.bubble); press("pet-quiet", !pet.bubble);
    press("pet-tps-on", pet.tps); press("pet-tps-off", !pet.tps);
    press("pet-desktop", pet.desktop); press("pet-window", !pet.desktop);
    $("pet-rows").hidden = !pet.enabled;
    showPetRange("pet-scale", pet.scale);
    showPetRange("pet-volume", pet.volume);
    $<HTMLSelectElement>("pet-sound").value = pet.sound;
    for (const id of ["pet-on", "pet-off", "pet-talk", "pet-quiet", "pet-tps-on", "pet-tps-off", "pet-scale", "pet-volume", "pet-sound"]) ($(id) as HTMLButtonElement).disabled = busy || off;
    for (const id of ["pet-window", "pet-desktop"]) ($(id) as HTMLButtonElement).disabled = busy || off || !placement.available;
    $("pet-hint").textContent = placement.hint;
  }
  function showPetRange(id: "pet-scale" | "pet-volume", value: number) {
    const input = $<HTMLInputElement>(id);
    input.value = String(value);
    const min = Number(input.min), max = Number(input.max);
    input.style.setProperty("--fill", `${(100 * (value - min)) / (max - min)}%`);
    $(`${id}-value`).textContent = id === "pet-scale" ? `${value.toFixed(1)}×` : value > 0 ? `${Math.round(value * 100)}%` : tr("panel.pet.muted");
  }
  function showMenu(anchor: HTMLElement) {
    const wasOpen = !menu.hidden; menu.hidden = true;
    if (wasOpen) return;
    menu.replaceChildren();
    const add = (text: string, action: () => void | Promise<unknown>) => {
      const button = document.createElement("button"); button.textContent = text; button.setAttribute("role", "menuitem");
      listen(button, "click", () => { menu.hidden = true; return action(); }); menu.append(button);
    };
    add(prefs.hidden ? tr("panel.menu.showEntry") : tr("panel.menu.hideEntry"), () => {
      prefs.hidden = !prefs.hidden; savePreferences(); position();
      $("status").textContent = prefs.hidden ? tr("panel.menu.entryHidden") : tr("panel.menu.entryShown");
    });
    add(tr("panel.menu.resetPosition"), () => { prefs.side = "right"; prefs.y = null; savePreferences(); position(); });
    menu.append(document.createElement("hr"));
    const heading = document.createElement("div");
    heading.className = "menu-label"; heading.setAttribute("role", "presentation"); heading.textContent = tr("common.language");
    menu.append(heading);
    const currentSetting = data?.config.language ?? "auto";
    for (const [setting, key] of [["auto", "common.lang.auto"], ["en", "common.lang.en"], ["ru", "common.lang.ru"]] as const) {
      const button = document.createElement("button");
      button.type = "button"; button.setAttribute("role", "menuitem"); button.setAttribute("aria-pressed", String(currentSetting === setting));
      button.textContent = tr(key);
      listen(button, "click", () => {
        menu.hidden = true;
        return mutate(() => api.apply({ language: setting }), (next) => tIn(next.language, "panel.language.changed"));
      });
      menu.append(button);
    }
    menu.hidden = false;
    const rect = anchor.getBoundingClientRect();
    menu.style.left = `${Math.max(12, Math.min(innerWidth - menu.offsetWidth - 12, rect.right - menu.offsetWidth))}px`;
    menu.style.top = `${Math.max(32, Math.min(innerHeight - menu.offsetHeight - 32, rect.bottom + 6))}px`;
    menu.querySelector<HTMLButtonElement>("button")?.focus();
  }
  listen(entry, "click", () => { if (suppressClick) { suppressClick = false; return; } if (panel.hidden) return open(); dismiss(true); });
  listen(entry, "contextmenu", (event) => { event.preventDefault(); showMenu(entry); });
  listen(entry, "pointerdown", (event) => {
    const e = event as PointerEvent;
    if (e.button !== 0) return;
    suppressClick = false;
    if (document.activeElement instanceof HTMLElement && document.activeElement !== host) previousFocus = document.activeElement;
    entryDrag = { x: e.clientX, y: e.clientY, moved: false }; entry.setPointerCapture(e.pointerId);
  });
  listen(entry, "pointermove", (event) => {
    if (!entryDrag) return;
    const e = event as PointerEvent;
    if (Math.hypot(e.clientX - entryDrag.x, e.clientY - entryDrag.y) > 5) entryDrag.moved = true;
    if (!entryDrag.moved) return;
    prefs.side = e.clientX < innerWidth / 2 ? "left" : "right";
    prefs.y = Math.max(44, Math.min(innerHeight - 84, e.clientY - 20)) / innerHeight;
    position();
  });
  const endDrag = () => { if (entryDrag?.moved) { suppressClick = true; savePreferences(); } entryDrag = null; };
  listen(entry, "pointerup", endDrag); listen(entry, "pointercancel", endDrag);
  listen($("options"), "click", () => showMenu($("options")));
  listen($("canvas-on"), "click", () => { if (data?.config.enabled === false) return mutate(() => api.apply({ enabled: true }), tr("panel.canvas.on")); });
  listen($("canvas-off"), "click", () => { if (data && data.config.enabled !== false) return mutate(() => api.apply({ enabled: false }), tr("panel.canvas.off")); });
  listen($("close"), "click", () => dismiss(true));
  listen($("pick"), "click", () => mutate(() => api.pickWallpaper(), (next) =>
    next.effective.glass.regions.frame.opacity >= 1 ? tIn(next.language, "panel.wallpapers.picked.opaque") : tIn(next.language, "panel.wallpapers.picked")));
  listen($("clear"), "click", () => mutate(() => api.apply({ wallpaper: null }), tr("panel.wallpaper.cleared")));
  listen($("fit"), "change", () => mutate(() => api.apply({ fit: $<HTMLSelectElement>("fit").value }), tr("panel.fit.changed")));
  listen($("accent"), "change", () => {
    const accent = $<HTMLInputElement>("accent").value;
    return mutate(() => api.apply({ accent }), tr("panel.accent.changed"));
  });
  listen($("material"), "change", () => mutate(() => api.apply({ material: $<HTMLSelectElement>("material").value }), tr("panel.material.changed")));
  listen($("reset-theme"), "click", () => mutate(() => api.apply({ reset: "theme" }), tr("panel.resetTheme.done")));
  listen($("reset-tuning"), "click", () => mutate(() => api.apply({ reset: "wallpaper" }), tr("panel.wallpaper.reset.done")));
  listen($("center-position"), "click", () => mutate(() => api.apply({ positionX: 50, positionY: 50 }), tr("panel.position.centered")));
  listen($("clear-overlay"), "click", () => mutate(() => api.apply({ clearOverlay: true }), tr("panel.overlay.cleared")));
  listen($("palette-clear"), "click", () => mutate(() => api.apply({ palette: null }), tr("panel.palette.cleared")));
  listen($("reset-regions"), "click", () => mutate(() => api.apply({ unset: Object.keys(knobs).filter((key) => regionOf(key as Knob)).map((key) => inputKey(key as Knob)) }), tr("panel.regions.reset.done")));
  const setMode = (advanced: boolean) => {
    prefs.advanced = advanced; savePreferences(); applyMode(); position();
    $("status").textContent = advanced ? tr("panel.mode.allShown") : tr("panel.mode.simpleShown");
  };
  listen($("mode-simple"), "click", () => setMode(false));
  listen($("mode-advanced"), "click", () => setMode(true));
  const applyPet = (pet: Record<string, unknown>, message: string) => mutate(() => api.apply({ pet }), message);
  listen($("pet-on"), "click", () => applyPet({ enabled: true }, tr("panel.pet.shown")));
  listen($("pet-off"), "click", () => applyPet({ enabled: false }, tr("panel.pet.hidden")));
  listen($("pet-talk"), "click", () => applyPet({ bubble: true }, tr("panel.pet.talkOn")));
  listen($("pet-quiet"), "click", () => applyPet({ bubble: false }, tr("panel.pet.talkOff")));
  listen($("pet-tps-on"), "click", () => applyPet({ tps: true }, tr("panel.pet.tpsOn")));
  listen($("pet-tps-off"), "click", () => applyPet({ tps: false }, tr("panel.pet.tpsOff")));
  listen($("pet-desktop"), "click", () => applyPet({ desktop: true }, tr("panel.pet.desktopOn")));
  listen($("pet-window"), "click", () => applyPet({ desktop: false }, tr("panel.pet.desktopOff")));
  listen($("pet-sound"), "change", () => applyPet({ sound: $<HTMLSelectElement>("pet-sound").value }, tr("panel.pet.soundChanged")));
  for (const id of ["pet-scale", "pet-volume"] as const) {
    const input = $<HTMLInputElement>(id);
    listen(input, "input", () => showPetRange(id, Number(input.value)));
    listen(input, "change", () => applyPet(id === "pet-scale" ? { scale: Number(input.value) } : { volume: Number(input.value) }, tr(id === "pet-scale" ? "panel.pet.scaleChanged" : "panel.pet.volumeChanged")));
  }
  listen($("theme-details"), "toggle", position);
  listen($("decor-details"), "toggle", position);
  listen($("dark-tier"), "change", () => mutate(() => api.apply({ darkTier: $<HTMLSelectElement>("dark-tier").value || null }), (next) => {
    const name = next.effective.darkTier;
    return tIn(next.language, "panel.darkTier.changed", { name: name ? next.labels[name] ?? name : tIn(next.language, "panel.darkTier.default") });
  }));
  listen($("startup-animation"), "change", () => mutate(() => api.apply({ startupAnimation: $<HTMLSelectElement>("startup-animation").value }), tr("panel.startup.changed")));
  listen($("region-details"), "toggle", position);
  listen($("wallpaper-details"), "toggle", position);
  listen(window, "resize", () => { menu.hidden = true; position(); updateHints(); });
  listen(window, "storage", (event) => { if ((event as StorageEvent).key === PREF_KEY) { readPreferences(); applyMode(); position(); } });
  listen(document, "pointerdown", (event) => {
    if (draggingSlider || entryDrag || event.composedPath().includes(host)) return;
    dismiss(false);
  });
  listen(document, "keydown", (event) => {
    const e = event as KeyboardEvent;
    if (e.key === "Escape" && (!panel.hidden || !menu.hidden)) {
      e.preventDefault(); e.stopPropagation();
      if (!menu.hidden) { menu.hidden = true; (panel.hidden ? entry : $("options")).focus(); }
      else dismiss(true);
    }
  });
  listen(root, "pointerdown", (event) => {
    const path = event.composedPath();
    if (!menu.hidden && !path.includes(menu) && !path.includes($("options")) && !path.includes(entry)) menu.hidden = true;
  });
  // Keystrokes within our controls never bubble to the editor. Outside Canvas nothing is captured.
  listen(root, "keydown", (event) => {
    const e = event as KeyboardEvent;
    e.stopPropagation();
    if (!menu.hidden && ["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      const buttons = [...menu.querySelectorAll<HTMLButtonElement>("button")];
      const index = buttons.indexOf(root.activeElement as HTMLButtonElement);
      const next = e.key === "Home" ? 0 : e.key === "End" ? buttons.length - 1 : (index + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
      buttons[next]?.focus();
    }
    if (e.key === "Escape") {
      e.preventDefault();
      if (!menu.hidden) { menu.hidden = true; (panel.hidden ? entry : $("options")).focus(); }
      else dismiss(true);
    }
    if (e.key === "Tab" && !panel.hidden) {
      const scope = menu.hidden ? panel : menu;
      const focusable = [...scope.querySelectorAll<HTMLElement>("button:not(:disabled),input:not(:disabled),select:not(:disabled),summary")].filter((el) => el.getClientRects().length);
      const first = focusable[0], last = focusable.at(-1);
      if (e.shiftKey && root.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && root.activeElement === last) { e.preventDefault(); first?.focus(); }
    }
  });
  const studio = mountStudio({ $, listen, mutate, data: () => data,
    saveTheme: (request) => api.saveTheme(request), discard: () => api.apply({ discard: true }) });
  readPreferences(); applyMode(); position();
  entry.title = tr("panel.entry.title", { shortcut });
  listen(window, "pagehide", () => { highlight.clear(); api.clearPreview(); host.remove(); });
  return { open: safe(open), refresh: safe(refresh) };
}
