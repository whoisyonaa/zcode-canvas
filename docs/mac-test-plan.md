[English](mac-test-plan.md) · [Русский](mac-test-plan.ru.md) · [中文](mac-test-plan.zh.md)

# ZCode Canvas macOS real-device test plan (draft, uncommitted)

> **2026-11-17 addendum (macOS 26.5.1, ZCode 3.18.2):** ad-hoc re-signing breaks ZCode's Computer Use, because the CUA helper only serves ZCode processes signed by the official Team. Not re-signing doesn't work either: Gatekeeper validates the bundle's changed contents at launch and judges the official signature with an invalidated seal as "damaged" (measured). The conclusion is still ad-hoc re-signing, but before it, preserve the official signature files (21 files, 224 MB) and put them back on `restore`. See section I for verification status and new test items.
>
> **Executed (2026-09-30, macOS Tahoe / darwin 25.4): A–E all passed; the decision is to keep the asar patch + ad-hoc re-sign approach.**
> Patch, re-sign, and restore work end to end; after re-signing, `codesign --verify --deep --strict` passes; there are no login or keychain prompts, and existing sessions are preserved;
> quarantine + ad-hoc did not reproduce "damaged" (including a copy extracted from the DMG and launched directly while retaining quarantine); the full feature checklist (hot reload, wallpaper/GIF,
> Appearance Center, menu bar entry, shortcuts, material none) was verified. CDP spike: the debug port works, but a second instance exits on the single-instance lock
> before establishing a renderer target, so the Plan B workaround is costly. Two independent issues were found during testing — status falsely reporting running state (macOS pgrep not matching by install path)
> and a panel change causing reload to fire twice — and were fixed separately.

Purpose: macOS support has only been unit-tested so far. Spend about an hour verifying four things; the results directly determine the architecture
(keep asar patch + ad-hoc re-signing vs. switch to non-invasive CDP):

1. Patch + re-sign flow works end to end
2. Quarantine trap (whether "patch first, first launch later" is judged "damaged") → verify the need for an automatic quarantine-clearing guardrail
3. Does re-signing trigger Keychain prompts
   (source conclusion: ZCode credentials do not go through Keychain — the key is `SHA256(env or platform:homedir:username)`,
   the actual store is credentials.json in the config directory, see _refs/ZCode credentialCipherProvider.ts;
   the only exposure is Chromium's automatic OSCrypt cookie key, worst case one authorization prompt)
4. macOS feature checklist

## Preparation

- Mac needs Node ≥ 20
- Transfer `zcode-canvas-0.1.0.tgz` to the Mac: `npm install -g ./zcode-canvas-0.1.0.tgz`
- Install the official ZCode DMG to /Applications

## A. Baseline evidence (before changes)

```bash
codesign -dv --verbose=4 /Applications/ZCode.app 2>&1 | grep -E "Authority|TeamIdentifier|Identifier="
spctl -a -vv /Applications/ZCode.app          # official notarization status
```

First launch ZCode normally once and sign in (to consume the quarantine flag), then record the Keychain baseline:
search for "ZCode" in Keychain Access (focus on Chromium items like "ZCode Safe Storage"), or:

```bash
security dump-keychain login.keychain-db | grep -i -B2 zcode | head -20
```

## B. Patch + re-sign (core test)

```bash
zcode-canvas status
zcode-canvas apply
codesign -dv /Applications/ZCode.app 2>&1 | grep -i signature    # expect Signature=adhoc
```

Launch ZCode normally from the Dock, observe and record:

- [ ] It starts and the theme takes effect
- [ ] Does a Keychain authorization dialog appear? (if so, click "Always Allow" and note which item)
- [ ] Still signed in (credentials are stored in a file, so theoretically unaffected — verify it)

## C. Second re-sign (identity drift test)

```bash
zcode-canvas restore
zcode-canvas apply
```

Launch again and record: does a Keychain prompt appear again? Is the login state still there?

Judgment: a prompt for the same item on every apply = low pain (just document it);
lost login / lost data = high pain.

## D. Quarantine trap (verify the need for the guardrail)

```bash
xattr -w com.apple.quarantine "0081;00000000;Safari;" /Applications/ZCode.app
open /Applications/ZCode.app        # expected: reports "damaged"
xattr -d com.apple.quarantine /Applications/ZCode.app   # simulate the automatic guardrail planned for implementation
open /Applications/ZCode.app        # expected: launches again
```

## E. macOS feature checklist (go through each item)

- [ ] Theme switching + hot reload (edit ~/.zcode-canvas/config.json directly and watch the watcher)
- [ ] Wallpaper: choose image in panel (native dialog), clear, GIF
- [ ] Glass: official vibrancy shows through
- [ ] material: none (the only path that goes through setVibrancy)
- [ ] Menu bar Appearance Center entry + panel
- [ ] Panel shortcut (before-input-event behavior on mac)
- [ ] ZCode still launches after `zcode-canvas status` / `restore`

## F. (optional, 10 minutes) CDP spike — just to gather data for Plan B

```bash
/Applications/ZCode.app/Contents/MacOS/ZCode --remote-debugging-port=9222 &
curl -s http://127.0.0.1:9222/json | head -40
```

Just confirm the port works and a renderer target is visible; no injection.

## G. (optional) Update flow

If ZCode has a new version: after updating, confirm ① the official signature is restored (codesign -dv) ② the patch is gone
③ `zcode-canvas status` reports this accurately.

## H. Desktop pet desktop mode (macOS)

> **Executed (2026-10-08): passed, shipped with 0.5.0.** Automatically verified in an isolated copy: the panel window can be drawn, `CGWindowLayer` is still 1000,
> she is destroyed in sync when the last window is closed, no leftover windows; used daily on a real machine: desktop Spaces, full-screen apps, and Mission Control all work fine, and the layer stays as it is.

Desktop Mode is now enabled for macOS (on `main`, shipping in the next release). On macOS the window is a non-activating panel (Electron's `type: "panel"`):
it appears in every desktop Space, floats above full-screen apps, and does not change ZCode's process type (no `setVisibleOnAllWorkspaces`,
which would make ZCode's windows and Dock icon briefly disappear).
Goal: confirm these hold on real hardware and do not disturb ZCode itself. About 30 minutes; the desktop-space switching and full-screen group must be tested with a person at the keyboard.

### Preparation

Install from source before release:

```bash
git clone https://github.com/whoisyonaa/zcode-canvas.git && cd zcode-canvas   # git pull if already cloned
npm install && npm run build && npm link
```

Recommended to test in an isolated copy (copy ZCode.app; config, data, and the single-instance lock are separate from the real machine):

```bash
node scripts/sandbox-mac.mjs ../_sandbox      # first run copies ZCode.app; note the printed kill <pid>
export SB="$PWD/../_sandbox/home"
HOME="$SB" ZCODE_CANVAS_HOME="$SB/.zcode-canvas" node dist/cli.js apply --zcode ../_sandbox/ZCode.app
HOME="$SB" ZCODE_CANVAS_HOME="$SB/.zcode-canvas" node dist/cli.js pet on
HOME="$SB" ZCODE_CANVAS_HOME="$SB/.zcode-canvas" node dist/cli.js set pet.desktop true
```

After `apply`, use the printed `kill <pid>` to end the sandbox copy (the helper exits with the main process), then run the first command again for the patch to take effect; see
`$SB/.zcode-canvas/runtime.log` for logs. For manual input you can also use `pkill -f "_sandbox/ZCode.app"`: it matches by path and kills the helper and crashpad too,
without touching ZCode in `/Applications`; but do not put it in a script or hand it to an agent, because any process whose command line contains this string will kill itself.
Don't use Cmd+Q to quit the sandbox: both are called ZCode, easy to quit the wrong one.

On a real machine, use: `zcode-canvas apply`, `zcode-canvas pet on`, `zcode-canvas set pet.desktop true`, then Cmd+Q and reopen from the Dock.

### Default behavior

- [ ] Both buttons under "Desktop Mode" in "Desktop pet" in Appearance Center are clickable, and there is no "not yet verified" wording below
- [ ] With `pet.desktop` off, the fox girl is in the window: drag-to-snap, turn when near the left edge, click for a bounce and bubble, clicks on transparent areas land on ZCode, position persists after restart
- [ ] After enlarging ZCode with Cmd+=, dragging still keeps the fox girl in the window following the mouse

### Display and position

- [ ] After enabling desktop mode, the fox girl in the window disappears and one appears at the bottom-right of the screen (actually drawn, not blank)
- [ ] Background fully transparent, with no shadow, border, or white background
- [ ] Always on top: covers other app windows; note her stacking order relative to the menu bar and Dock
- [ ] She stays visible when ZCode is not frontmost (the panel does not hide when the app loses activation)
- [ ] Sharp and normally sized on a Retina display; if there is an external display, drag her there and back and the position is correct
- [ ] Snaps near screen edges and turns when at the left edge; after release, `pet-position.json` records the distance from the edge
- [ ] After quitting and reopening, she is back in place

### Desktop Spaces and full screen

- [ ] Switch to another desktop Space with Ctrl+←/→ or the trackpad: she is present in every Space
- [ ] Position is unchanged before and after switching — no jump, no recentering; the snapped edge is still attached
- [ ] During the switch animation she does not flicker or detach (she does not first slide away with the old Space and then reappear)
- [ ] Full-screen an app (e.g. Safari): she floats above it; switching back from full screen keeps the position
- [ ] ZCode itself full screen: she floats above it, and ZCode's full screen and exiting full screen are unaffected
- [ ] Her behavior in Mission Control: note whether she floats on top, follows the thumbnails, or disappears. She is at screen-saver level and may cover Mission Control — note it and decide whether to handle it
- [ ] Show Desktop (four-finger spread or Hot Corner): note whether she stays on screen or is pushed aside
- [ ] Throughout, ZCode's Dock icon and menu bar do not flicker or disappear

### Clicks and focus

- [ ] Only the opaque parts of her are clickable: clicking her bounces and shows a bubble; clicking transparent space around her falls through to the window below
- [ ] With the cursor resting on her, a click still hits her (does not pass through)
- [ ] Clicking or dragging her while in another app (e.g. Finder): focus stays in the original app, and ZCode is not activated to the front
- [ ] Clicking or dragging her while in a full-screen app: the full-screen app does not exit full screen, and focus does not move
- [ ] When a bubble is open, clicking the bubble closes it
- [ ] When the Speed meter is on and the current conversation isn't running while another is: the small bubble shows "Busy · N" with no number; switch to the running conversation and the number updates immediately
- [ ] Hover on her for about 0.3 seconds: the exact value from this conversation's previous turn appears, stamped "previous"; it retracts about 0.25 seconds after moving away; hovering again brings it back; after clicking the bubble to close it, it does not appear again during that hover
- [ ] While dragging her, and when the cursor stops far away from her, the "previous" stamp does not appear
- [ ] Watch CPU in Activity Monitor: no noticeable rise when the cursor moves back and forth near her

### Screenshots

- [ ] Cmd+Shift+3 / Cmd+Shift+4 screenshots do **not** contain her (setContentProtection)
- [ ] Screen recording (Cmd+Shift+5) doesn't show her either

### Minimize, hide, and "waiting for you"

- [ ] ZCode window minimized to the Dock (Cmd+M): she is still there
- [ ] Cmd+H hides ZCode: she is still there
- [ ] While the window is minimized, have the AI run a command that needs approval: she jumps and shows `!` (notifications must be on in ZCode settings)

### Closing, reopening, and quitting (most important)

On macOS, closing the last window doesn't quit the app; this is completely different from Windows:

- [ ] Close ZCode's window (red button / Cmd+W): she **disappears immediately**; she must not be left alone on screen
- [ ] Click the Dock icon to reopen the window: she comes back
- [ ] Cmd+Q: ZCode quits immediately, not stuck, with no leftover ZCode processes in Activity Monitor
- [ ] Right-click "Quit" from the Dock: same as above
- [ ] Open two ZCode windows (if supported): only one fox girl; close one and she is still there; close all and she disappears

### Wrap-up

Real machine: `zcode-canvas unset pet.desktop` (or switch back to "Off" in Appearance Center). Sandbox: `kill <pid>`, then delete `../_sandbox`.
Send back the result of each item and the lines related to `desktop pet` in `runtime.log`; for the three kinds of issues — can't see her, can't click her, can't close her — include a description other than a screenshot
(she isn't in screenshots anyway).

## Results → decision

| Result | Action |
|---|---|
| B/C no prompts or low pain | Keep the current architecture; implement xattr auto-cleanup + `codesign --verify` self-check guardrail, promote macOS to supported |
| C high pain (lost login / lost data) | First try a self-signed certificate (stable identity, small change); if still no, evaluate CDP |
| B doesn't start | Send me Console.app output or `log stream --predicate 'process == "amfid"'` output; it's a resign-flow bug |
| E feature gap | File an issue for each item, fix on the Windows side |

Fully reversible at every step: `zcode-canvas restore` or reinstalling ZCode returns to the official state
(except the signature — after ad-hoc, only a reinstall/update restores the official signature).

## I. Computer Use coexistence (macOS)

**Verified on an isolated copy (2026-11-17, macOS 26.5.1, a copy of official 3.18.2 that had never been launched):**

- `apply`: preserves the official signature before re-signing, then signs ad-hoc; `codesign --verify --deep --strict` passes.
- `restore`: restores asar and signature together, byte-for-byte identical to the official image (`diff -rq` shows no differences), `codesign --verify` passes, `spctl` judges it Notarized Developer ID, and the main program's cdhash matches the official one.
- The restored process passes the CUA helper's launch check and connection check (calling `SecCodeCheckValidity` the way the helper does).
- Switching back and forth for two rounds gives the same results.

**Not yet verified; needs to be done on a real installation:**

- [ ] A ZCode.app that has been launched is protected by macOS "App Management"; when `apply` / `restore` writes, the terminal shows a permission prompt: allowing it succeeds; denying it leaves Canvas only reporting "no write permission", and ZCode is not modified.
- [ ] `restore` → restart ZCode → perform a real Computer Use action.
- [ ] `apply` → restart ZCode → Computer Use doesn't work, while everything else works as usual.
- [ ] Launching from the Dock in both modes never shows "damaged".
- [ ] For an install set up with an older Canvas (no saved signature): `status` and `apply` prompt to reinstall; after reinstalling and running `apply`, `restore` can restore the signature.

**Do not try again:** not re-signing and only swapping asar. It does make CUA validation pass, but Gatekeeper will judge it "damaged" the next time it is launched from the Dock (same even if the official bundle was launched at the same path first; measured).
