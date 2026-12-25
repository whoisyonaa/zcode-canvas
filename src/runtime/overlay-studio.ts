// The save strip of the appearance panel: shown while personal overrides exist, it keeps them as a
// theme (in place or as a new one) or drops them. Kept apart from overlay.ts, which only wires it in.
import { tIn } from "../shared/i18n.ts";
import type { PanelData } from "./panel.ts";

/** Constant markup; theme names only ever go through textContent and value. */
export function studioMarkup(): string {
  return `<div id="studio" class="studio" role="group" aria-label="Save changes" data-i18n-aria-label="studio.group" hidden>
  <span id="studio-label" class="studio-label"></span>
  <input id="studio-name" class="studio-name" maxlength="60" autocomplete="off" aria-label="New theme name" data-i18n-aria-label="studio.name.label" hidden>
  <button id="studio-save" class="text-button" data-i18n="studio.save">Save</button><button id="studio-save-as" class="text-button" data-i18n="studio.saveAs">Save as…</button><button id="studio-discard" class="text-button" title="Remove all personal adjustments, including the wallpaper choice, back to the theme as shipped" data-i18n-title="studio.discard.title" data-i18n="studio.discard">Discard</button><button id="studio-cancel" class="text-button" data-i18n="studio.cancel" hidden>Cancel</button>
</div>`;
}

export interface StudioDeps {
  $: <T extends HTMLElement = HTMLElement>(id: string) => T;
  listen(target: EventTarget, name: string, action: (event: Event) => void | Promise<unknown>): void;
  mutate(action: () => Promise<unknown>, message: string | ((data: PanelData) => string)): Promise<void>;
  saveTheme(request: { name?: string }): Promise<unknown>;
  discard(): Promise<unknown>;
  data(): PanelData | undefined;
}

export function mountStudio({ $, listen, mutate, saveTheme, discard, data }: StudioDeps): { render(): void } {
  const bar = $("studio"), label = $("studio-label"), name = $<HTMLInputElement>("studio-name");
  const save = $("studio-save"), saveAs = $("studio-save-as"), drop = $("studio-discard"), cancel = $("studio-cancel");
  const lang = () => data()?.language ?? "en";
  let naming = false;
  let armed: ReturnType<typeof setTimeout> | undefined;
  const theme = () => { const d = data(); return d?.themes.find((entry) => entry.id === d.config.theme); };
  function disarm() { clearTimeout(armed); armed = undefined; drop.textContent = tIn(lang(), "studio.discard"); }
  function render() {
    const d = data();
    bar.hidden = !d || d.config.enabled === false || !d.unsaved;
    if (bar.hidden) { naming = false; disarm(); return; }
    drop.textContent = tIn(lang(), armed ? "studio.discard.confirm" : "studio.discard");
    const current = theme();
    label.textContent = tIn(lang(), "studio.unsaved", { name: current?.name ?? tIn(lang(), "panel.theme.native") });
    for (const element of [label, saveAs, drop]) element.hidden = naming;
    name.hidden = cancel.hidden = !naming;
    // Built-in themes are replaced by every `apply`, so they can only be saved as a new theme.
    save.hidden = !naming && (!current || current.builtin);
    save.title = naming ? tIn(lang(), "studio.save.title.new") : tIn(lang(), "studio.save.title.into", { name: current?.name ?? "" });
  }
  function setNaming(on: boolean) {
    naming = on;
    disarm();
    render();
    if (!on) return saveAs.focus();
    name.value = theme() ? tIn(lang(), "studio.name.custom", { name: theme()!.name }) : tIn(lang(), "studio.name.default");
    name.focus(); name.select();
  }
  function saveNew() {
    const value = name.value.trim();
    if (!value) return name.focus();
    naming = false;
    return mutate(() => saveTheme({ name: value }), (next) => tIn(next.language, "studio.savedAs", { name: value }));
  }
  listen(save, "click", () => naming ? saveNew() : mutate(() => saveTheme({}), (next) => tIn(next.language, "studio.saved", { name: theme()?.name ?? "" })));
  listen(saveAs, "click", () => setNaming(true));
  listen(cancel, "click", () => setNaming(false));
  listen(name, "keydown", (event) => {
    const e = event as KeyboardEvent;
    if (e.key !== "Enter" && e.key !== "Escape") return;
    // Escape leaves naming only; it must not also close the panel.
    e.preventDefault(); e.stopPropagation();
    return e.key === "Enter" ? saveNew() : setNaming(false);
  });
  // Discarding also drops the wallpaper choice, so it takes a second click.
  listen(drop, "click", () => {
    if (!armed) {
      drop.textContent = tIn(lang(), "studio.discard.confirm");
      armed = setTimeout(disarm, 4000);
      return;
    }
    disarm();
    return mutate(discard, (next) => tIn(next.language, "studio.discarded"));
  });
  return { render };
}
