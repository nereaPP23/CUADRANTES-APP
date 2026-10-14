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
  festivosListar: (anio) => ipcRenderer.invoke("festivos:listar", anio),
  festivosGuardar: (f) => ipcRenderer.invoke("festivos:guardar", f),
  festivosEliminar: (id) => ipcRenderer.invoke("festivos:eliminar", id),
  festivosNacionales: (anio) => ipcRenderer.invoke("festivos:nacionales", anio),
  ajustesObtener: (clave) => ipcRenderer.invoke("ajustes:obtener", clave),
  ajustesGuardar: (clave, valor) =>
    ipcRenderer.invoke("ajustes:guardar", clave, valor),
});
