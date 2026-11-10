const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const { initDatabase, getDb } = require("./database");
const { registrarVigilantes } = require("./vigilantes");
const { registrarTurnos } = require("./turnos");
const { registrarFestivos } = require("./festivos");
const { registrarAjustes } = require("./ajustes");
const { registrarCuadrantes } = require("./cuadrantes");
const { registrarInformes } = require("./informes");
const { registrarCorreo } = require("./correo");

const isDev = !app.isPackaged;

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1000,
    minHeight: 650,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.maximize();

  if (isDev) {
    win.loadURL("http://localhost:8100");
  } else {
    win.loadFile(path.join(__dirname, "..", "www", "index.html"));
  }
}

ipcMain.handle("ping", () => "pong desde Electron");

ipcMain.handle("db:test", () => {
  const tablas = getDb()
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'",
    )
    .all();
  return tablas.map((t) => t.name);
});

app.whenReady().then(() => {
  initDatabase();
  registrarVigilantes();
  registrarTurnos();
  registrarFestivos();
  registrarAjustes();
  registrarCuadrantes();
  registrarInformes();
  registrarCorreo();
  createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
