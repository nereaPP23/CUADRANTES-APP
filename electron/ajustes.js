const { ipcMain } = require("electron");
const { getDb } = require("./database");

function registrarAjustes() {
  ipcMain.handle("ajustes:obtener", (_e, clave) => {
    const fila = getDb()
      .prepare("SELECT valor FROM ajustes WHERE clave = ?")
      .get(clave);
    return fila ? fila.valor : null;
  });

  ipcMain.handle("ajustes:guardar", (_e, clave, valor) => {
    getDb()
      .prepare(
        "INSERT INTO ajustes (clave, valor) VALUES (?, ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor",
      )
      .run(clave, String(valor));
    return { ok: true };
  });
}

module.exports = { registrarAjustes };
