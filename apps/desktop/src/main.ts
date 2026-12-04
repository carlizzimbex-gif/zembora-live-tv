import { app, BrowserWindow, dialog, ipcMain } from "electron";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";

let mainWindow: BrowserWindow | null = null;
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
      } catch { /* removable disk or protected folder may disappear during scan */ }
    }
  }
  return results;
}

ipcMain.handle("media:choose-folder", async () => {
  const result = await dialog.showOpenDialog(mainWindow!, { properties: ["openDirectory"] });
  if (result.canceled || !result.filePaths[0]) return null;
  return result.filePaths[0];
});
ipcMain.handle("media:scan-folder", async (_event, folder: string) => {
  if (typeof folder !== "string" || !path.isAbsolute(folder)) throw new Error("Invalid library folder");
  return scanFolder(folder);
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440, height: 920, minWidth: 1000, minHeight: 680,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  const url = process.env.ZEMBORA_WEB_URL || "http://localhost:3000";
  void mainWindow.loadURL(url);
}
app.whenReady().then(createWindow);
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
