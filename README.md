<div align="center">

<h1><img src="docs/images/canvas-wordmark.svg" alt="ZCode Canvas" width="800"></h1>

[English](README.md) · [Русский](README.ru.md) · [中文](README.zh.md)

> **Fork notice:** this is the English/Russian localization fork of [Kevinzzz6/zcode-canvas](https://github.com/Kevinzzz6/zcode-canvas). The CLI, Appearance Center, desktop pet and documentation are available in English and Russian; the original Chinese documents are kept as `*.zh.md` archives.

**Give the official ZCode release a new skin.**

Themes · Wallpapers · Frosted glass · Splash screen · Desktop pet<br>
No compilation, no fork to maintain, and byte-for-byte restore at any time.

[![ZCode 4.2.0 verified on Windows x64](https://img.shields.io/badge/ZCode-4.2.0_Windows_verified-111?style=flat-square)](#platform-support)
[![npm](https://img.shields.io/npm/v/zcode-canvas?style=flat-square&color=111&label=npm)](https://www.npmjs.com/package/zcode-canvas)
[![platform](https://img.shields.io/badge/platform-Windows_%7C_macOS_%7C_Linux-111?style=flat-square)](#platform-support)
[![license](https://img.shields.io/badge/license-MIT-111?style=flat-square)](LICENSE)

[Quick Start](#quick-start) · [Themes](#themes) · [Appearance Center](#appearance-center) · [Desktop Pet](#desktop-pet) · [Language](#language) · [Docs](docs/theme-format.md)

<img src="docs/images/hero.webp" alt="Three looks for the same ZCode window: Sakura, Endfield Industries · Valley Yellow and NieR:Automata YoRHa arranged diagonally, then swept across one after another to fill the entire window" width="100%">

</div>

<br>

<table>
<tr>
<td width="33%" valign="top"><img src="docs/images/icon-theme.svg" width="28" alt=""> <b>Themes</b><br>A folder is a theme: <code>theme.json</code> plus the images it uses.</td>
<td width="33%" valign="top"><img src="docs/images/icon-wallpaper.svg" width="28" alt=""> <b>Wallpapers</b><br>Common image formats all work, GIFs play directly, and blur, scale and color can all be adjusted.</td>
<td width="33%" valign="top"><img src="docs/images/icon-glass.svg" width="28" alt=""> <b>Frosted glass</b><br>Adjust opacity and blur separately for the sidebar, main area, cards and input box; system-native materials can also show through.</td>
</tr>
<tr>
<td valign="top"><img src="docs/images/icon-palette.svg" width="28" alt=""> <b>Smart Palette</b><br>Extract colors from the wallpaper and generate a full interface palette in one click, with automatic text contrast checks.</td>
<td valign="top"><img src="docs/images/icon-splash.svg" width="28" alt=""> <b>Splash screen</b><br>Background, logo and animation can all be changed, so your theme is there from the very first frame.</td>
<td valign="top"><img src="docs/images/icon-live.svg" width="28" alt=""> <b>Live updates</b><br>Changes refresh in about a second; no need to restart ZCode.</td>
</tr>
<tr>
<td colspan="3" valign="top"><img src="docs/images/icon-pet.svg" width="28" alt=""> <b>Desktop pet</b> <sub>New in 0.3.0</sub><br>A fox girl lives in the corner of the window; one glance tells you whether the AI is thinking, working, waiting for your reply or finished.</td>
</tr>
</table>

<img src="docs/images/demo.webp" alt="In the Appearance Center, switch between the Endfield · Wuling Teal and Sakura themes, choose a wallpaper, and drag the opacity and blur sliders; then switch to Advanced mode and drag the opacity of the “Input box” region, and ZCode's input box gets an accent-colored outline as the interface refreshes instantly" width="100%">

<p align="center"><sub>Switch themes, change wallpapers, drag sliders — the interface refreshes instantly; while adjusting per-region glass, the region being adjusted is outlined</sub></p>

### Safe by Design

- **No original bytes modified**: the patch only appends files to `app.asar`, and `restore` recovers a file byte-for-byte identical to the official one. On macOS, Canvas also keeps a copy of the official signature first, so after `restore` the entire ZCode.app is exactly the same as a fresh official install.
- **Errors won't affect ZCode**: if any part of Canvas fails, the worst case is that the appearance doesn't apply; ZCode still starts normally.
- **No background processes**: no debug ports opened, no network access.
- **Official updates work as usual**: after an update you're simply back to the official state; just run `apply` once more.

<img src="docs/images/canvas-divider.svg" alt="" width="100%">

01 / START

## Quick Start

Requires Node.js 20 or later.

This fork is installed from source (it is not published to npm — the `zcode-canvas` package on npm is the original upstream Chinese version):

```sh
git clone https://github.com/whoisyonaa/zcode-canvas.git
cd zcode-canvas
npm install && npm run build && npm link

zcode-canvas apply          # Patch ZCode
zcode-canvas use endfield   # Switch theme; ZCode refreshes live
```

On Windows, if ZCode is installed in a protected directory, use an Administrator terminal; on Linux, use `sudo`. If you run `apply` while ZCode is running on Windows, you need to **fully quit** ZCode from the tray once for the patch to take effect. See [Platform Support](#platform-support) for other details.

<details>
<summary><b>No visible change after apply</b></summary>

<br>

First run `zcode-canvas status`:

- If it shows “files pending replacement after ZCode exits”: ZCode hasn't fully quit yet. Quit it from the tray (closing the window only minimizes it to the tray), then open it again.
- If the patch shows “not installed”: ZCode may have just updated; run `apply` again.
- If Canvas shows “disabled”: `enabled` in `config.json` has been set to `false`. Click “On” in the top-right corner of the Appearance Center, or run `zcode-canvas set enabled true` to re-enable it.

</details>

<details>
<summary><b>Install from source (to modify code or themes)</b></summary>

<br>

```sh
git clone https://github.com/whoisyonaa/zcode-canvas.git
cd zcode-canvas
npm install && npm run build && npm link
```

</details>

<details>
<summary><b>Want an Agent to install it for you?</b> Send it this message</summary>

<br>

```text
Please install ZCode Canvas from this fork: https://github.com/whoisyonaa/zcode-canvas
Clone the repository, run npm install && npm run build && npm link, then zcode-canvas apply,
and when done, confirm the patch is installed with zcode-canvas status.
Leave steps that need administrator rights, sudo or quitting ZCode to me; do not terminate the ZCode process yourself.
Finally, switch to the endfield theme.
```

</details>

<img src="docs/images/canvas-divider.svg" alt="" width="100%">

02 / STUDIO

## Appearance Center

Every ZCode main window has a small **Appearance** button on the right. Click it to open the panel, with the interface behind it serving as a live preview. You can also open it with the shortcut `Ctrl/Cmd+Alt+Shift+O`, the tray menu, the app menu or `zcode-canvas open`.

<table>
<tr>
<td width="50%" align="center" valign="top"><img src="docs/images/panel-tuning.webp" alt="Wallpaper details: blur, saturation, contrast, grayscale, scale, position" width="85%"></td>
<td width="50%" align="center" valign="top"><img src="docs/images/panel-endfield.webp" alt="Opening the Appearance Center with the Endfield theme active" width="85%"></td>
</tr>
<tr>
<td align="center"><sub>Expand “Wallpaper details” to fine-tune every property</sub></td>
<td align="center"><sub>After switching to the Endfield theme, the panel changes color too</sub></td>
</tr>
</table>

**Pick a starting point**

- **Themes**: click a swatch to switch. Your custom accent color, corner radius, material and wallpaper are preserved when you switch.
- **My Wallpapers**: click once to apply. “Add Image” copies the image into Canvas's own wallpaper library.

**Tune it to taste**

- **Smart Palette**: extract a few seed colors from the current wallpaper (or pick your own), then choose Natural, Vivid, Soft, OLED or High Contrast to generate the full interface palette at once. Hover to preview; click to apply. The panel warns when text isn't legible enough.
- **Per-region glass**: adjust opacity and blur separately for the sidebar, main area, cards and input box; regions you haven't tuned individually follow the global setting. While you press or point at a region's slider, the corresponding part of ZCode is outlined in the accent color, so you can tell at a glance which area you're adjusting.
- **Sliders**: drag for a live preview; the value is saved on release and synced to all windows. Click a value to type it directly, for example `18px` or `1.5×`.
- **Simple / Advanced**: Simple mode keeps only the common controls; Advanced mode expands Theme Details, Per-region Glass and Wallpaper Details.

<p align="center"><img src="docs/images/palette.webp" alt="Smart Palette: click one of the colors extracted from the wallpaper and hover over each style to preview it; after clicking “Vivid” to apply, switch to pink, purple and gold, and the accent color of the whole interface and panel changes along with it" width="70%"></p>

<p align="center"><sub>Pick a color extracted from the wallpaper and hover to preview every style; change the color and the whole interface follows</sub></p>

**Keep it**

- **Save as Theme**: when you have personal modifications, a save bar appears at the bottom of the panel where you can save them as a new theme or write them back to the current theme; see [Make Your Own Theme](#make-your-own-theme).
- **Reset a single item**: items that differ from the theme defaults show a ↺ at the end of the row; click it to reset just that item.

<details>
<summary>More details</summary>

<br>

- When a control is blocked by another setting, the panel explains why right next to it. For example, when the interface is fully opaque, the wallpaper can't be seen.
- The launcher sits on the right side of the window, above the status bar by default. It can be dragged to the left or right edge; right-click to hide it or reset its position.
- The panel floats above the interface and doesn't squeeze the editor. Click the launcher again, press Esc, click outside the panel or click the close button to dismiss it; the applied appearance is kept.
- Switching between Simple and Advanced modes doesn't change saved settings.
- “Restore Theme Defaults” removes your personal opacity and blur (including per-region), material, accent color, corner radius and smart palette settings, while keeping wallpaper-related settings.
- When you record a shortcut in ZCode, Canvas's shortcut automatically steps aside.

</details>

<img src="docs/images/canvas-divider.svg" alt="" width="100%">

03 / COLLECTION

## Themes

<table>
<tr>
<td width="50%"><img src="docs/images/theme-yorha-light.webp" alt="NieR:Automata YoRHa, light: sand-colored paper with a vignette, fine grid, 45° construction lines, dot-matrix divider bands at top and bottom, and a faint YoRHa emblem on the right"></td>
<td width="50%"><img src="docs/images/theme-yorha-dark.webp" alt="NieR:Automata YoRHa, dark: charcoal-black background with sand-colored lines, same composition"></td>
</tr>
<tr>
<td colspan="2" align="center"><img src="docs/images/nameplate-yorha.en.svg" alt="01 · NieR:Automata YoRHa theme and palette" width="480"><br><sub>Modeled on the NieR:Automata system settings screen: sand-colored paper that is bright in the center and darkened toward the edges, fine grid, construction lines and dot-matrix divider bands, square corners throughout with no shadows, and an almost invisible YoRHa emblem on the right. The dark variant is the charcoal-black version of the same composition.</sub></td>
</tr>
</table>

<img src="docs/images/splash-yorha.webp" alt="The NieR:Automata YoRHa splash screen: the YoRHa emblem, YoRHa wordmark and “For the Glory of Mankind” fade in over a fine grid on a black background, then dissolve into the sand-colored interface" width="100%">

<p align="center"><sub>The splash screen recreates the game's boot screen; the sand-colored interface appears after the fade-in. Unofficial fan work: the YoRHa emblem is the property of SQUARE ENIX and is not covered by the MIT license; see <a href="NOTICE.md">NOTICE.md</a>.</sub></p>

<table>
<tr>
<td width="50%"><img src="docs/images/theme-endfield-dark.webp" alt="Endfield Industries · Valley Yellow, dark"></td>
<td width="50%"><img src="docs/images/theme-endfield-light.webp" alt="Endfield Industries · Valley Yellow, light"></td>
</tr>
<tr>
<td colspan="2" align="center"><img src="docs/images/nameplate-endfield.en.svg" alt="02 · Endfield Industries · Valley Yellow theme and palette" width="480"><br><sub>Valley Yellow accent color, fine grid and diagonal hatch textures, subtly rounded corners. Dark uses an ink-black background, light uses cream paper; the new-task page carries the brand mark, and the bottom of the conversation page has the ENDFIELD / INDUSTRIES watermark.</sub></td>
</tr>
<tr>
<td><img src="docs/images/theme-endfield-wuling-dark.webp" alt="Endfield · Wuling Teal, dark"></td>
<td><img src="docs/images/theme-sakura-light.webp" alt="Sakura, light"></td>
</tr>
<tr>
<td align="center" valign="top"><img src="docs/images/nameplate-endfield-wuling.en.svg" alt="03 · Endfield · Wuling Teal theme and palette" width="100%"><br><sub>The teal version of the same design, available in light and dark.</sub></td>
<td align="center" valign="top"><img src="docs/images/nameplate-sakura.en.svg" alt="04 · Sakura theme and palette" width="100%"><br><sub>A soft cherry-blossom pink gradient with a pink accent, suited to light mode.</sub></td>
</tr>
</table>

<img src="docs/images/splash-endfield.webp" alt="The Endfield theme splash screen: the END FIELD wordmark on an ink-black background" width="100%">

<p align="center"><sub>Themes can replace the splash screen too. Styles are injected before the first frame, so the official screen never flashes first. Endfield Industries · Valley Yellow uses a wordmark fade-in by default. You can also choose “Progress bar” in Theme Details in the Appearance Center: the Valley Yellow progress bar on the left fills up, then sweeps across and fades out.<br>The two Endfield Industries · Valley Yellow screenshots above predate its industrial restyle; new screenshots will be taken again in the Windows / macOS sandbox.</sub></p>

<details>
<summary>All built-in themes</summary>

<br>

| id | Name | Description |
|---|---|---|
| `endfield` | Endfield Industries · Valley Yellow | Adapted from [dsh-theme-endfield-industries](https://github.com/Cyfarw9dd/dsh-theme-endfield-industries) (based on [dsh-theme-endfield](https://github.com/ymh0000123/dsh-theme-endfield)). Three dark tiers, industrial textures, button material and motion, watermark, brand mark; the artwork is not covered by MIT, see [NOTICE.md](NOTICE.md) |
| `endfield-wuling` | Endfield · Wuling Teal | Teal version of the same design, retaining the contour-line terrain wallpaper; adapted from [dsh-theme-endfield](https://github.com/ymh0000123/dsh-theme-endfield) |
| `yorha` | NieR:Automata YoRHa | Modeled on the NieR:Automata system settings screen, with a YoRHa emblem watermark and the game's boot screen; unofficial fan work, the emblem is not covered by MIT, see [NOTICE.md](NOTICE.md) |
| `sakura` | Sakura | Cherry-blossom pink gradient, pink accent |
| `aurora` | Aurora | Deep-blue night sky and aurora gradient wallpaper, teal accent, suited to dark mode |
| `eye-care` | Eye Care | Warm, low-brightness background with high-contrast body text, in both light and dark; palette adapted from [zcode-eye-care](https://github.com/VoodooB0Ys/zcode-eye-care) |
| `glass` | Native Frosted Glass | Keeps the official palette; only lets the system-native frosted glass show through |
| `mica` | Mica | Keeps the official palette and switches to the Windows 11 Mica material (equivalent to `glass` on other platforms) |

</details>

<img src="docs/images/canvas-divider.svg" alt="" width="100%">

04 / CREATE

## Make Your Own Theme

<img src="docs/images/panel-save.webp" alt="The save bar at the bottom of the Appearance Center: theme name, an unsaved-changes notice, and three buttons — Save, Save As and Discard" width="50%" align="right">

1. Choose a wallpaper in the Appearance Center (or don't use one).
2. In Smart Palette, click a seed color and a style, then adjust opacity, blur and corner radius to taste.
3. Click “Save As…” on the save bar at the bottom, enter a name and press Enter.

“Save” on the save bar writes back to the current user theme; “Discard” (click twice) returns the theme to its original state. Once saved, the changes belong to the theme and remain when you switch away and back. Built-in themes are overwritten when Canvas is upgraded, so they can only be saved as a new theme.

<br clear="right">

A new theme is stored in `~/.zcode-canvas/themes/<id>/`: a `theme.json` plus the images it uses, all copied in so nothing outside the folder is required. Any theme placed in this directory appears in the Appearance Center, and when enabled with `zcode-canvas use <id>` it is validated in full against the schema.

To write or fine-tune `theme.json` by hand, edit it as described in [docs/theme-format.md](docs/theme-format.md); [schema/theme.schema.json](schema/theme.schema.json) enables editor completion and validation. The theme format is currently format 1, and future changes will only be backward-compatible additions. The `zcode-canvas new <id>` CLI command can also save the current appearance as a theme, but it doesn't switch to it.

<details>
<summary>How personal changes and themes combine</summary>

<br>

- Personal changes are preserved when switching themes, so after switching to another theme the save bar may still show “unsaved changes”. They are layered on top of the new theme; click “Discard” to remove them.
- Before “Save” writes back, it keeps the original file as `theme.json.bak` in the same directory. To undo that save, rename it back to `theme.json` and ZCode refreshes immediately. Personal changes cleared when saving do not come back with it.
- “Save As” leaves the original theme untouched; if you no longer want the new theme, just delete its folder.

</details>

<img src="docs/images/canvas-divider.svg" alt="" width="100%">

05 / WALLPAPERS

## Wallpapers

<img src="docs/images/wallpaper-rain.webp" alt="Two dolls on a rainy night street fill ZCode, with the sidebar and input box semi-transparent" width="100%">

<p align="center"><sub>Any image you like can fill the entire ZCode window</sub></p>

The easiest way is to click “Add Image” in the Appearance Center, then click once in “My Wallpapers” to switch. Supports png, jpg, webp, avif, svg and GIF. You can also use the command line:

```sh
zcode-canvas set wallpaper.image ~/pic.jpg          # Change the wallpaper
zcode-canvas set glass.opacity 0.5                  # Make the interface translucent so the wallpaper shows through
zcode-canvas set wallpaper.dark.image ~/night.jpg   # Use a separate image for dark mode
```

<table>
<tr>
<td width="50%"><img src="docs/images/wallpaper-light.webp" alt="The same wallpaper in light mode"></td>
<td width="50%"><img src="docs/images/wallpaper-dark.webp" alt="The same wallpaper in dark mode"></td>
</tr>
<tr>
<td colspan="2" align="center"><sub>With the same wallpaper, the interface automatically switches to the matching base color in light and dark modes</sub></td>
</tr>
</table>

If you set a wallpaper but can't see it, the interface is usually fully opaque and covering it: lower `glass.opacity`, or lower “Interface opacity” in the Appearance Center. On Windows, the wallpaper covers the system-native frosted glass material; you can only see one of the two.

**Importing Wallpaper Engine wallpapers**: `zcode-canvas wallpaper import <project directory>` imports the original image of a `type: image` project. For `scene`, `video` and `web` types, a preview image is imported only with `--preview`. The process only reads the directory you specify: no network access, no execution of anything inside it, and no changes to Wallpaper Engine files.

```sh
zcode-canvas wallpaper import "D:\SteamLibrary\steamapps\workshop\content\431960\<item id>"
```

Imported images are stored in `~/.zcode-canvas/imports/wallpaper/` and also appear in “My Wallpapers” in the Appearance Center.

<img src="docs/images/canvas-divider.svg" alt="" width="100%">

06 / COMPANION

## Desktop Pet

A fox girl who lives in the corner of the ZCode window; one glance tells you what the AI is doing:

<p align="center"><img src="docs/images/pet.webp" alt="The fox girl in the bottom-right corner of the ZCode window: while the AI thinks, “···” appears above her head; when waiting for your approval, she jumps up saying “Master, it's your turn!” with a “!”; when done, she hops and says “All done! Praise me!” with stars" width="360"></p>

<p align="center"><sub>Thinking, working, waiting for your approval and finishing each have their own look</sub></p>

| When… | She… |
|---|---|
| Thinking | Tilts her head, and `···` appears above her head |
| Running commands or editing files | Bobs gently |
| Waiting for you to answer a question or approve an action | Jumps up, says something like “Master, it's your turn!” and shows `!` |
| Finishing the turn | Hops, says something like “All done! Praise me!” and shows stars |
| A turn fails | Shakes, then wilts |

A turn you stop manually doesn't count as an error; a finished subagent doesn't trigger the “done” reaction either — only the end of the main session's turn does. When several sessions are open at once, she shows the one that needs your attention most.

**Speed meter** (since 0.6.0): while the AI is writing, a small bubble above her head shows the output speed of the turn. During writing it's an estimate, `≈ 48 tok/s`, calculated from the requests already finished in this turn; at the start, before there is any data, it uses the session's recent speed and says “warming up~”. The `≈` wobbles with the speed, shaking faster as things speed up; a five-segment energy bar below lights one more segment at roughly 40, 80, 150 and 300 tok/s, and above 1000 it “maxes out” the meter. After the turn ends, the number switches to the exact value from ZCode's usage records, `= 48.3 tok/s`; the `≈` straightens into `=`, and a “measured” stamp is applied; after she says something like “All done! Praise me!”, a line `⏱ first token 2.3 s` is added below, showing how long this turn waited on average for the first token. Speed counts only the time from first token to finish, not time waiting for the first token or running tools. Some requests can't be measured this way: through a relay (reverse proxy) that buffers and forwards the whole response at once, the first and last tokens arrive almost simultaneously; some models (currently Claude Opus) think before the response body appears, and although the thinking isn't shown, its tokens still count as output. Measured on their own, such requests would show thousands of tok/s, so she filters them out. When a whole turn consists of such requests, she falls back to the time from sending the request to finishing writing: it produces a number, but it includes waiting and reads lower than the real speed, so the line below shows `with waiting`. The small bubble while writing doesn't block the mouse — clicks pass straight through to what's underneath; while waiting for your response it gives way to `!`.

When several conversations are open at once, she shows only **the one you're looking at** (in Desktop Mode, the conversation open in the most recently used ZCode window) and follows you when you switch. If the conversation you're viewing isn't running but another one is, she shows only “Busy · 2” without showing another conversation's numbers (since 0.7.0).

If you miss the exact value, hover over her to show the previous turn's exact value for this conversation again (stamped “previous”); move the mouse away and it folds away (since 0.7.0). Only turns since the pet started are recorded, and nothing is written to disk.

If you'd rather not see it, turn off “Speed meter” in the Appearance Center, or run `zcode-canvas set pet.tps false`.

The desktop pet is off by default; enable it in “Desktop Pet” in the Appearance Center, or run `zcode-canvas pet on`. Click her for a bouncy reaction, a sound and a random line; drag her near the window edge and she snaps to it, turning around automatically when on the left. Transparent parts of the image don't block the mouse. Size, sound effects, volume, and the “Speak” and “Speed meter” toggles are all in the Appearance Center.

If you're upgrading from 0.2, remember to run `zcode-canvas apply` again and restart ZCode: the pet's images and sounds are deployed with the runtime, so without a new `apply` she won't appear even if the pet is enabled.

### Desktop Mode (Windows, macOS)

By default, one lives in each ZCode window, and she disappears as soon as ZCode is minimized, sent to the tray or covered by another window. Turn on “Desktop Mode” under “Desktop Pet” in the Appearance Center (or run `zcode-canvas set pet.desktop true`) and the in-window pets are put away in favor of **one global pet** living in Canvas's own small transparent window, always on top: she stays visible when ZCode is minimized, in the tray or covered, and “waiting for your response” reminders keep working. On macOS she also follows you when you switch desktops (Spaces) and floats above full-screen apps.

- She can be dragged anywhere on the screen, snaps near the screen edges and turns around when on the left. Her position is stored in Canvas's own directory (`~/.zcode-canvas/pet-position.json`) as distance from the screen edge, so she returns to the same corner after a resolution change or when a monitor is unplugged.
- Only her opaque parts are clickable; clicks on the transparent area around her pass straight through to the window underneath.
- **She doesn't appear in screenshots, screen recordings or screen sharing.** This is intentional: when ZCode lets the AI operate the computer, it takes a screenshot and then clicks by coordinates, so if she appeared in the screenshot she could cover the target or intercept the click. The trade-off is that you can't capture her either.
- One extra page process, about 26 MB of memory and about 1% CPU while animating; it is destroyed when the last ZCode window closes and doesn't affect ZCode quitting or updating.
- Available on Windows since 0.4.0 and on macOS since 0.5.0. Not available on Linux: under Wayland an app can't position its own windows, nor can it achieve “click-through where transparent, clickable where opaque”, so the toggle is disabled.

State comes from the event log ZCode writes itself, `~/.zcode/cli/log/zcode-<date>.jsonl`, and from notifications ZCode emits when a question or approval card pops up. The speed meter additionally reads ZCode's usage records in `~/.zcode/cli/db/db.sqlite`, querying the token count and timestamp of each request; it does not read conversation content or titles. The pet listens to the session ID that ZCode windows send to the main process when switching conversations. Canvas only listens read-only inside the ZCode main process: no ports opened, no extra processes. “Waiting for your response” works only for the currently open session and requires “Notifications” to be enabled in ZCode settings. None of these are official interfaces; after a ZCode redesign she may temporarily only stand by, but ZCode itself is unaffected.

Her look, speech bubbles, lines and sound effects come from [zcode-fox-widget](https://github.com/pigeon189/zcode-fox-widget) (MIT); see [NOTICE.md](NOTICE.md) for details.

<img src="docs/images/canvas-divider.svg" alt="" width="100%">

07 / REFERENCE

## Command Line

```sh
zcode-canvas status                               # Show installation status and current theme
zcode-canvas themes                               # List themes
zcode-canvas use <id | none>                      # Switch theme
zcode-canvas set accent "#7c5cff"                 # Accent color
zcode-canvas set radius 0                         # Square corners everywhere
zcode-canvas set palette.seed "#5eead4"           # Smart Palette: generate the full interface palette from one color
zcode-canvas set palette.variant oled             # natural | vivid | soft | oled | contrast
zcode-canvas set glass.regions.input.opacity 0.9  # Make only the input box more opaque; the rest follows glass.opacity
zcode-canvas set darkTier "Warm Industrial Gray" # When the theme declares dark tiers, switch between them
zcode-canvas set decor.watermark on            # Theme-provided decorations such as watermark, textures and button material; on | off
zcode-canvas unset wallpaper                      # Remove one setting or a group, returning to the theme default
zcode-canvas new <id>                             # Save the current appearance as a new theme
zcode-canvas open                                 # Open the Appearance Center; opens the config directory if ZCode isn't running
zcode-canvas pet on                               # Turn the desktop pet on (off to disable)
zcode-canvas set pet.scale 1                      # Pet size 0.6–2.5 (default 1.5); pet.volume / pet.sound / pet.bubble / pet.tps can also be set
zcode-canvas set pet.desktop true                 # Pet Desktop Mode: one global pet, visible even when ZCode is minimized (Windows, macOS)
zcode-canvas help                                 # All commands and configurable keys
```

All settings live in `~/.zcode-canvas/config.json`; you can also edit the file directly, and changes take effect immediately on save. Personal settings are layered on top of the theme: for example, `accent` overrides the theme's accent color, and tokens written explicitly in `colors` have the highest priority. Themes can carry their own decorations (`decor`: textures, watermark, brand mark, button material and motion) and several dark palettes (`darkTiers`), with corresponding switches in the Appearance Center; see [Theme Format](docs/theme-format.md) for how to write them.

## Language

The Canvas interface — the CLI, the Appearance Center, the desktop pet and its menu labels, and theme names — is available in **English** and **Russian**. By default it follows the system locale: any `ru` locale selects Russian, everything else selects English.

- **Appearance Center**: open the `···` menu in the panel header and choose **System**, **English** or **Русский** under **Language**. The panel re-labels itself immediately; the app menu and tray labels pick up the new language the next time ZCode rebuilds them (at the latest, after a restart).
- **Config**: set `"language": "auto" | "en" | "ru"` in `~/.zcode-canvas/config.json`, or run `zcode-canvas set language ru`.
- **CLI**: the `--lang en|ru` option applies to one run and wins over everything else; the `ZCODE_CANVAS_LANG` environment variable sits between `--lang` and the config.
- **Themes**: `theme.json` carries the English `name` and `description`, plus optional `nameRu`, `descriptionRu` and `labelsRu` for Russian; see [Theme Format](docs/theme-format.md).

## Updating and Uninstalling

Official updates replace `app.asar` as a whole, so the patch disappears with it and ZCode returns to its official state without damage. Running `zcode-canvas apply` once again restores everything in a few seconds. Themes and configuration live in `~/.zcode-canvas/` and are unaffected by updates.

Upgrading Canvas itself also requires another `apply`. The runtime is installed into `~/.zcode-canvas/` during `apply`, so updating only the package files won't replace it:

```sh
git pull && npm install && npm run build && npm link
zcode-canvas apply             # Install the new runtime; takes effect after restarting ZCode
```

See [upstream Releases](https://github.com/Kevinzzz6/zcode-canvas/releases) for what changed in each version.

Uninstall:

```sh
zcode-canvas restore           # Restore app.asar byte-for-byte to the official file (on macOS, restores the official signature too)
zcode-canvas restore --purge   # Also delete ~/.zcode-canvas (including your themes and wallpaper library)
```

There are two ways to turn Canvas off temporarily: click “Off” in the top-right corner of the Appearance Center (equivalent to `zcode-canvas set enabled false`; themes, wallpapers and other settings are kept, and clicking “On” restores it), or start ZCode with the environment variable `ZCODE_CANVAS_DISABLE=1`, in which case the patch loads nothing.

## Platform Support

**The latest version tested on Windows x64 is ZCode 4.2.0 (build `11320`)**. We extracted an isolated copy from the official installer and tested `apply`, startup, opening the Appearance Center and `restore`. The restored `app.asar` matches the original package, and the official interface opens normally after a restart.

Earlier verification covered ZCode 3.14.4 / 3.14.5 / 3.15.3 (Electron 41).

| Platform | Install format | Status |
|---|---|---|
| Windows 10 / 11 | NSIS installer | Verified |
| Fedora / RHEL and other rpm-based distros | `.rpm` (installs to `/opt/ZCode`) | Verified |
| Debian / Ubuntu, Arch | `.deb` / `.pacman` | Same directory layout, not individually verified |
| macOS | `.dmg` (drag into /Applications) | Re-signed ad-hoc after `apply` (the official signature is backed up first and put back by `restore`) |
| Linux AppImage | — | Not supported |

If ZCode is installed in a non-default location, specify it with `--zcode <directory>`.

<details>
<summary><b>Windows</b></summary>

<br>

- When ZCode is installed in a protected directory such as Program Files, run the terminal as Administrator.
- While ZCode is running, `app.asar` is locked. Canvas prepares the patched file first, then starts a small one-shot process that waits for ZCode to exit, swaps the file in, and terminates immediately. So it's fine to run it from ZCode's own built-in terminal; fully quit from the tray and reopen to see the result.

</details>

<details>
<summary><b>macOS</b></summary>

<br>

- Add `sudo` if ZCode.app isn't writable. It's best to launch ZCode once before running `apply`. On macOS Tahoe, it was tested to open normally even with the quarantine flag; Canvas's re-signing also clears it along the way, but older macOS versions may still require approving it once.
- **Canvas automatically ad-hoc re-signs the `.app` after modifying it**, then verifies the signature itself. Earlier tests on real hardware confirmed that it launches normally after re-signing, with login state, keychain and past sessions unaffected. ZCode's credentials are stored in local files. Since 0.7.0, before re-signing Canvas backs up the files to be rewritten (about 225 MB) to `~/.zcode-canvas/signature/`, and `restore` puts the official signature and `app.asar` back together. Byte-for-byte restoration and signature verification were validated on an isolated copy of official ZCode 3.18.2 that had never been launched. A real installation that has been launched before is still pending verification, including the macOS “App Management” permission. Installations re-signed by an older Canvas version without a saved official signature need ZCode reinstalled once before `apply`.
- **Computer Use on macOS requires the official signature**. To use it, run `zcode-canvas restore` and restart ZCode; Canvas's appearance goes offline with it. You can run `apply` again afterwards to restore Canvas's appearance. Run `zcode-canvas status` to see the signature status and the restore hint under an ad-hoc signature. The restored isolated copy passed the Computer Use helper's launch and connection checks; full Computer Use operation still needs to be verified on a real installation. [macOS test notes](docs/mac-test-plan.md)
- **Frosted glass material**: macOS ZCode windows officially ship with under-window vibrancy. When `glass.material` stays at its default (`acrylic`), it keeps the official native material look and won't let the wallpaper show through; setting it to `none` turns off vibrancy, and transparent interface areas then reveal what's behind the window. To show the wallpaper through, just lower `glass.opacity`.

</details>

<details>
<summary><b>Linux</b></summary>

<br>

- ZCode is installed in `/opt/ZCode`, owned by root, so `apply` needs sudo. Canvas detects `SUDO_USER` and installs the runtime and configuration into **your** home directory instead of `/root`, and returns file ownership to you as well.
- If sudo can't find the command, use `sudo env "PATH=$PATH" zcode-canvas apply` or `sudo "$(which zcode-canvas)" apply`. The files can be replaced at any time and take effect after ZCode restarts.
- Window transparency depends on the desktop compositor. If the compositor doesn't support it, frosted glass degrades to a solid color; the wallpaper is unaffected because it is drawn inside the page.
- AppImage is not supported: its `app.asar` is sealed inside a read-only filesystem, so it can't be patched. Install the rpm, deb or pacman package instead, for example `sudo dnf install ./ZCode-*.x86_64.rpm` on Fedora.

</details>

## How It Works

1. **The patch only appends, never modifies**. Only three things are added to `app.asar`: a `package.json` with a changed `main` field, a bootstrap script of about 20 lines, and the records needed for restoration. Before patching for the first time, Canvas verifies that the official `app.asar` can be restored byte-for-byte; if verification fails, it refuses to patch.
2. **Styles are injected before the first frame**. The runtime registers a preload script for pages in the ZCode main process and injects styles with `webFrame.insertCSS`, so even the splash screen can be changed. Styles aren't written into the DOM, so React never touches them.
3. **Depends only on stable structures**: ZCode's `--color-*` design tokens, theme classes, the window frame and the splash screen node. ZCode already uses a translucent window, just covered by an opaque frame, so frosted glass only needs those tokens made translucent.
4. **Why patch `app.asar` instead of injecting remotely**: CDP-based approaches require ZCode to always be started by a third-party launcher with a debug port; launching it directly from the Dock or Spotlight would show no theme, and you wouldn't get the Appearance Center panel, menu bar entry or splash screen. The ad-hoc re-signing that comes with modifying `app.asar` doesn't affect login, keychain or launch; the trade-off is that Computer Use is unavailable on macOS while patched (it only accepts the official signature, and `restore` puts the official signature back). Once upstream provides official extension points, this approach will be superseded.

See [docs/analysis.md](docs/analysis.md) for the research process, and [docs/design.md](docs/design.md) for which ZCode internals are relied on and the stability commitments for each part.

## Development

Before changing code or filing an issue, read [docs/design.md](docs/design.md); it defines the safety baseline, the stability level of each part, and which issues to fix and which not to.

```sh
npm run typecheck
npm test
npm run build
```

<details>
<summary>Sandbox and smoke tests</summary>

<br>

- `scripts/sandbox.mjs` launches a copy of official ZCode with a fully isolated identity and data directory; together with `scripts/cdp.mjs` it can take screenshots for verification without touching the ZCode you're using. Both scripts currently support Windows only and are for development only; Canvas itself doesn't use CDP.
- `node scripts/runtime-smoke.mjs` verifies multi-window sync, helper-window exclusion and out-of-bounds IPC rejection in an isolated Electron instance, without opening a debug port.
- `node scripts/overlay-smoke.mjs` verifies real Appearance Center behavior in the development sandbox — clicking, previewing and committing, failure recovery, dragging and hiding the launcher — and saves screenshots. It only accepts an explicitly specified sandbox directory, and temporarily changed configuration is restored at the end.
- The textures, watermark, brand mark, button material and startup wordmark for `endfield`, and the wallpaper and startup wordmark for `endfield-wuling`, are generated by `npm run build:endfield`; the generated output is already committed. You only need to rerun it to change the terrain (`--seed <n>`) or adjust the typesetting; it verifies the hashes of the official assets it uses.
- The `yorha` theme's wallpaper and splash screen are generated by `npm run build:yorha`, and the generated output is already committed. Adding `-- --no-emblem` generates a version without the emblem.

</details>

## Acknowledgments

The following community projects added appearance enhancements before ZCode was open-sourced and were important references for this project:
[zcode-beautify](https://github.com/Logocceai/zcode-beautify),
[zcode-dream-skin](https://github.com/Alan-dong-dong/zcode-dream-skin),
[zcode-eye-care](https://github.com/VoodooB0Ys/zcode-eye-care),
[zcode-skin-center](https://github.com/Theater-ahyeon/zcode-skin-center),
[zcode-mod-kit](https://github.com/Adam1290-0/zcode-mod-kit),
[zcode-miku-theme](https://github.com/foambai/zcode-miku-theme),
[dream-work-theme](https://github.com/xxxhh336/dream-work-theme).

The two `endfield` themes are adapted from the DSH theme [dsh-theme-endfield-industries](https://github.com/Cyfarw9dd/dsh-theme-endfield-industries) and its upstream [dsh-theme-endfield](https://github.com/ymh0000123/dsh-theme-endfield) (MIT). The official textures and wordmark in Endfield Industries · Valley Yellow are not covered by MIT; see [NOTICE.md](NOTICE.md) for details.

The desktop pet's look, speech bubbles, lines and sound effects come from [zcode-fox-widget](https://github.com/pigeon189/zcode-fox-widget) and its upstream [DeepSeek-Balance-Whale-Widget](https://github.com/MeteorNOX/DeepSeek-Balance-Whale-Widget) (MIT); see [NOTICE.md](NOTICE.md) for details.

The `yorha` theme is unofficial fan work for NieR:Automata, not affiliated with SQUARE ENIX or PlatinumGames. The YoRHa emblem is the property of SQUARE ENIX and is not covered by this project's MIT license; see [NOTICE.md](NOTICE.md) for details.

This project is not affiliated with the official ZCode. Users assume the risk of modifying `app.asar` themselves.

## License

[MIT](LICENSE)

<p align="center"><img src="docs/images/canvas-signature.svg" alt="Make it yours — ZCode Canvas" width="800"></p>
