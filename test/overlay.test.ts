import assert from "node:assert/strict";
import { test } from "node:test";
import { syncDecorControls } from "../src/runtime/overlay.ts";
import { resolveDecor } from "../src/shared/decor.ts";
import { createPreviewController } from "../src/runtime/preview-controller.ts";
import { createRegionHighlight, diagnose, displayNumber, formatKnob, fromSlider, HIGHLIGHT_LINGER, inputKey, knobLabel, knobs, parseKnobInput, petPlacementNote, positionSlack, positionValue, regionOf, SLIDER_SPAN, stepKnob, toSlider, trackFraction, type DiagnosisInput, type Knob } from "../src/runtime/overlay-preview.ts";
import { studioMarkup } from "../src/runtime/overlay-studio.ts";
import type { GlassRegion } from "../src/shared/glass.ts";
import { hasMessage } from "../src/shared/i18n.ts";
import type { ResolvedWallpaper } from "../src/shared/look.ts";
import { positionAxes } from "../src/shared/position.ts";
import { isMainWindowUrl } from "../src/shared/window.ts";

const mainUrl = "file:///C:/ZCode/resources/app/out/renderer/index.html";

test("only the main file renderer page gets the injected UI", () => {
  assert.equal(isMainWindowUrl(mainUrl), true);
  assert.equal(isMainWindowUrl(`${mainUrl}?session=hello#editor`), true);
  assert.equal(isMainWindowUrl(`${mainUrl}?windowKind=chat`), false);
  assert.equal(isMainWindowUrl(`${mainUrl}?windowKind=`), false);
  assert.equal(isMainWindowUrl(`${mainUrl}?session=hello&windowKind=`), false);
  assert.equal(isMainWindowUrl("https://example.test/out/renderer/index.html"), false);
  assert.equal(isMainWindowUrl("file:///C:/ZCode/out/renderer/other.html"), false);
  assert.equal(isMainWindowUrl("file:///C:/ZCode/out/renderer/index.html/child"), false);
  assert.equal(isMainWindowUrl("not a URL"), false);
});

test("decor buttons and dropdowns follow the active values and parent switches", () => {
  const buttons = (...values: string[]) => values.map((value) => ({
    dataset: { value }, disabled: false, pressed: "",
    setAttribute(name: string, state: string) {
      assert.equal(name, "aria-pressed");
      this.pressed = state;
    },
  }));
  const controls = {
    watermark: buttons("off", "on"),
    watermarkStyle: buttons("solid", "hatch"),
    watermarkEmblem: buttons("英文", "中文"),
    texture: { value: "full", disabled: false },
    textureSidebar: buttons("off", "on"),
  };
  const state = (group: ReturnType<typeof buttons>) => group.map(({ pressed, disabled }) => [pressed, disabled]);
  const decor = resolveDecor({
    watermark: { style: "hatch", emblems: { 英文: "en.png", 中文: "zh.png" }, emblem: "中文" },
  }, () => true);
  syncDecorControls(controls, decor, false);
  assert.deepEqual(state(controls.watermarkStyle), [["false", false], ["true", false]]);
  assert.deepEqual(state(controls.watermarkEmblem), [["false", false], ["true", false]]);
  assert.deepEqual(controls.texture, { value: "off", disabled: false });
  assert.deepEqual(state(controls.textureSidebar), [["true", true], ["false", true]]);

  assert.ok(decor.watermark);
  decor.watermark.enabled = false;
  decor.watermark.style = "solid";
  decor.watermark.emblemName = "英文";
  syncDecorControls(controls, decor, false);
  assert.deepEqual(state(controls.watermark), [["true", false], ["false", false]]);
  assert.deepEqual(state(controls.watermarkStyle), [["true", true], ["false", true]]);
  assert.deepEqual(state(controls.watermarkEmblem), [["true", true], ["false", true]]);

  const dropdown = { value: "", disabled: false };
  decor.watermark.enabled = true;
  syncDecorControls({ ...controls, watermarkEmblem: dropdown }, decor, true);
  assert.deepEqual(dropdown, { value: "英文", disabled: true });
  assert.deepEqual(state(controls.watermark), [["false", true], ["true", true]]);
  assert.deepEqual(state(controls.watermarkStyle), [["true", true], ["false", true]]);
});

test("the pet's desktop-mode switch works on Windows and macOS and says why elsewhere", () => {
  for (const availability of ["unavailable", undefined] as const) {
    for (const lang of [undefined, "en"] as const) {
      const note = petPlacementNote(availability, true, lang);
      assert.equal(note.available, false, `${String(availability)} ${String(lang)}`);
      assert.match(note.hint, /supported on Windows and macOS only/);
      assert.match(note.hint, /Wayland/);
    }
    const russian = petPlacementNote(availability, true, "ru");
    assert.equal(russian.available, false, String(availability));
    assert.match(russian.hint, /поддерживается только в Windows и macOS/);
    assert.match(russian.hint, /Wayland/);
  }
  assert.deepEqual(Object.keys(petPlacementNote("supported", false)), ["available", "hint"]);
  assert.deepEqual(petPlacementNote("supported", false), petPlacementNote("supported", false, "en"));
  assert.equal(petPlacementNote("supported", false).available, true);
  assert.match(petPlacementNote("supported", false).hint, /One pet in each ZCode window/);
  assert.match(petPlacementNote("supported", true).hint, /One pet for the whole system/);
  assert.match(petPlacementNote("supported", true).hint, /screenshots or screen recordings/, "the capture exclusion is stated where the switch is");
  assert.doesNotMatch(petPlacementNote("supported", true).hint, /test switch/);
  assert.match(petPlacementNote("supported", false, "ru").hint, /По одному питомцу в каждом окне ZCode/);
  assert.match(petPlacementNote("supported", true, "ru").hint, /Один питомец на всю систему/);
  assert.match(petPlacementNote("supported", true, "ru").hint, /скриншотах и в записи экрана/);
  assert.doesNotMatch(petPlacementNote("supported", true, "ru").hint, /тестовый переключатель/);
  const forced = petPlacementNote("forced", true);
  assert.equal(forced.available, true, "forced for testing: the switch works");
  assert.match(forced.hint, /^The test switch ZCODE_CANVAS_PET_DESKTOP=force is on.*not been verified.*One pet for the whole system/);
  const forcedRu = petPlacementNote("forced", true, "ru");
  assert.equal(forcedRu.available, true, "forced for testing: the switch works in Russian too");
  assert.match(forcedRu.hint, /^Включён тестовый переключатель ZCODE_CANVAS_PET_DESKTOP=force;.*не проверялся.*Один питомец на всю систему/);
});

test("position percentages and brightness ratios use their respective display scales", () => {
  assert.equal(formatKnob("positionX", 25), "25%");
  assert.equal(formatKnob("positionY", 75), "75%");
  assert.equal(formatKnob("brightness", .61), "61%");
  assert.equal(formatKnob("transparency", 55), "55%");
  assert.equal(formatKnob("glassBlur", 18), "18px");
});

test("position controls preserve CSS keyword axis semantics", () => {
  for (const [value, x, y] of [["top", 50, 0], ["right", 100, 50], ["top left", 0, 0], ["center bottom", 50, 100], ["25% 75%", 25, 75], ["TOP RIGHT", 100, 0], ["bottom center", 50, 100]] as const) {
    assert.equal(positionValue(value, 0), x, value);
    assert.equal(positionValue(value, 1), y, value);
  }
});

test("sliders show a position the panel would replace as centered, not a clamped or reordered guess", () => {
  // The panel keeps only positions it can represent when the other axis moves; the sliders must
  // show those same axes, or dragging one would silently move the other.
  for (const [value, x, y] of [["150% 20%", 50, 50], ["calc(50% - 10px) 0%", 50, 50], ["10px 20px", 50, 50], ["left 10% top 20%", 50, 50], ["top 30%", 0, 30]] as const) {
    assert.equal(positionValue(value, 0), x, value);
    assert.equal(positionValue(value, 1), y, value);
    assert.deepEqual(positionAxes(value) ?? [50, 50], [x, y], value);
  }
});

test("blur and zoom tracks give the common low range most of their length", () => {
  assert.equal(fromSlider("blur", SLIDER_SPAN / 2), 50, "half the track is only a quarter of the blur range");
  assert.ok(fromSlider("blur", SLIDER_SPAN * .1) <= 2, "the first tenth stays within a couple of pixels");
  assert.equal(fromSlider("scale", SLIDER_SPAN * .25), 1, "100% zoom sits at the knee");
  assert.ok(fromSlider("scale", SLIDER_SPAN * .68) <= 2.05, "100–200% takes almost half of the track");
  // Curved tracks move in whole positions; every value a user can type must still be reachable.
  for (const [key, value] of [["blur", 37], ["glassBlur", 18], ["scale", 1.5], ["scale", .4]] as const)
    assert.equal(fromSlider(key, Math.round(toSlider(key, value))), value, `${key} ${value} round-trips through the slider`);
  assert.equal(toSlider("brightness", .61), .61, "linear controls keep their own units");
  assert.equal(trackFraction("scale", 1), .25);
  assert.equal(trackFraction("transparency", 55), .55);
});

test("typed values use the displayed unit and are clamped to the control's range", () => {
  assert.deepEqual(parseKnobInput("brightness", "100"), { value: 1, clamped: false });
  assert.deepEqual(parseKnobInput("brightness", "61%"), { value: .61, clamped: false });
  assert.deepEqual(parseKnobInput("glassBlur", " 18px "), { value: 18, clamped: false });
  assert.deepEqual(parseKnobInput("scale", "150"), { value: 1.5, clamped: false });
  assert.deepEqual(parseKnobInput("radius", "1,5×"), { value: 1.5, clamped: false });
  assert.deepEqual(parseKnobInput("transparency", "55"), { value: 55, clamped: false });
  assert.deepEqual(parseKnobInput("blur", "999"), { value: 200, clamped: true });
  assert.deepEqual(parseKnobInput("scale", "0"), { value: .1, clamped: true });
  for (const text of ["", "abc", "1e3", "--1"]) assert.equal(parseKnobInput("blur", text), null, text);
  assert.equal(displayNumber("brightness", .61), 61);
  assert.equal(displayNumber("positionY", 75), 75);
  assert.equal(stepKnob("blur", 3, 1, false), 4, "keyboard steps stay 1px on a curved track");
  assert.equal(stepKnob("scale", 1, -1, true), .9);
  assert.equal(stepKnob("blur", 199, 1, true), 200);
  assert.equal(inputKey("transparency"), "glassOpacity");
  assert.equal(inputKey("blur"), "blur");
});

const wallpaper: ResolvedWallpaper = { image: "/w/a.jpg", fit: "cover", position: "center", blur: 0, dim: 0, overlay: null, scale: 1, saturate: 1, brightness: 1, contrast: 1, grayscale: 0 };
const wide = { width: 1600, height: 900 };
const state = (patch: Partial<DiagnosisInput> = {}): DiagnosisInput =>
  ({ wallpaper, transparency: 40, fit: "cover", scale: 1, blur: 0, image: wide, viewport: { width: 1200, height: 800 }, ...patch });

test("position slack follows how the fit crops the image in this window", () => {
  const viewport = { width: 1200, height: 800 };
  assert.deepEqual(positionSlack("cover", 1, 0, wide, viewport), { x: true, y: false }, "a wide image is cropped left/right only");
  assert.deepEqual(positionSlack("contain", 1, 0, wide, viewport), { x: false, y: true }, "letterboxed top/bottom");
  assert.deepEqual(positionSlack("cover", 1, 0, { width: 600, height: 400 }, viewport), { x: false, y: false }, "same aspect ratio");
  assert.deepEqual(positionSlack("fill", 1, 0, wide, viewport), { x: false, y: false });
  assert.deepEqual(positionSlack("fill", 1.5, 0, wide, viewport), { x: true, y: true }, "a zoom anchors at the position");
  assert.deepEqual(positionSlack("tile", 1, 0, null, viewport), { x: true, y: true });
  assert.equal(positionSlack("cover", 1, 0, null, viewport), null, "unknown size claims nothing");
  assert.deepEqual(positionSlack("center", 1, 0, { width: 1200, height: 400 }, viewport), { x: false, y: true });
});

test("diagnosis explains controls whose effect is hidden instead of leaving them silent", () => {
  const clear = diagnose(state());
  assert.deepEqual(diagnose(state(), "en"), clear, "English is the default language");
  assert.deepEqual(clear.disabled, {});
  assert.equal(clear.hints.primary, null);
  assert.match(clear.hints.wallpaper!, /no vertical room/);
  assert.match(diagnose(state(), "ru").hints.wallpaper!, /вертикальное положение ничего не меняет/);

  const opaque = diagnose(state({ transparency: 0 }));
  assert.ok(opaque.disabled.glassBlur, "glass blur is only emitted for translucent surfaces");
  assert.match(opaque.hints.primary!, /interface is currently opaque.*wallpaper is hidden/i);
  assert.match(opaque.hints.wallpaper!, /hidden behind the opaque interface/);
  assert.match(opaque.hints.material!, /not visible while the interface is opaque/);
  const opaqueRu = diagnose(state({ transparency: 0 }), "ru");
  assert.match(opaqueRu.hints.primary!, /Интерфейс сейчас непрозрачный.*обои скрыты/);
  assert.match(opaqueRu.hints.wallpaper!, /скрыты за непрозрачным интерфейсом/);
  assert.match(opaqueRu.hints.material!, /системный материал не виден/);

  const bare = diagnose(state({ wallpaper: null }));
  assert.ok(bare.disabled.brightness && bare.disabled.blur && bare.disabled.positionX);
  assert.equal(bare.disabled.transparency, undefined);
  assert.match(bare.hints.wallpaper!, /Pick a wallpaper above first/);
  assert.equal(bare.hints.material, null, "nothing covers the material");
  assert.match(diagnose(state({ wallpaper: null }), "ru").hints.wallpaper!, /Сначала выберите обои выше/);

  const fill = diagnose(state({ fit: "fill" }));
  assert.ok(fill.disabled.positionX && fill.disabled.positionY);
  assert.equal(diagnose(state({ fit: "fill", scale: 1.2 })).disabled.positionX, undefined);
  assert.match(diagnose(state({ image: { width: 600, height: 400 } })).hints.wallpaper!, /fits exactly/);
  assert.match(diagnose(state({ image: { width: 600, height: 400 } }), "ru").hints.wallpaper!, /помещается точно/);
  assert.match(diagnose(state({ wallpaper: null, transparency: 0 })).hints.primary!, /interface blur to take effect/);
  assert.match(diagnose(state({ wallpaper: null, transparency: 0 }), "ru").hints.primary!, /размытие интерфейса начало действовать/);
});

test("region controls map to their requests and say when layering hides their effect", () => {
  assert.equal(inputKey("frameTransparency"), "frameOpacity");
  assert.equal(inputKey("mainBlur"), "mainBlur");
  assert.equal(formatKnob("cardTransparency", 35), "35%");
  assert.deepEqual(parseKnobInput("inputTransparency", "40"), { value: 40, clamped: false });

  const opaqueFrame = diagnose(state({ regions: { frame: 0, main: 40, card: 40, input: 40 } }));
  assert.match(opaqueFrame.hints.region!, /base layer of the whole window/);
  assert.match(opaqueFrame.hints.primary!, /sidebar is opaque.*wallpaper is hidden/);
  assert.equal(opaqueFrame.disabled.glassBlur, undefined, "other regions are still translucent");
  const opaqueFrameRu = diagnose(state({ regions: { frame: 0, main: 40, card: 40, input: 40 } }), "ru");
  assert.match(opaqueFrameRu.hints.region!, /Боковая панель — нижний слой всего окна/);
  assert.match(opaqueFrameRu.hints.primary!, /Боковая панель непрозрачна, обои скрыты/);

  const capped = diagnose(state({ regions: { frame: 20, main: 80, card: 40, input: 40 } }));
  assert.match(capped.hints.region!, /at most as transparent as the sidebar/);
  assert.match(diagnose(state({ regions: { frame: 20, main: 80, card: 40, input: 40 } }), "ru").hints.region!, /не прозрачнее неё/);
  assert.equal(diagnose(state({ regions: { frame: 60, main: 40, card: 40, input: 40 } })).hints.region, null);

  const opaqueInput = diagnose(state({ regions: { frame: 40, main: 40, card: 40, input: 0 } }));
  assert.ok(opaqueInput.disabled.inputBlur);
  assert.equal(opaqueInput.disabled.mainBlur, undefined);
  assert.ok(diagnose(state({ regions: { frame: 0, main: 0, card: 0, input: 0 } })).disabled.glassBlur);
});

test("control labels follow the requested language and never fall back to raw keys or Chinese", () => {
  assert.equal(knobLabel("transparency"), "Transparency", "English is the default");
  assert.equal(knobLabel("transparency", "en"), "Transparency");
  assert.equal(knobLabel("transparency", "ru"), "Прозрачность");
  assert.equal(knobLabel("glassBlur", "en"), "Interface blur");
  assert.equal(knobLabel("glassBlur", "ru"), "Размытие интерфейса");
  assert.equal(knobLabel("brightness", "en"), "Brightness");
  assert.equal(knobLabel("brightness", "ru"), "Яркость");
  assert.equal(knobLabel("mainTransparency", "en"), "Main area");
  assert.equal(knobLabel("mainTransparency", "ru"), "Основная область");
  assert.equal(knobLabel("frameTransparency", "ru"), "Боковая панель");
  assert.equal(knobLabel("positionX", "en"), "Horizontal");
  assert.equal(knobLabel("positionX", "ru"), "По горизонтали");
  for (const key of Object.keys(knobs) as Knob[]) {
    const english = knobLabel(key, "en");
    const russian = knobLabel(key, "ru");
    assert.ok(english.trim().length > 0 && russian.trim().length > 0, key);
    assert.notEqual(english, `preview.knob.${key}`, key);
    assert.notEqual(russian, `preview.knob.${key}`, key);
    assert.doesNotMatch(`${english} ${russian}`, /[\u3400-\u9fff]/, key);
  }
});

test("studio markup carries translation keys and no untranslated Chinese", () => {
  const markup = studioMarkup();
  assert.match(markup, /data-i18n="studio\.save"/);
  assert.match(markup, /data-i18n="studio\.saveAs"/);
  assert.match(markup, /data-i18n="studio\.discard"/);
  assert.match(markup, /data-i18n="studio\.cancel"/);
  assert.match(markup, /data-i18n-aria-label="studio\.group"/);
  assert.match(markup, /data-i18n-aria-label="studio\.name\.label"/);
  assert.match(markup, /data-i18n-title="studio\.discard\.title"/);
  assert.doesNotMatch(markup, /[\u3400-\u9fff]/);
  const keys = [...markup.matchAll(/data-i18n(?:-[a-z-]+)?="([^"]+)"/g)].map((match) => match[1]!);
  assert.ok(keys.length >= 7);
  for (const key of keys) assert.equal(hasMessage(key), true, key);
  assert.match(markup, />Save<\/button>/);
  assert.match(markup, />Discard<\/button>/);
});

test("only per-region controls name a region to highlight", () => {
  const regions = Object.fromEntries((Object.keys(knobs) as Knob[]).map((key) => [key, regionOf(key)]).filter(([, region]) => region));
  assert.deepEqual(regions, {
    frameTransparency: "frame", mainTransparency: "main", cardTransparency: "card", inputTransparency: "input",
    mainBlur: "main", cardBlur: "card", inputBlur: "input",
  });
  for (const key of ["transparency", "glassBlur", "brightness"] as const) assert.equal(regionOf(key), null, key);
});

test("a region stays outlined while pressed, briefly after release, and while hovered or focused", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const shown: (GlassRegion | null)[] = [];
  const highlight = createRegionHighlight((region) => shown.push(region));

  highlight.hover("card", true);
  highlight.press("card");
  highlight.hover("card", false);
  assert.deepEqual(shown, ["card"], "leaving while dragging keeps it and repeats nothing");
  highlight.release();
  t.mock.timers.tick(HIGHLIGHT_LINGER - 1);
  assert.deepEqual(shown, ["card"], "still shown right after release");
  t.mock.timers.tick(1);
  assert.deepEqual(shown, ["card", null]);

  shown.length = 0;
  highlight.hover("input", true);
  highlight.press("input");
  highlight.release();
  t.mock.timers.tick(HIGHLIGHT_LINGER);
  assert.deepEqual(shown, ["input"], "released over the row: kept while hovered");
  highlight.hover("main", true);
  highlight.hover("input", false);
  assert.deepEqual(shown, ["input", "main"], "a late leave of the old row does not clear the new one");
  highlight.hover("main", false);
  assert.deepEqual(shown, ["input", "main", null], "leaving without a drag clears at once");

  shown.length = 0;
  highlight.focus("frame", true);
  highlight.focus("frame", false);
  highlight.nudge("main");
  assert.deepEqual(shown, ["frame", null, "main"]);
  t.mock.timers.tick(HIGHLIGHT_LINGER);
  assert.deepEqual(shown, ["frame", null, "main", null], "a keyboard step shows the region briefly");

  shown.length = 0;
  highlight.hover("card", true);
  highlight.press("card");
  highlight.release();
  highlight.clear();
  t.mock.timers.tick(HIGHLIGHT_LINGER);
  assert.deepEqual(shown, ["card", null], "closing the panel clears it and cancels the pending release");
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

test("whole-sheet preview restores the newest persisted CSS from any window", async () => {
  const sheets: string[] = [];
  const controller = createPreviewController(async () => ({ css: "preview without blur" }), (css) => sheets.push(css));
  controller.setBase("persisted blur 18");
  await controller.preview({ glassBlur: 0 });
  controller.setBase("another window changed the theme");
  assert.equal(sheets.at(-1), "preview without blur");
  controller.clear();
  assert.equal(sheets.at(-1), "another window changed the theme");
});

test("coalesces slider requests and never paints an outdated response", async () => {
  const responses = [deferred<{ css: string }>(), deferred<{ css: string }>()];
  const inputs: unknown[] = [];
  const sheets: string[] = [];
  const controller = createPreviewController((input) => { inputs.push(input); return responses[inputs.length - 1]!.promise; }, (css) => sheets.push(css));
  controller.setBase("base");
  const first = controller.preview({ glassOpacity: .5 });
  const superseded = controller.preview({ glassOpacity: .6 });
  const latest = controller.preview({ glassOpacity: .7 });
  await superseded;
  assert.equal(inputs.length, 1);
  responses[0]!.resolve({ css: "outdated" });
  await first;
  assert.deepEqual(inputs, [{ glassOpacity: .5 }, { glassOpacity: .7 }]);
  assert.deepEqual(sheets, ["base"]);
  responses[1]!.resolve({ css: "latest" });
  await latest;
  assert.equal(sheets.at(-1), "latest");
});

test("clear invalidates late previews and cancels queued work after a commit", async () => {
  const response = deferred<{ css: string }>();
  const sheets: string[] = [];
  let calls = 0;
  const controller = createPreviewController(() => { calls++; return response.promise; }, (css) => sheets.push(css));
  controller.setBase("base");
  const first = controller.preview({ brightness: .5 });
  const queued = controller.preview({ brightness: .6 });
  controller.setBase("committed brightness .6");
  controller.clear();
  response.resolve({ css: "late brightness .5" });
  await Promise.all([first, queued]);
  assert.equal(calls, 1);
  assert.equal(sheets.at(-1), "committed brightness .6");
  assert.ok(!sheets.includes("late brightness .5"));
});

test("failed or malformed previews restore CSS and allow subsequent requests", async () => {
  const sheets: string[] = [];
  let calls = 0;
  const controller = createPreviewController(async () => {
    calls++;
    if (calls === 1) throw new Error("IPC failed");
    if (calls === 2) return {} as { css: string };
    return { css: "recovered" };
  }, (css) => sheets.push(css));
  controller.setBase("persisted");
  await assert.rejects(controller.preview({ brightness: 1.1 }), /IPC failed/);
  assert.equal(sheets.at(-1), "persisted");
  await assert.rejects(controller.preview({ brightness: 1.2 }), /invalid preview/);
  assert.equal(sheets.at(-1), "persisted");
  await controller.preview({ brightness: 1.3 });
  assert.equal(sheets.at(-1), "recovered");
});

test("failed restore rejects caller without an unhandled drain rejection", async () => {
  const controller = createPreviewController(async () => { throw new Error("IPC failed"); }, () => { throw new Error("style unavailable"); });
  await assert.rejects(controller.preview({ glassBlur: 0 }), /style unavailable/);
});
