import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("zemboraMedia", {
  listVolumes: () => ipcRenderer.invoke("storage:list-volumes"),
  createLibraryFolders: () => ipcRenderer.invoke("media:create-library-folders"),
  chooseFolder: () => ipcRenderer.invoke("media:choose-folder"),
  scanSelectedFolder: () => ipcRenderer.invoke("media:scan-selected-folder"),\n  getCatalog: () => ipcRenderer.invoke("catalog:get")
});
