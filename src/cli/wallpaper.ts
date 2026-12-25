import { existsSync, readFileSync, statSync } from "node:fs";
import { basename, extname, isAbsolute, join, relative, resolve } from "node:path";
import { t } from "../shared/i18n.ts";
import { readConfig, writeConfigAtomic, type CanvasConfig } from "../shared/look.ts";
import { storeWallpaper, WALLPAPER_EXTENSIONS, withUnobscuredOverlay } from "../shared/wallpaper-store.ts";

const PREVIEW_TYPES = new Set(["scene", "video", "web"]);

export interface WallpaperImportResult {
  source: string;
  destination: string;
  config: CanvasConfig;
}

function fail(message: string): never {
  throw new Error(t("cli.wallpaper.importFailed", { message }));
}

function projectFile(projectDir: string, value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) fail(t("cli.wallpaper.missingField", { label }));
  if (isAbsolute(value) || value.includes("\\") || value.split("/").some((part) => part === "..")) {
    fail(t("cli.wallpaper.relativePath", { label }));
  }
  const file = resolve(projectDir, value);
  const rel = relative(resolve(projectDir), file);
  if (!rel || rel.startsWith("..") || isAbsolute(rel)) fail(t("cli.wallpaper.outsideProject", { label }));
  if (!existsSync(file) || !statSync(file).isFile()) fail(t("cli.wallpaper.fileMissing", { label, value }));
  const extension = extname(file).toLowerCase();
  if (!WALLPAPER_EXTENSIONS.includes(extension)) {
    const formats = WALLPAPER_EXTENSIONS.map((ext) => ext.slice(1)).join("/");
    fail(t("cli.wallpaper.unsupportedFormat", { label, formats, value }));
  }
  return file;
}

/** Import only a user-selected, local Wallpaper Engine image or preview. */
export function importWallpaper(projectDirectory: string, home: string, preview = false): WallpaperImportResult {
  if (!projectDirectory) fail(t("cli.wallpaper.needProject"));
  const projectDir = resolve(projectDirectory);
  if (!existsSync(projectDir) || !statSync(projectDir).isDirectory())
    fail(t("cli.wallpaper.projectMissing", { dir: projectDirectory }));
  const manifestPath = join(projectDir, "project.json");
  if (!existsSync(manifestPath)) fail(t("cli.wallpaper.noProjectJson"));
  let manifest: { type?: unknown; file?: unknown; preview?: unknown };
  try {
    manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as typeof manifest;
  } catch {
    fail(t("cli.wallpaper.invalidProjectJson"));
  }

  const type = typeof manifest.type === "string" ? manifest.type.toLowerCase() : "";
  let source: string;
  if (type === "image") {
    if (preview) fail(t("cli.wallpaper.imagePreviewNotNeeded"));
    source = projectFile(projectDir, manifest.file, "image");
  } else if (PREVIEW_TYPES.has(type)) {
    if (!preview) fail(t("cli.wallpaper.previewRequired", { type }));
    source = projectFile(projectDir, manifest.preview, "preview");
  } else {
    fail(t("cli.wallpaper.unsupportedType", { type: JSON.stringify(manifest.type) ?? "undefined" }));
  }

  const destination = storeWallpaper(source, home, [basename(projectDir)]);
  const config = readConfig(home);
  config.wallpaper = withUnobscuredOverlay({ ...(config.wallpaper ?? {}), image: destination });
  writeConfigAtomic(home, config);
  return { source, destination, config };
}
