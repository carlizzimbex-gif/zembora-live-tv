import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("zemboraMedia", {
  listVolumes: () => ipcRenderer.invoke("storage:list-volumes"),
  chooseFolder: () => ipcRenderer.invoke("media:choose-folder"),
  scanSelectedFolder: () => ipcRenderer.invoke("media:scan-selected-folder")
});
