import { app, BrowserWindow, dialog, ipcMain } from "electron";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";

let mainWindow: BrowserWindow | null = null;
let selectedLibraryRoot: string | null = null;
const mediaExtensions = new Set([".mp4", ".mkv", ".mov", ".avi", ".webm", ".m4v", ".mpg", ".mpeg", ".ts", ".m2ts"]);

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

ipcMain.handle("media:choose-folder", async () => {
  const result = await dialog.showOpenDialog(mainWindow!, { properties: ["openDirectory"] });
  if (result.canceled || !result.filePaths[0]) return null;
  selectedLibraryRoot = result.filePaths[0];
  return selectedLibraryRoot;
});
ipcMain.handle("media:scan-selected-folder", async () => {
  if (!selectedLibraryRoot) throw new Error("Choose a library folder first");
  return scanFolder(selectedLibraryRoot);
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440, height: 920, minWidth: 1000, minHeight: 680,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  const url = app.isPackaged
    ? (process.env.ZEMBORA_WEB_URL || "https://zembora-live-tv.vercel.app")
    : "http://localhost:3000";
  void mainWindow.loadURL(url);
}
app.whenReady().then(createWindow);
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
