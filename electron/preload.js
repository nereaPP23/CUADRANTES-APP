const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  ping: () => ipcRenderer.invoke("ping"),
  dbTest: () => ipcRenderer.invoke("db:test"),
  vigilantesListar: () => ipcRenderer.invoke("vigilantes:listar"),
  vigilantesGuardar: (v) => ipcRenderer.invoke("vigilantes:guardar", v),
  vigilantesEliminar: (id) => ipcRenderer.invoke("vigilantes:eliminar", id),
  turnosListar: () => ipcRenderer.invoke("turnos:listar"),
  turnosGuardar: (t) => ipcRenderer.invoke("turnos:guardar", t),
  turnosEliminar: (id) => ipcRenderer.invoke("turnos:eliminar", id),
});
