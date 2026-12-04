import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("zemboraMedia", {
  chooseFolder: () => ipcRenderer.invoke("media:choose-folder"),
  scanSelectedFolder: () => ipcRenderer.invoke("media:scan-selected-folder")
});
