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
  cuadrantesListar: () => ipcRenderer.invoke("cuadrantes:listar"),
  cuadrantesObtener: (id) => ipcRenderer.invoke("cuadrantes:obtener", id),
  cuadrantesGuardar: (c) => ipcRenderer.invoke("cuadrantes:guardar", c),
  cuadrantesEliminar: (id) => ipcRenderer.invoke("cuadrantes:eliminar", id),
  informesGuardarPdf: (html, nombre) =>
    ipcRenderer.invoke("informes:guardarPdf", html, nombre),
  informesImprimir: (html) => ipcRenderer.invoke("informes:imprimir", html),
  correoObtener: () => ipcRenderer.invoke("correo:obtener"),
  correoGuardar: (c) => ipcRenderer.invoke("correo:guardar", c),
  respaldoExportar: () => ipcRenderer.invoke("respaldo:exportar"),
  respaldoImportar: () => ipcRenderer.invoke("respaldo:importar"),
  correoEnviar: (m) => ipcRenderer.invoke("correo:enviar", m),
});
