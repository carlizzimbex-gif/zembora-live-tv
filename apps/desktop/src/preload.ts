import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("zemboraMedia", {
  chooseFolder: () => ipcRenderer.invoke("media:choose-folder"),
  scanFolder: (folder: string) => ipcRenderer.invoke("media:scan-folder", folder)
});
