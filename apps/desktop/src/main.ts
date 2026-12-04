import { app, BrowserWindow, dialog, ipcMain } from "electron";
import { mkdir, readFile, readdir, rename, stat, statfs, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { createHash } from "node:crypto";

const execFileAsync = promisify(execFile);
let mainWindow: BrowserWindow | null = null;
let selectedLibraryRoot: string | null = null;
const mediaExtensions = new Set([".mp4", ".mkv", ".mov", ".avi", ".webm", ".m4v", ".mpg", ".mpeg", ".ts", ".m2ts"]);

type VolumeInfo = { root: string; label: string; driveType: "fixed" | "removable" | "network" | "unknown"; totalBytes: number; freeBytes: number; isOnline: boolean };
type CatalogItem = { id: string; name: string; path: string; size: number; modifiedAt: string; mediaType: string };

async function listVolumes(): Promise<VolumeInfo[]> {
  if (process.platform === "win32") {
    try {
      const script = "Get-CimInstance Win32_LogicalDisk | Select-Object DeviceID,VolumeName,DriveType,Size,FreeSpace | ConvertTo-Json -Compress";
      const { stdout } = await execFileAsync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], { timeout: 10000, maxBuffer: 1024 * 1024 });
      const raw = JSON.parse(stdout.trim());
      const rows = Array.isArray(raw) ? raw : [raw];
      return rows.map((d: any) => ({ root: String(d.DeviceID) + "\\", label: d.VolumeName || String(d.DeviceID), driveType: d.DriveType === 2 ? "removable" : d.DriveType === 3 ? "fixed" : d.DriveType === 4 ? "network" : "unknown", totalBytes: Number(d.Size || 0), freeBytes: Number(d.FreeSpace || 0), isOnline: true }));
    } catch { /* fall back to common drive roots */ }
  }
  const roots = process.platform === "win32" ? ["C:\\", "D:\\"] : ["/"];
  const volumes: VolumeInfo[] = [];
  for (const root of roots) {
    try {
      const fs = await statfs(root);
      volumes.push({ root, label: root, driveType: "unknown", totalBytes: Number(fs.blocks) * Number(fs.bsize), freeBytes: Number(fs.bavail) * Number(fs.bsize), isOnline: true });
    } catch { /* volume is not mounted */ }
  }
  return volumes;
}

async function readCatalog(): Promise<CatalogItem[]> {
  try { return JSON.parse(await readFile(path.join(app.getPath("userData"), "media-catalog.json"), "utf8")) as CatalogItem[]; }
  catch { return []; }
}

async function saveCatalog(items: CatalogItem[]) {
  const target = path.join(app.getPath("userData"), "media-catalog.json");
  const temporary = target + ".tmp";
  await writeFile(temporary, JSON.stringify(items, null, 2), "utf8");
  await rename(temporary, target);
}

async function scanFolder(root: string) {
  const results: Array<{ name: string; path: string; size: number; modifiedAt: string }> = [];
  const queue = [root];
  while (queue.length && results.length < 10000) {
    const current = queue.shift()!;
    let entries;
    try { entries = await readdir(current, { withFileTypes: true }); } catch { continue; }
    for (const entry of entries) {
      if (entry.name.startsWith("$") || entry.name === "System Volume Information" || entry.name === "$RECYCLE.BIN") continue;
      const fullPath = path.join(current, entry.name);
      try {
        if (entry.isDirectory()) queue.push(fullPath);
        else if (entry.isFile() && mediaExtensions.has(path.extname(entry.name).toLowerCase())) {
          const info = await stat(fullPath);
          results.push({ name: entry.name, path: fullPath, size: info.size, modifiedAt: info.mtime.toISOString() });
        }
      } catch { /* a removable disk or protected folder may disappear during scan */ }
    }
  }
  return results;
}

ipcMain.handle("catalog:get", () => readCatalog());
ipcMain.handle("storage:list-volumes", () => listVolumes());
ipcMain.handle("media:create-library-folders", async () => {
  if (!selectedLibraryRoot) throw new Error("Choose a library destination folder first");
  const names = ["Library/Films", "Library/TV/Series", "Library/MusicVideos", "Library/Programs", "Recordings/Live", "Exports", "Backups"];
  const created: string[] = [];
  for (const name of names) { const target = path.join(selectedLibraryRoot, "ZemboraMedia", name); await mkdir(target, { recursive: true }); created.push(target); }
  return created;
});
ipcMain.handle("media:choose-folder", async () => {
  const result = await dialog.showOpenDialog(mainWindow!, { properties: ["openDirectory"] });
  if (result.canceled || !result.filePaths[0]) return null;
  selectedLibraryRoot = result.filePaths[0];
  return selectedLibraryRoot;
});
ipcMain.handle("media:scan-selected-folder", async () => {
  if (!selectedLibraryRoot) throw new Error("Choose a library folder first");
  const found = await scanFolder(selectedLibraryRoot);
  const catalog = await readCatalog();
  const byPath = new Map(catalog.map(item => [item.path, item]));
  for (const file of found) {
    const id = createHash("sha256").update(file.path.toLowerCase() + "|" + file.size + "|" + file.modifiedAt).digest("hex").slice(0, 32);
    const ext = path.extname(file.name).toLowerCase();
    const mediaType = /\\.(mkv|mp4|mov|avi|webm|m4v|mpg|mpeg|ts|m2ts)$/.test(ext) ? "video" : "other";
    byPath.set(file.path, { id, ...file, mediaType });
  }
  const next = Array.from(byPath.values());
  await saveCatalog(next);
  return next;
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440, height: 920, minWidth: 1000, minHeight: 680,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  const url = app.isPackaged
    ? (process.env.ZEMBORA_WEB_URL || "https://zembora-live-tv-levy-0ed7.vercel.app")
    : "http://localhost:3000";
  void mainWindow.loadURL(url);
}
app.whenReady().then(createWindow);
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
