[English](analysis.md) · [Русский](analysis.ru.md) · [中文](analysis.zh.md)

# ZCode Canvas preliminary analysis

> Baseline: ZCode open-source repository `zai-org/ZCode` @ `29628c9` (3.14.3, 2026-09-24);
> local official install `D:\ZCode`, `@zcode/desktop` 3.14.3 inside `app.asar`, Electron 41.0.3.
> Reference projects cloned in `D:\code\zai\_refs\`.

## 1. Facts confirmed from source

### 1.1 Window and material

`packages/desktop/src/main/desktopWindowChrome.ts` `buildDesktopWindowVisualOptions()`:

| Platform | Main window visual options |
|---|---|
| Windows | `backgroundColor:"#00000000"`, `frame:false`, `backgroundMaterial:"acrylic"` |
| macOS | `backgroundColor:"#00000000"`, `titleBarStyle:"hidden"`, `vibrancy:"under-window"` |
| Linux | `backgroundColor:"#00000000"`, `transparent:true`, `frame:false` |

**The Windows main window already uses acrylic material.** It only looks opaque because
`packages/ui/src/DesktopWindowFrame.tsx` gives the root container
`[data-desktop-window-frame="true"]` an opaque `bg-background-win-alt` on Windows/Linux; macOS uses the translucent
`bg-background-alt`. So "true transparency / frosted glass" (showing the desktop) on Windows only needs CSS changes,
not BrowserWindow changes. Switching mica / acrylic / none, however, requires the main process to call `win.setBackgroundMaterial()`.

None of the community projects discovered this; all of them "set the background token to transparent + add their own wallpaper layer".

### 1.2 Renderer page, CSP, resource loading

- Production uses `win.loadFile(out/renderer/index.html)`; the origin is `file://`.
- The main renderer page **has no CSP** (no meta in index.html, no `onHeadersReceived` injection in the main process).
- The `GrantFileProtocolExtraPrivileges` fuse is on.
- Conclusion: wallpapers can be referenced directly with `file:///...` URLs; no data URLs, local HTTP server, or CORS/PNA headers are needed.

### 1.3 Theme and token structure

- `packages/ui/src/styles.css`: Tailwind v4, `@theme` (base) → `.dark` (308 lines) → `.theme-zai-light` (461) → `.theme-zai-dark` (606).
- `html, body, #root { background: transparent !important; }` already exists.
- Themes are stored in localStorage `zcode-theme`: `light | dark | zai-light | zai-dark | system`, default `zai-dark`.
  Root node class combinations: `dark` + `theme-zai-dark` / `theme-zai-light` / none (classic light/dark).
- Platform classes: `platform-windows-desktop` / `platform-mac-desktop` / `platform-linux-desktop`.
- Key surface tokens: `--color-background`, `-background-win-alt`, `-background-alt`, `-sidebar`, `-panel`,
  `-header`, `-card`, `-popover`, `-input`, `-menu`, `-tab(-active)`, `-surface`, `-secondary`,
  `-terminal-bg`, etc.; accent colors `--color-primary`, `-brand`, `-accent`; text `--color-foreground*`.
- The code/diff viewer `@pierre/diffs` renders inside Shadow DOM, but colors come from `--diffs-*` custom properties (which inherit into Shadow DOM),
  so there is no need to inject styles into shadowRoot.

### 1.4 Startup screen

- There is no standalone splash window. `packages/desktop/src/renderer/index.html` has an inline `#loading` overlay:
  a 96px black-gradient rounded logo shell + white SVG + `startup-logo-pop` animation.
- `#root` starts at `opacity:0`, fades in after `body.zcode-startup-ready`, and `#loading` is removed afterward.
- To change the startup screen reliably, styles must apply **before the first frame**. CDP injection cannot do this (by the time it attaches, the page has already painted).

### 1.5 Extension points

**There are no official appearance extension points**: no custom CSS, no theme import, and the plugin system only offers skills/commands/hooks/MCP.
`~/.zcode/v2/setting.json` has no theme fields either. So "putting code into the official process" is still unavoidable.

### 1.6 Electron fuses of the official install (read from `D:\ZCode\ZCode.exe`)

| Fuse | State | Impact |
|---|---|---|
| RunAsNode | on | |
| EnableNodeOptionsEnvironmentVariable | on | But Electron disables `NODE_OPTIONS --require` for packaged apps |
| EnableNodeCliInspectArguments | on | `--inspect` works |
| EnableEmbeddedAsarIntegrityValidation | **off** | Modifying `app.asar` is not rejected |
| OnlyLoadAppFromAsar | off | |
| GrantFileProtocolExtraPrivileges | on | `file://` resources can load |

`--remote-debugging-port` is not blocked in production either.

### 1.7 Updates

- electron-updater + a custom manifest provider; Windows defaults to `autoInstallOnAppQuit=false`, so users install manually.
- The NSIS installer rewrites the install directory → **any modification to `app.asar` is lost after an update**.
- On this machine, `D:\ZCode\resources` is writable by Authenticated Users; when installed in Program Files, admin rights are required.

## 2. How community projects implement it

| Project | Injection | Wallpaper delivery | Transparency / glass | Startup screen | Form |
|---|---|---|---|---|---|
| zcode-beautify | CDP (shortcut/registry change to add a port) + resident daemon | data URL | translucent tokens + blurred wallpaper layer | none | CLI + ZCode plugin + in-page floating panel |
| zcode-dream-skin | CDP + daemon + browser control panel | data URL | sample with getComputedStyle, then write inline variables | none | CLI + web panel |
| zcode-eye-care | repack asar, append an import of an external loader to the end of main, `insertCSS` | — | — | none | Python installer |
| zcode-skin-center | append files to asar, insert `<script>` into index.html | relative paths inside asar | rgba tokens + wallpaper layer | none | CLI + in-page panel |
| zcode-mod-kit | `@electron/asar` unpack/repack (2–3 minutes), insert script into index.html | file:// URL | tokens + `backdrop-filter` | none | Python TUI |
| zcode-miku-theme | CDP + watchdog force-kill/restart + `--remote-allow-origins=*` | data URL | 8-bit color alpha | none | PowerShell script |
| dream-work-theme | CDP (generic multi-app manager) | data URL / local HTTP | root container transparent + `html::before` | none | standalone Electron GUI |

Common points: all use CSS variable overrides + a wallpaper underneath; no one touches native material; no one changes the startup screen.

## 3. Which old complexity can be dropped

| Old implementation | Why it was needed then | Now |
|---|---|---|
| DOM probe scripts, `getComputedStyle` sampling, DevTools token reconnaissance | Didn't know token names and structure | **Remove**. The token contract comes directly from `styles.css` |
| Class-name guesses like `[class*="min-h-0"][class*="flex-1"]`, `:not(.shrink-0)` | No stable anchor | **Remove**. Use only tokens + explicit anchors in source (`data-desktop-window-frame`, theme/platform classes, `#loading`) |
| Using UI text ("Select project") to detect routes | Didn't know route structure | **Remove** (stage one does not need per-page differentiation) |
| MutationObserver / 250ms guard reattaching `<style>` elements deleted by React | Injecting style into the DOM | **Remove**. Use Electron `insertCSS`; it does not enter the DOM, so React cannot touch it |
| data URL wallpapers, localStorage image quota, local HTTP server + CORS/PNA headers | Thought there were CSP/cross-origin restrictions | **Remove**. A `file://` page without CSP can reference `file://` wallpapers directly |
| Shortcut/registry rewriting, watchdog force-kill/restart, daemon polling `/json/list` | CDP only works when launched with a port; lost on reload | **Remove** (no CDP) |
| Exposing a debug port (miku even enabled `--remote-allow-origins=*`) | Same as above | **Remove**. ZCode can execute commands; an open debug port gives any local process remote control |
| Unpacking/repacking 27k files (2–3 minutes), guessing the asar data-area offset | Treating asar as a black box | **Simplify**. Change only one `package.json` entry + append a small bootstrap file, rewriting the header in standard format |
| Version allowlist by trial and error | Didn't know what changed in each release | **Simplify**. Use source tokens as the contract; diff `styles.css` per version to judge compatibility |

## 4. What is still necessary

1. **Code must go into the official process**: there are no official appearance extension points.
2. **The startup screen must take effect before the first frame**: only possible in the main process / preload layer; CDP cannot do it.
3. **Native material switching must be in the main process**: `setBackgroundMaterial` / `setVibrancy`.
4. **Official updates overwrite `app.asar`**: need a one-command re-apply and a way to detect "patch lost".
5. **ZCode must be fully exited when modifying asar** (closing the window only minimizes to the tray).
6. **Tokens change between versions**: need to record verified versions, though this time source is available for comparison.

## 5. Recommended implementation approach

**Minimal asar bootstrap + external runtime.**

```
Official app.asar (only two changes)
 ├─ package.json               "main": "out/zcode-canvas/boot.mjs"   ← the only modified original file
 ├─ out/zcode-canvas/boot.mjs  ← new, about 20 lines:
        try { load ~/.zcode-canvas/runtime/main.cjs } catch {}  // errors must not affect ZCode
        await import("../main/index.js")                       // original entry starts as usual
 └─ out/zcode-canvas/restore.json ← new: original package.json entry and original data-area length

~/.zcode-canvas/ (user directory; all logic and assets here, updating Canvas doesn't touch asar again)
 ├─ runtime/main.cjs     main process: register session preload, switch window material, watch config hot reload
 ├─ runtime/preload.cjs  preload: webFrame.insertCSS before the first frame (overrides the startup screen)
 ├─ themes/<id>/theme.json + assets
 └─ config.json          current theme, wallpaper, transparency, etc.
```

Why choose it:

- Opens no debug port, has no daemon, and works for all launch entry points (Start menu, taskbar, protocol activation, tray restart).
- The runtime loads before ZCode's own main, so CSS can be injected before the first frame (hence the startup screen can be changed) and native material APIs can be called.
- The changes to official files are two small, reviewable edits; not a single byte of the original data area is touched, only appended, so restoration can be byte-for-byte exact.
- Drawback: after an official update, `apply` must be run again (a few seconds; no unpacking needed).

Rejected approaches:

- **CDP injection**: requires changing all launch entry points, opening a debug port, a resident process; lost on reload; cannot do the startup screen or native material.
- **`--inspect-brk` launcher**: doesn't modify install files, but likewise only works for launches through the launcher, and briefly exposes the main-process debug port.
- **`NODE_OPTIONS=--require`**: disabled by Electron for packaged apps.
- **Editing `index.html` to insert a script**: can change the startup screen, but cannot access main-process capabilities (material, file watching).

## 6. Platform risks

- **Windows**: first choice. No admin needed when installed in a user-writable directory.
- **macOS**: modifying asar inside `.app` breaks the code-signature seal; may require ad-hoc re-signing and trigger "App Management" permission prompts. Suggest deferring to a later phase.

## 7. Findings from implementation-phase testing

All findings below were verified on an isolated copy of official 3.14.3 (see `scripts/sandbox.mjs`).

### 7.1 The `resources/app/` directory approach is not viable

We originally wanted to use a `resources/app/` directory instead of modifying asar: on official updates, the uninstaller only deletes files listed in `.zcode-install-manifest`, so this directory would survive. But Electron 41's load order prefers `app.asar`, then `app` (`shell/common/node_bindings.cc`: `{"app.asar", "app", "default_app.asar"}`); it loads `app/` only when `app.asar` is absent. So in the end we still modify asar.

### 7.2 asar patch

- Re-serializing the header JSON with `JSON.stringify(JSON.parse(raw))` is byte-for-byte identical to the original. So to restore, just write back the original header and truncate the appended bytes; the resulting file is exactly the original (SHA-256 compared).
- The asar integrity hash embedded in the exe does not match the actual header: the official afterPack modified the asar after computing the hash. So it cannot be used to judge whether the asar is pristine; use the patch's own `restore.json` as the marker instead.
- Patching the 327MB asar plus verification takes about 0.6 seconds; no unpacking needed.
- While ZCode is running, `app.asar` is locked and cannot be renamed or replaced. The patch is then saved as `app.asar.canvas-pending`, and a separate process swaps it in automatically after ZCode exits.
  - The Job object limit flags for processes spawned from ZCode's built-in terminal are `0x1800` (breakaway allowed, no "kill on close"), so this waiting process survives ZCode's exit.
  - If ZCode is updated while waiting, `app.asar`'s size or modification time changes; the waiting process detects this and abandons the swap, avoiding putting the old version back.

### 7.3 Runtime

- Using top-level `await import()` in the ESM entry to import the official entry: Electron waits for it to finish before firing `ready` (Electron ESM docs). So the official entry still runs before `ready`, preserving the original timing.
- Deliberately throwing an exception as soon as the runtime loads still lets ZCode start normally.
- `session.registerPreloadScript` + `webFrame.insertCSS` take effect before the first frame, so the startup screen can be overridden.
- ZCode adds the theme class to `<html>` only after the first frame, so the startup screen doesn't know whether the current mode is light or dark. The wallpaper overlay therefore stays hidden until `body.zcode-startup-ready` and appears as the interface fades in.
- Hot reload: config changes take effect after about 1 second (150ms debounce).
- Frosted glass: the original values of translucent tokens are captured on `body` and redeclared on `#root`, avoiding custom properties referencing themselves. Popovers mount outside `#root` and stay opaque.
- ZCode syncs the app theme to `nativeTheme` via `useDesktopNativeThemeSync`, so Mica's light/dark follows ZCode's light/dark; Canvas doesn't need to handle it.
