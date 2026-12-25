// Message catalog: CLI, installer and shared node-side messages.
// Key prefixes: "cli.", "installer.", "shared.". Add both the en and the ru text for every key.
export const cli = {
  en: {
    "cli.help": `ZCode Canvas {version} — themes / wallpapers / frosted glass / splash screen for official ZCode

Usage: zcode-canvas <command> [options]

  status                 Show ZCode installation, patch and current theme status
  apply                  Install the runtime and patch ZCode (run again after a ZCode update)
  restore [--purge]      Restore the official app.asar; --purge also deletes ~/.zcode-canvas
  themes                 List available themes
  use <theme|none>       Switch theme (takes effect live while ZCode is running)
  set <key> <value>      Change one setting, e.g.: set wallpaper.image ~/pic.jpg
  unset <key>            Delete a setting (or a whole group, e.g. wallpaper); returns to the theme default
  new <id>               Create a new theme from the current settings (copies the images it uses)
  wallpaper import <dir> [--preview]
                         Import a local Wallpaper Engine still image (previews must be chosen explicitly)
  css                    Print the generated CSS
  open                   Open the Canvas Appearance Center (while ZCode is running) or the config directory
  pet <on|off>           Toggle the desktop pet: the fox girl in the window corner, changing as the AI thinks, works, waits for you, finishes or errors

Common options:
  --zcode <dir>          ZCode installation directory (found automatically by default; on macOS you may also pass the directory containing ZCode.app)
  --lang <en|ru>         Interface language for this run (overrides ZCODE_CANVAS_LANG and config.language)

Configurable keys:
  enabled                    true | false
  language                   auto | en | ru (auto follows the system locale)
  theme                      theme id
  accent                     accent color, e.g. #7c5cff (also accent.dark / accent.light)
  colors.dark.<token>        dark-mode token, e.g. colors.dark.sidebar "#101418"
  colors.light.<token>       light-mode token
  radius                     corner radius scale, 1 = official, 0 = square corners
  palette.seed               seed color for Smart Palette #rrggbb; generates the full set of color tokens
  palette.variant            {paletteVariants} (default natural)
  palette.backdrop           average wallpaper color #rrggbb, used to check text contrast over translucent surfaces
  vars.<--property>          other CSS custom properties (also vars.dark.<--property> / vars.light.<--property>)
  wallpaper.image            image path (png/jpg/webp/avif/gif/svg)
  wallpaper.fit              {wallpaperFits}
  wallpaper.position         CSS background-position, e.g. "right bottom" (also the zoom anchor)
  wallpaper.blur             wallpaper blur, px
  wallpaper.dim              overlay strength 0–1
  wallpaper.overlay          overlay color (black by default in dark mode / white in light mode)
  wallpaper.scale            zoom factor 0.1–4 (1 = as-is), anchored at position
  wallpaper.saturate         saturation 0–4, 1 = no adjustment
  wallpaper.brightness       brightness 0–2, 1 = no adjustment
  wallpaper.contrast         contrast 0–2, 1 = no adjustment
  wallpaper.grayscale        grayscale 0–1, 0 = color
  wallpaper.dark.<field>     wallpaper settings that apply to dark mode only, e.g. wallpaper.dark.image; likewise for light
  glass.material             {materials} (Windows window material; on macOS mapped to native frost, none turns it off; ignored on Linux, where the window itself decides opacity)
  glass.opacity              surface opacity 0–1, 1 = official look
  glass.blur                 background blur of the main content area, px
  glass.regions.<region>.opacity  opacity of one region 0–1; regions: frame (window and sidebar) | main | card | input
  glass.regions.<region>.blur     background blur of one region, px (not supported for frame); regions without a value follow glass.opacity / glass.blur
  startup.background         splash screen background (color or gradient)
  startup.logo               splash screen logo image path
  startup.logoSize           splash screen logo size, px
  startup.animation          {startupAnimations} (rail = progress rail on the left edge that sweeps across the screen when full)
  darkTier                   name of a dark tier, e.g. "Warm Industrial Gray"; one of the tiers the theme declares in darkTiers
  decor.texture              off | light | full, industrial texture in the main content area
  decor.texture.sidebar      true | false, texture on the sidebar too
  decor.watermark            on | off, wordmark watermark in the main content area
  decor.watermark.style      solid | hatch, wordmark style
  decor.watermark.emblem     name of the emblem variant, e.g. "English"
  decor.mark                 on | off, brand mark above the new-task page title
  decor.buttons.texture      on | off, material on primary buttons
  decor.buttons.motion       true | false, button motion
  decor.cardLine             on | off, color band along the bottom edge of file cards
  decor.corners              on | off, small corner cuts on the input box
  pet.enabled                true | false (default false)
  pet.scale                  pet size {petScaleMin}–{petScaleMax} (default {petScaleFallback})
  pet.volume                 volume 0–1, 0 = muted
  pet.sound                  {petSounds} (rubber duck / sound effect 1)
  pet.bubble                 true | false, whether she speaks (bubbles on click and when she needs your attention)
  pet.tps                    true | false (default true), show the output speed tok/s in the bubble while the AI writes
  pet.desktop                true | false (default false), desktop mode: one global pet, visible even when ZCode is minimized; supported on Windows and macOS`,
    "cli.error.langMissing": "Option --lang needs a value: en or ru.",
    "cli.error.langInvalid": "Invalid value \"{value}\" for --lang; use en or ru.",
    "cli.error.unknownCommand": "Unknown command \"{command}\"",
    "cli.error.unknownKey": "Unknown key \"{key}\". Run `zcode-canvas help` to see the available keys.",
    "cli.error.permissionDenied": "No write permission: {path}",
    "cli.error.unknownReason": "unknown cause",
    "cli.error.invalidLanguageSetting": "Invalid value \"{value}\" for language; use auto, en or ru.",
    "cli.permission.win32": "  If ZCode is installed in a protected directory (such as Program Files), run the terminal as Administrator.",
    "cli.permission.linux":
      "  On Linux ZCode is usually installed in /opt/ZCode (owned by root); retry with sudo, e.g.: sudo zcode-canvas apply\n  (The runtime and configuration still go to your user directory, not under /root.)",
    "cli.permission.other": "  The ZCode location is not writable; retry with sudo, e.g.: sudo zcode-canvas apply",
    "cli.usage.set": "Usage: zcode-canvas set <key> <value>",
    "cli.usage.unset": "Usage: zcode-canvas unset <key>",
    "cli.usage.use": "Usage: zcode-canvas use <theme|none>",
    "cli.usage.new": "Usage: zcode-canvas new <id> (letters, digits, - and _ only)",
    "cli.usage.wallpaperImport": "Usage: zcode-canvas wallpaper import <project directory> [--preview]",
    "cli.usage.pet": "Usage: zcode-canvas pet <on|off>",
    "cli.set.invalidPetValue": "Invalid value \"{value}\" for {key}; run `zcode-canvas help` to see the allowed range.",
    "cli.set.paletteColor": "{key} needs a #rrggbb color, e.g. #5eead4",
    "cli.set.paletteVariant": "palette.variant must be one of {variants}",
    "cli.set.fileMissing": "File not found: {file}",
    "cli.set.removed": "✓ Removed {key}",
    "cli.set.assigned": "✓ {key} = {value}",
    "cli.decor.nameTooLong": "needs a name of at most 24 characters",
    "cli.decor.onOff": "must be on | off",
    "cli.decor.bool": "must be true | false",
    "cli.decor.oneOf": "must be {allowed}",
    "cli.outcome.applyReplaced": "✓ ZCode patched. Restart ZCode for the change to take effect.",
    "cli.outcome.applyPending":
      "✓ Ready to patch ZCode, but ZCode is running and app.asar is locked.\n  Quit ZCode completely from the tray (closing its window only minimizes it to the tray); a background helper will replace the file once ZCode exits, then start ZCode again.",
    "cli.outcome.restoreReplaced": "✓ Official app.asar restored. Restart ZCode for the change to take effect.",
    "cli.outcome.restorePending":
      "✓ Ready to restore the official app.asar, but ZCode is running and app.asar is locked.\n  Quit ZCode completely from the tray (closing its window only minimizes it to the tray); a background helper will replace the file once ZCode exits, then start ZCode again.",
    "cli.apply.runtimeInstalled": "✓ Runtime installed to {dir}",
    "cli.apply.zcodeLine": "  ZCode {version} @ {dir}",
    "cli.apply.signatureKept": "  Kept ZCode's official signature ({mb} MB, in {dir}); restore puts it back.",
    "cli.apply.unchanged": "✓ Patch is already up to date. Runtime updates take effect the next time ZCode starts.",
    "cli.restore.notPatched": "app.asar has no Canvas patch; nothing to restore.",
    "cli.restore.purged": "✓ Removed {home}",
    "cli.signature.developerId": "official Developer ID",
    "cli.signature.adhoc": "ad-hoc (re-signed by Canvas, not the official signature)",
    "cli.signature.unknown": "unreadable",
    "cli.signature.label": "Signature       {label}",
    "cli.signature.restored": "✓ ZCode's official signature is back. Computer Use works again after restarting ZCode.",
    "cli.signature.unfinished":
      "The previous attempt to put ZCode's official signature back did not finish, and returning to the ad-hoc signature also failed: {problem}\n  ZCode may fail to open; run manually: codesign --force --deep --sign - \"{dir}\"",
    "cli.signature.interruptedStatus":
      "! The previous attempt to put ZCode's official signature back did not finish; ZCode may fail to open. Run `zcode-canvas restore` or `zcode-canvas apply` to finish it.",
    "cli.signature.interrupted":
      "! The previous attempt to put ZCode's official signature back did not finish, and this attempt to return to the ad-hoc signature also failed: {detail}\n  ZCode may fail to open; run manually: codesign --force --deep --sign - \"{dir}\"",
    "cli.signature.couldNotRestore": "! Could not restore the official signature: {detail}",
    "cli.computerUse.hint":
      "! This ZCode.app is signed ad-hoc, and Computer Use (desktop control on macOS) only serves officially signed ZCode, so it is unavailable right now.\n",
    "cli.computerUse.restorable":
      "  Run `zcode-canvas restore` and restart ZCode: the signature and app.asar return to the official state, and Computer Use works again. You can run `apply` again whenever you like.",
    "cli.computerUse.noBackup":
      "  Canvas has no official signature for this install, so it cannot go back: reinstall the official ZCode, then run `zcode-canvas apply`; a later restore will bring back the signature too.",
    "cli.status.install": "ZCode install   {dir}",
    "cli.status.version": "ZCode version   {version}",
    "cli.status.patch": "Patch           {state}",
    "cli.status.patched": "installed (Canvas {version})",
    "cli.status.notInstalled": "not installed",
    "cli.status.pendingSwap": " (files will be replaced after ZCode exits)",
    "cli.status.runtime": "Runtime         {state}",
    "cli.status.runtimeValue": "{version} @ {path}",
    "cli.status.running": "ZCode running   {state}",
    "cli.status.yes": "yes",
    "cli.status.no": "no",
    "cli.status.canvas": "Canvas          {state}",
    "cli.status.canvasOn": "on",
    "cli.status.canvasOff": "off",
    "cli.status.theme": "Active theme    {theme}",
    "cli.status.noTheme": "(none)",
    "cli.status.applyHint": "\nRun `zcode-canvas apply` to install. If ZCode was just updated, run apply again as well.",
    "cli.themes.empty": "No themes found. Run `zcode-canvas apply` first.",
    "cli.themes.custom": " [custom]",
    "cli.themes.dark": " [dark]",
    "cli.themes.light": " [light]",
    "cli.themes.userDir": "\nCustom themes directory: {dir}",
    "cli.use.notFound": "No theme \"{id}\". Run `zcode-canvas themes` to list them.",
    "cli.use.invalid": "Theme \"{id}\" failed theme.json validation:\n  - {problems}",
    "cli.use.switched": "✓ Theme: {theme}",
    "cli.new.created": "✓ Created theme {dir}",
    "cli.new.hint": "  Edit theme.json, then run `zcode-canvas use {id}`.",
    "cli.wallpaper.imported": "✓ Imported still image: {destination}",
    "cli.wallpaper.source": "  Source: {source}",
    "cli.wallpaper.note":
      "  wallpaper.image has been updated; other settings are unchanged. The preview image is never used as the original.",
    "cli.open.requested": "✓ Asked the running ZCode to open the Canvas Appearance Center.",
    "cli.css.disabled": "Canvas is off (enabled=false).",
    "cli.css.empty": "/* The current settings produce no CSS */",
    "cli.css.material": "Window material: {material}",
    "cli.pet.off": "✓ Desktop pet turned off.",
    "cli.pet.on": "✓ Desktop pet turned on; she appears live while ZCode is running.",
    "cli.pet.canvasOff": "! Canvas is currently off (enabled=false); the pet will appear only after Canvas is turned on.",
    "cli.pet.noRuntimeAssets": "! The runtime has no pet assets yet: run `zcode-canvas apply` first, then restart ZCode.",
    "cli.wallpaper.importFailed": "Wallpaper Engine import failed: {message}",
    "cli.wallpaper.missingField": "project.json is missing the {label} file path",
    "cli.wallpaper.relativePath": "the {label} path must be relative to the project directory",
    "cli.wallpaper.outsideProject": "the {label} path points outside the project directory",
    "cli.wallpaper.fileMissing": "the {label} file does not exist: {value}",
    "cli.wallpaper.unsupportedFormat": "the {label} file is not a supported image format (supported: {formats}): {value}",
    "cli.wallpaper.needProject": "specify a Wallpaper Engine project directory",
    "cli.wallpaper.projectMissing": "project directory does not exist: {dir}",
    "cli.wallpaper.noProjectJson": "the project directory has no project.json",
    "cli.wallpaper.invalidProjectJson": "project.json is not valid JSON",
    "cli.wallpaper.imagePreviewNotNeeded":
      "an image project already has the original image entry and does not need --preview; import it directly",
    "cli.wallpaper.previewRequired":
      "a {type} project is not a still image; to import its still preview, pass --preview explicitly",
    "cli.wallpaper.unsupportedType":
      "unsupported project type {type}; only type=image is supported, or scene/video/web with --preview",
    "shared.look.ignoredNotColorToken": "ignored {label}.{key}: not a color token, move it to vars",
    "shared.look.ignoredUnsafeColor": "ignored unsafe value for {label}.{key}",
    "shared.look.ignoredInvalid": "ignored invalid {label}",
    "shared.look.invalidFormat": "theme \"{id}\": invalid format {format}",
    "shared.look.newerFormat":
      "theme \"{id}\" uses format {format}; this Canvas understands format {understood}, update zcode-canvas",
    "shared.look.unknownField": "theme \"{id}\": unknown field \"{key}\"",
    "shared.look.invalidModes": "theme \"{id}\": modes must be a list of \"dark\" / \"light\"",
    "shared.look.themeNotFound": "theme \"{id}\" not found",
    "shared.theme.invalidName": "invalid theme name",
    "shared.theme.invalidId": "invalid theme id {id}",
    "shared.theme.dirExists": "theme directory already exists: {dir}",
    "shared.theme.fileMissing": "theme file not found: {file}",
    "shared.theme.decorImageMissing": "could not find the decor image used by the theme, or its path is invalid: {stem}",
    "shared.theme.notUserTheme": "only a user theme can be saved in place",
    "installer.asar.unexpectedEndAt": "unexpected end of archive at byte {position}",
    "installer.asar.unexpectedEnd": "unexpected end of archive",
    "installer.asar.notArchive": "{path} is not a readable asar archive ({size} bytes, header {header}, json {json})",
    "installer.asar.unreadableHeader": "{path} has an unreadable asar header",
    "installer.asar.entryNotPacked": "entry is not packed in the archive",
    "installer.asar.entryOutsideData": "entry {offset}+{size} lies outside the data of {path}",
    "installer.asar.fileNotFound": "{file} not found in {path}",
    "installer.asar.canvasDirExists":
      "{path} already contains {dir}/, so a Canvas patch would overwrite it and a restore would lose it. Refusing to touch the archive; reinstall ZCode or point --zcode at another install.",
    "installer.asar.modifiedAfterPatch":
      "{path} was modified by something else after the Canvas patch. Rewriting it could corrupt the archive, so Canvas refuses to continue. Reinstall ZCode (or put back its official app.asar) first.",
    "installer.asar.noRoundTrip":
      "{path}: header does not round-trip byte for byte ({measured} vs {original}). Canvas could not guarantee a byte-identical restore for this archive; refusing to patch it.",
    "installer.asar.noPatch": "{path} carries no Canvas patch",
    "installer.asar.restoreMismatch": "restoring {path} did not reproduce the original archive byte for byte",
    "installer.integrity.binaryIncomplete": "binary file is incomplete",
    "installer.integrity.badMachO": "unrecognized Mach-O format of Electron Framework",
    "installer.integrity.badArchTable": "Electron Framework architecture table is incomplete",
    "installer.integrity.badSlice": "invalid Electron Framework architecture slice",
    "installer.integrity.overlapSlices": "Electron Framework architecture slices overlap",
    "installer.integrity.multipleFuseRecords": "multiple Electron fuse records found",
    "installer.integrity.noFuseRecord": "Electron fuse record not found",
    "installer.integrity.fuseRecordIncomplete": "Electron fuse record is incomplete",
    "installer.integrity.unsupportedFuseVersion": "unsupported Electron fuse format version {version}",
    "installer.integrity.unknownFuseState": "Electron fuse record contains an unknown state",
    "installer.integrity.fuseRemoved": "this Electron build has removed the ASAR integrity fuse",
    "installer.integrity.notRegularFile": "Electron binary path is not a regular file",
    "installer.integrity.stateUnknown":
      "Could not determine ZCode's ASAR integrity state: {detail}. Canvas has stopped the installation.",
    "installer.integrity.enabled":
      "ASAR integrity checking is enabled in this ZCode build; modifying app.asar may prevent ZCode from starting, so Canvas has stopped the installation.",
    "installer.signature.codesignExited": "codesign exited with status {status}",
    "installer.signature.infoPlistUnreadable":
      "Could not read the Info.plist of {bundle}, so its official signature cannot be kept. ZCode was not modified.",
    "installer.signature.noSignedFiles": "no signed files found inside",
    "installer.signature.backupMismatch": "content mismatch while backing up {path}",
    "installer.signature.keepFailed":
      "Could not keep the official signature of {bundle}, and patching would overwrite it (the backup needs about 200 MB): {error}\n  ZCode was not modified.",
    "installer.signature.corruptBackup": "the backup copy of {path} is damaged",
    "installer.signature.allOfficialNotSigned": "every file is already the official version, but the signature is not official",
    "installer.signature.stillNotOfficial": "the signature is still not official after putting it back",
    "installer.signature.failedKept": "{detail}; ZCode keeps its ad-hoc signature.",
    "installer.signature.failedResign":
      "{detail}; and could not return to the ad-hoc signature: {problem}. ZCode may fail to open; run manually: codesign --force --deep --sign - \"{bundle}\"",
    "installer.zcode.notFound.explicit": "No ZCode installation at {dir}",
    "installer.zcode.notFound.linux":
      "Could not find a ZCode rpm/deb/pacman installation (looked at /opt/ZCode and the `zcode` executable on PATH).{appImage} Pass --zcode <install dir> to override.",
    "installer.zcode.notFound.appImage":
      " AppImage installs are read-only and not supported ({path}); on Fedora install the .rpm package instead.",
    "installer.zcode.notFound.mac":
      "Could not find ZCode.app (looked at /Applications and ~/Applications). Pass --zcode <ZCode.app or its parent dir>.",
    "installer.zcode.notFound.other": "Could not find ZCode. Pass --zcode <install dir>.",
    "installer.zcode.appImageReadOnly":
      "AppImage installs are read-only and cannot be patched ({dir}); on Fedora install the .rpm package instead.",
    "installer.zcode.restoreOwnershipFailed":
      "! Could not return {home} to the invoking user: {error}\n  Run manually: sudo chown -R $(whoami): \"{home}\"",
    "installer.zcode.resignFailed":
      "app.asar was replaced, but re-signing failed — ZCode may refuse to start.\n  Run manually: codesign --force --deep --sign - \"{dir}\"\n{detail}",
    "installer.zcode.resignVerifyFailed": "signature does not verify after re-sign: {detail}",
    "installer.zcode.changedDuringIntegrity": "ZCode changed during the integrity check",
    "installer.zcode.verificationFailed": "verification failed for {file}",
  },
  ru: {
    "cli.help": `ZCode Canvas {version} — темы / обои / матовое стекло / экран запуска для официального ZCode

Использование: zcode-canvas <команда> [параметры]

  status                 Показать состояние установки ZCode, патча и текущей темы
  apply                  Установить рантайм и пропатчить ZCode (после обновления ZCode выполните снова)
  restore [--purge]      Восстановить официальный app.asar; --purge также удаляет ~/.zcode-canvas
  themes                 Вывести список доступных тем
  use <тема|none>        Переключить тему (применяется сразу, пока ZCode запущен)
  set <ключ> <значение>  Изменить один параметр, например: set wallpaper.image ~/pic.jpg
  unset <ключ>           Удалить параметр (можно целую группу, например wallpaper) — вернётся значение темы по умолчанию
  new <id>               Создать новую тему из текущих настроек (используемые изображения будут скопированы)
  wallpaper import <каталог> [--preview]
                         Импортировать локальное статичное изображение Wallpaper Engine (превью нужно выбирать явно)
  css                    Вывести сгенерированный CSS
  open                   Открыть Центр оформления Canvas (если ZCode запущен) или каталог конфигурации
  pet <on|off>           Включить/выключить настольного питомца: лисичку в углу окна, которая меняется, пока ИИ думает, работает, ждёт ответа, завершает или ошибается

Общие параметры:
  --zcode <каталог>      Каталог установки ZCode (по умолчанию ищется автоматически; в macOS можно передать каталог с ZCode.app)
  --lang <en|ru>         Язык интерфейса на этот запуск (важнее ZCODE_CANVAS_LANG и config.language)

Настраиваемые ключи:
  enabled                    true | false
  language                   auto | en | ru (auto — следовать системной локали)
  theme                      id темы
  accent                     акцентный цвет, например #7c5cff (также accent.dark / accent.light)
  colors.dark.<token>        токен тёмного режима, например colors.dark.sidebar "#101418"
  colors.light.<token>       токен светлого режима
  radius                     множитель скругления, 1 = как в официальной версии, 0 = прямые углы
  palette.seed               исходный цвет Умной палитры #rrggbb; из него генерируется полный набор цветовых токенов
  palette.variant            {paletteVariants} (по умолчанию natural)
  palette.backdrop           средний цвет обоев #rrggbb; используется для проверки контраста текста на полупрозрачных поверхностях
  vars.<--свойство>          прочие пользовательские CSS-свойства (также vars.dark.<--свойство> / vars.light.<--свойство>)
  wallpaper.image            путь к изображению (png/jpg/webp/avif/gif/svg)
  wallpaper.fit              {wallpaperFits}
  wallpaper.position         CSS background-position, например "right bottom" (он же точка привязки масштаба)
  wallpaper.blur             размытие обоев, px
  wallpaper.dim              сила оверлея 0–1
  wallpaper.overlay          цвет оверлея (по умолчанию чёрный в тёмном режиме / белый в светлом)
  wallpaper.scale            множитель масштаба 0.1–4 (1 = как есть), с привязкой к position
  wallpaper.saturate         насыщенность 0–4, 1 = без изменений
  wallpaper.brightness       яркость 0–2, 1 = без изменений
  wallpaper.contrast         контрастность 0–2, 1 = без изменений
  wallpaper.grayscale        оттенки серого 0–1, 0 = цветное
  wallpaper.dark.<поле>      настройки обоев только для тёмного режима, например wallpaper.dark.image; для светлого аналогично
  glass.material             {materials} (материал окна Windows; в macOS преобразуется в нативное матовое стекло, none отключает; в Linux игнорируется — прозрачность определяет само окно)
  glass.opacity              непрозрачность поверхностей интерфейса 0–1, 1 = официальный вид
  glass.blur                 размытие фона основной области, px
  glass.regions.<регион>.opacity  непрозрачность одного региона 0–1; регионы: frame (окно и боковая панель) | main | card | input
  glass.regions.<регион>.blur     размытие фона одного региона, px (для frame не поддерживается); регионы без значения следуют glass.opacity / glass.blur
  startup.background         фон экрана запуска (цвет или градиент)
  startup.logo               путь к изображению логотипа на экране запуска
  startup.logoSize           размер логотипа на экране запуска, px
  startup.animation          {startupAnimations} (rail = полоса прогресса у левого края, которая, заполнившись, проходит по всему экрану)
  darkTier                   имя тёмного уровня, например "Warm Industrial Gray"; одно из объявленных темой в darkTiers
  decor.texture              off | light | full, индустриальная текстура в основной области
  decor.texture.sidebar      true | false, текстура также в боковой панели
  decor.watermark            on | off, водяной знак (wordmark) в основной области
  decor.watermark.style      solid | hatch, стиль водяного знака
  decor.watermark.emblem     имя варианта эмблемы, например "English"
  decor.mark                 on | off, фирменный знак над заголовком страницы новой задачи
  decor.buttons.texture      on | off, материал основных кнопок
  decor.buttons.motion       true | false, анимация кнопок
  decor.cardLine             on | off, цветная полоса по нижнему краю карточек файлов
  decor.corners              on | off, небольшие скосы углов поля ввода
  pet.enabled                true | false (по умолчанию false)
  pet.scale                  размер питомца {petScaleMin}–{petScaleMax} (по умолчанию {petScaleFallback})
  pet.volume                 громкость 0–1, 0 = без звука
  pet.sound                  {petSounds} (резиновая уточка / звук 1)
  pet.bubble                 true | false, говорить ли (облачка при клике и когда нужно ваше внимание)
  pet.tps                    true | false (по умолчанию true), показывать в облачке скорость вывода tok/s, пока ИИ пишет
  pet.desktop                true | false (по умолчанию false), режим рабочего стола: одна глобальная, видна даже при свёрнутом ZCode; поддерживается в Windows и macOS`,
    "cli.error.langMissing": "Для --lang требуется значение: en или ru.",
    "cli.error.langInvalid": "Недопустимое значение \"{value}\" для --lang; используйте en или ru.",
    "cli.error.unknownCommand": "Неизвестная команда \"{command}\"",
    "cli.error.unknownKey": "Неизвестный ключ \"{key}\". Запустите `zcode-canvas help`, чтобы увидеть доступные ключи.",
    "cli.error.permissionDenied": "Нет прав на запись: {path}",
    "cli.error.unknownReason": "причина неизвестна",
    "cli.error.invalidLanguageSetting": "Недопустимое значение \"{value}\" для language; используйте auto, en или ru.",
    "cli.permission.win32":
      "  Если ZCode установлен в защищённый каталог (например, Program Files), запустите терминал от имени администратора.",
    "cli.permission.linux":
      "  В Linux ZCode обычно установлен в /opt/ZCode (принадлежит root); повторите с sudo, например: sudo zcode-canvas apply\n  (Рантайм и конфигурация всё равно будут установлены в ваш домашний каталог, а не в /root.)",
    "cli.permission.other": "  Каталог ZCode недоступен для записи; повторите с sudo, например: sudo zcode-canvas apply",
    "cli.usage.set": "Использование: zcode-canvas set <ключ> <значение>",
    "cli.usage.unset": "Использование: zcode-canvas unset <ключ>",
    "cli.usage.use": "Использование: zcode-canvas use <тема|none>",
    "cli.usage.new": "Использование: zcode-canvas new <id> (только буквы, цифры, - и _)",
    "cli.usage.wallpaperImport": "Использование: zcode-canvas wallpaper import <каталог проекта> [--preview]",
    "cli.usage.pet": "Использование: zcode-canvas pet <on|off>",
    "cli.set.invalidPetValue":
      "Недопустимое значение \"{value}\" для {key}; запустите `zcode-canvas help`, чтобы увидеть допустимый диапазон.",
    "cli.set.paletteColor": "{key}: нужен цвет в формате #rrggbb, например #5eead4",
    "cli.set.paletteVariant": "palette.variant может быть только одним из: {variants}",
    "cli.set.fileMissing": "Файл не найден: {file}",
    "cli.set.removed": "✓ Удалено: {key}",
    "cli.set.assigned": "✓ {key} = {value}",
    "cli.decor.nameTooLong": "требуется название не длиннее 24 символов",
    "cli.decor.onOff": "должно быть on | off",
    "cli.decor.bool": "должно быть true | false",
    "cli.decor.oneOf": "должно быть {allowed}",
    "cli.outcome.applyReplaced": "✓ Патч ZCode применён. Перезапустите ZCode, чтобы изменения вступили в силу.",
    "cli.outcome.applyPending":
      "✓ Патч ZCode готов к применению, но ZCode запущен, и app.asar занят.\n  Полностью выйдите из ZCode через трей (закрытие окна лишь сворачивает его в трей); фоновый помощник заменит файл после выхода ZCode, после чего снова запустите ZCode.",
    "cli.outcome.restoreReplaced": "✓ Официальный app.asar восстановлен. Перезапустите ZCode, чтобы изменения вступили в силу.",
    "cli.outcome.restorePending":
      "✓ Официальный app.asar готов к восстановлению, но ZCode запущен, и app.asar занят.\n  Полностью выйдите из ZCode через трей (закрытие окна лишь сворачивает его в трей); фоновый помощник заменит файл после выхода ZCode, после чего снова запустите ZCode.",
    "cli.apply.runtimeInstalled": "✓ Рантайм установлен в {dir}",
    "cli.apply.zcodeLine": "  ZCode {version} @ {dir}",
    "cli.apply.signatureKept":
      "  Официальная подпись ZCode сохранена ({mb} MB, в {dir}); restore вернёт её на место.",
    "cli.apply.unchanged": "✓ Патч уже актуален. Обновления рантайма вступят в силу при следующем запуске ZCode.",
    "cli.restore.notPatched": "В app.asar нет патча Canvas, восстанавливать нечего.",
    "cli.restore.purged": "✓ Удалено: {home}",
    "cli.signature.developerId": "официальная Developer ID",
    "cli.signature.adhoc": "ad-hoc (переподписана Canvas, не официальная подпись)",
    "cli.signature.unknown": "не удалось прочитать",
    "cli.signature.label": "Подпись         {label}",
    "cli.signature.restored": "✓ Официальная подпись ZCode возвращена. После перезапуска ZCode Computer Use снова работает.",
    "cli.signature.unfinished":
      "Прошлая попытка вернуть официальную подпись ZCode не завершилась, а вернуться к ad-hoc-подписи тоже не удалось: {problem}\n  ZCode может не открыться; выполните вручную: codesign --force --deep --sign - \"{dir}\"",
    "cli.signature.interruptedStatus":
      "! Прошлая попытка вернуть официальную подпись ZCode не завершилась; ZCode может не открыться. Запустите `zcode-canvas restore` или `zcode-canvas apply`, чтобы завершить её.",
    "cli.signature.interrupted":
      "! Прошлая попытка вернуть официальную подпись ZCode не завершилась, и эта попытка вернуться к ad-hoc-подписи тоже не удалась: {detail}\n  ZCode может не открыться; выполните вручную: codesign --force --deep --sign - \"{dir}\"",
    "cli.signature.couldNotRestore": "! Не удалось вернуть официальную подпись: {detail}",
    "cli.computerUse.hint":
      "! Этот ZCode.app подписан ad-hoc, а Computer Use (управление компьютером в macOS) работает только с официально подписанным ZCode, поэтому сейчас он недоступен.\n",
    "cli.computerUse.restorable":
      "  Запустите `zcode-canvas restore` и перезапустите ZCode: подпись и app.asar вернутся к официальному состоянию, и Computer Use снова заработает. После этого в любой момент можно снова выполнить `apply`.",
    "cli.computerUse.noBackup":
      "  У Canvas нет официальной подписи этой установки, вернуться уже нельзя: переустановите официальный ZCode, затем выполните `zcode-canvas apply`, и последующий restore вернёт подпись вместе с app.asar.",
    "cli.status.install": "Каталог ZCode   {dir}",
    "cli.status.version": "Версия ZCode    {version}",
    "cli.status.patch": "Патч            {state}",
    "cli.status.patched": "установлен (Canvas {version})",
    "cli.status.notInstalled": "не установлен",
    "cli.status.pendingSwap": " (файлы заменятся после выхода ZCode)",
    "cli.status.runtime": "Рантайм         {state}",
    "cli.status.runtimeValue": "{version} @ {path}",
    "cli.status.running": "ZCode запущен    {state}",
    "cli.status.yes": "да",
    "cli.status.no": "нет",
    "cli.status.canvas": "Canvas          {state}",
    "cli.status.canvasOn": "включён",
    "cli.status.canvasOff": "выключен",
    "cli.status.theme": "Текущая тема    {theme}",
    "cli.status.noTheme": "(нет)",
    "cli.status.applyHint":
      "\nЗапустите `zcode-canvas apply` для установки. Если ZCode только что обновился, снова выполните apply.",
    "cli.themes.empty": "Темы не найдены. Сначала запустите `zcode-canvas apply`.",
    "cli.themes.custom": " [пользовательская]",
    "cli.themes.dark": " [тёмная]",
    "cli.themes.light": " [светлая]",
    "cli.themes.userDir": "\nКаталог пользовательских тем: {dir}",
    "cli.use.notFound": "Тема \"{id}\" не найдена. Запустите `zcode-canvas themes`, чтобы увидеть список.",
    "cli.use.invalid": "Тема \"{id}\" не прошла проверку theme.json:\n  - {problems}",
    "cli.use.switched": "✓ Тема: {theme}",
    "cli.new.created": "✓ Тема создана: {dir}",
    "cli.new.hint": "  Отредактируйте theme.json, затем запустите `zcode-canvas use {id}`.",
    "cli.wallpaper.imported": "✓ Импортировано статичное изображение: {destination}",
    "cli.wallpaper.source": "  Источник: {source}",
    "cli.wallpaper.note":
      "  Поле wallpaper.image обновлено; остальные настройки не изменены. Изображение предпросмотра никогда не используется как исходное.",
    "cli.open.requested": "✓ Отправлен запрос: запущенный ZCode откроет Центр оформления Canvas.",
    "cli.css.disabled": "Canvas выключен (enabled=false).",
    "cli.css.empty": "/* Текущие настройки не создают CSS */",
    "cli.css.material": "Материал окна: {material}",
    "cli.pet.off": "✓ Настольный питомец выключен.",
    "cli.pet.on": "✓ Настольный питомец включён; она сразу появится в работающем ZCode.",
    "cli.pet.canvasOff": "! Canvas сейчас выключен (enabled=false); питомец появится только после включения Canvas.",
    "cli.pet.noRuntimeAssets":
      "! В рантайме ещё нет ресурсов питомца: сначала запустите `zcode-canvas apply`, затем перезапустите ZCode.",
    "cli.wallpaper.importFailed": "Ошибка импорта из Wallpaper Engine: {message}",
    "cli.wallpaper.missingField": "в project.json не указан путь к файлу {label}",
    "cli.wallpaper.relativePath": "путь к файлу {label} должен быть относительным внутри каталога проекта",
    "cli.wallpaper.outsideProject": "путь к файлу {label} выходит за пределы каталога проекта",
    "cli.wallpaper.fileMissing": "файл {label} не найден: {value}",
    "cli.wallpaper.unsupportedFormat":
      "файл {label} имеет неподдерживаемый формат изображения (поддерживаются: {formats}): {value}",
    "cli.wallpaper.needProject": "укажите каталог проекта Wallpaper Engine",
    "cli.wallpaper.projectMissing": "каталог проекта не существует: {dir}",
    "cli.wallpaper.noProjectJson": "в каталоге проекта нет project.json",
    "cli.wallpaper.invalidProjectJson": "project.json не является корректным JSON",
    "cli.wallpaper.imagePreviewNotNeeded":
      "у проекта image уже есть исходное изображение, --preview не нужен; импортируйте напрямую",
    "cli.wallpaper.previewRequired":
      "проект {type} не является статичным изображением; чтобы импортировать его статичное превью, явно укажите --preview",
    "cli.wallpaper.unsupportedType":
      "неподдерживаемый тип проекта {type}; поддерживается только type=image или scene/video/web с --preview",
    "shared.look.ignoredNotColorToken": "пропущено {label}.{key}: это не цветовой токен, перенесите его в vars",
    "shared.look.ignoredUnsafeColor": "пропущено небезопасное значение для {label}.{key}",
    "shared.look.ignoredInvalid": "пропущено недопустимое значение {label}",
    "shared.look.invalidFormat": "тема \"{id}\": недопустимый формат {format}",
    "shared.look.newerFormat":
      "тема \"{id}\" использует формат {format}; этот Canvas понимает формат {understood} — обновите zcode-canvas",
    "shared.look.unknownField": "тема \"{id}\": неизвестное поле \"{key}\"",
    "shared.look.invalidModes": "тема \"{id}\": modes должен быть списком из \"dark\" / \"light\"",
    "shared.look.themeNotFound": "тема \"{id}\" не найдена",
    "shared.theme.invalidName": "недопустимое название темы",
    "shared.theme.invalidId": "недопустимый id темы {id}",
    "shared.theme.dirExists": "каталог темы уже существует: {dir}",
    "shared.theme.fileMissing": "файл темы не найден: {file}",
    "shared.theme.decorImageMissing":
      "не удалось найти декоративное изображение темы или путь к нему недопустим: {stem}",
    "shared.theme.notUserTheme": "на месте можно сохранить только пользовательскую тему",
    "installer.asar.unexpectedEndAt": "неожиданный конец архива на байте {position}",
    "installer.asar.unexpectedEnd": "неожиданный конец архива",
    "installer.asar.notArchive": "{path} не читается как архив asar ({size} байт, заголовок {header}, json {json})",
    "installer.asar.unreadableHeader": "{path}: заголовок asar не читается",
    "installer.asar.entryNotPacked": "запись не упакована в архив",
    "installer.asar.entryOutsideData": "запись {offset}+{size} выходит за пределы данных {path}",
    "installer.asar.fileNotFound": "{file} не найден в {path}",
    "installer.asar.canvasDirExists":
      "{path} уже содержит {dir}/: патч Canvas перезапишет её, а restore потеряет. Отказываюсь изменять архив; переустановите ZCode или укажите другой каталог в --zcode.",
    "installer.asar.modifiedAfterPatch":
      "{path} был изменён чем-то ещё после применения патча Canvas. Перезапись может повредить архив, поэтому Canvas отказывается продолжать. Сначала переустановите ZCode (или верните его официальный app.asar).",
    "installer.asar.noRoundTrip":
      "{path}: заголовок не воспроизводится байт в байт ({measured} vs {original}). Canvas не может гарантировать побайтово идентичное восстановление этого архива; отказываюсь патчить его.",
    "installer.asar.noPatch": "{path} не содержит патча Canvas",
    "installer.asar.restoreMismatch": "восстановление {path} не дало исходный архив байт в байт",
    "installer.integrity.binaryIncomplete": "двоичный файл неполный",
    "installer.integrity.badMachO": "не удалось распознать формат Mach-O у Electron Framework",
    "installer.integrity.badArchTable": "таблица архитектур Electron Framework неполная",
    "installer.integrity.badSlice": "недопустимый фрагмент архитектуры Electron Framework",
    "installer.integrity.overlapSlices": "фрагменты архитектур Electron Framework перекрываются",
    "installer.integrity.multipleFuseRecords": "найдено несколько записей Electron fuse",
    "installer.integrity.noFuseRecord": "запись Electron fuse не найдена",
    "installer.integrity.fuseRecordIncomplete": "запись Electron fuse неполная",
    "installer.integrity.unsupportedFuseVersion": "неподдерживаемая версия формата Electron fuse: {version}",
    "installer.integrity.unknownFuseState": "запись Electron fuse содержит неизвестное состояние",
    "installer.integrity.fuseRemoved": "в этой сборке Electron переключатель проверки целостности ASAR удалён",
    "installer.integrity.notRegularFile": "путь к двоичному файлу Electron не является обычным файлом",
    "installer.integrity.stateUnknown":
      "Не удалось определить состояние проверки целостности ASAR в ZCode: {detail}. Установка Canvas остановлена.",
    "installer.integrity.enabled":
      "В этой сборке ZCode включена проверка целостности ASAR; изменение app.asar может помешать запуску ZCode, поэтому установка Canvas остановлена.",
    "installer.signature.codesignExited": "codesign завершился со статусом {status}",
    "installer.signature.infoPlistUnreadable":
      "Не удалось прочитать Info.plist в {bundle}, поэтому сохранить официальную подпись нельзя. ZCode не изменён.",
    "installer.signature.noSignedFiles": "подписанные файлы не найдены",
    "installer.signature.backupMismatch": "содержимое не совпало при резервном копировании {path}",
    "installer.signature.keepFailed":
      "Не удалось сохранить официальную подпись {bundle}, а патч её перезапишет (для резервной копии нужно около 200 MB): {error}\n  ZCode не изменён.",
    "installer.signature.corruptBackup": "резервная копия {path} повреждена",
    "installer.signature.allOfficialNotSigned": "все файлы уже официальные, но подпись не является официальной",
    "installer.signature.stillNotOfficial": "после восстановления подпись всё ещё не официальная",
    "installer.signature.failedKept": "{detail}; ZCode остаётся с ad-hoc-подписью.",
    "installer.signature.failedResign":
      "{detail}; а вернуться к ad-hoc-подписи тоже не удалось: {problem}. ZCode может не открыться; выполните вручную: codesign --force --deep --sign - \"{bundle}\"",
    "installer.zcode.notFound.explicit": "ZCode не найден в {dir}",
    "installer.zcode.notFound.linux":
      "Не удалось найти установку ZCode из rpm/deb/pacman (проверены /opt/ZCode и исполняемый файл `zcode` в PATH).{appImage} Укажите --zcode <каталог установки>, чтобы переопределить.",
    "installer.zcode.notFound.appImage":
      " Установки AppImage доступны только для чтения и не поддерживаются ({path}); в Fedora установите пакет .rpm.",
    "installer.zcode.notFound.mac":
      "Не удалось найти ZCode.app (проверены /Applications и ~/Applications). Укажите --zcode <ZCode.app или его родительский каталог>.",
    "installer.zcode.notFound.other": "Не удалось найти ZCode. Укажите --zcode <каталог установки>.",
    "installer.zcode.appImageReadOnly":
      "Установки AppImage доступны только для чтения, их нельзя патчить ({dir}); в Fedora установите пакет .rpm.",
    "installer.zcode.restoreOwnershipFailed":
      "! Не удалось вернуть {home} вызвавшему пользователю: {error}\n  Выполните вручную: sudo chown -R $(whoami): \"{home}\"",
    "installer.zcode.resignFailed":
      "app.asar был заменён, но переподписать не удалось — ZCode может отказаться запускаться.\n  Выполните вручную: codesign --force --deep --sign - \"{dir}\"\n{detail}",
    "installer.zcode.resignVerifyFailed": "подпись не проходит проверку после переподписи: {detail}",
    "installer.zcode.changedDuringIntegrity": "ZCode изменился во время проверки целостности",
    "installer.zcode.verificationFailed": "проверка не пройдена для {file}",
  },
} as const;
