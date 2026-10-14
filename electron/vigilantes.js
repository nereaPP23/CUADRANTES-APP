const { ipcMain } = require("electron");
const { getDb } = require("./database");

const CAMPOS = [
  "placa",
  "nombre",
  "apellido1",
  "apellido2",
  "dni",
  "direccion",
  "cp",
  "poblacion",
  "provincia",
  "telefono",
  "movil",
  "email",
  "servicio",
  "foto",
];

function registrarVigilantes() {
  ipcMain.handle("vigilantes:listar", () =>
    getDb()
      .prepare("SELECT * FROM vigilantes ORDER BY apellido1, apellido2, nombre")
      .all(),
  );

  ipcMain.handle("vigilantes:guardar", (_e, v) => {
    const db = getDb();
    const datos = {};
    for (const c of CAMPOS) datos[c] = String(v[c] ?? "").trim();
    datos.dni = datos.dni.toUpperCase().replace(/[\s-]/g, "");
    datos.telefono = datos.telefono.replace(/\D/g, "");
    datos.movil = datos.movil.replace(/\D/g, "");
    datos.foto = v.foto || null;

    if (!datos.nombre || !datos.apellido1 || !datos.dni) {
      return {
        ok: false,
        error: "Nombre, primer apellido y DNI/NIF son obligatorios",
      };
    }

    try {
      if (v.id) {
        const set = CAMPOS.map((c) => `${c} = @${c}`).join(", ");
        db.prepare(`UPDATE vigilantes SET ${set} WHERE id = @id`).run({
          ...datos,
          id: v.id,
        });
        return { ok: true, id: v.id };
      }
      const cols = CAMPOS.join(", ");
      const vals = CAMPOS.map((c) => "@" + c).join(", ");
      const r = db
        .prepare(`INSERT INTO vigilantes (${cols}) VALUES (${vals})`)
        .run(datos);
      return { ok: true, id: Number(r.lastInsertRowid) };
    } catch (e) {
      if (e.code === "SQLITE_CONSTRAINT_UNIQUE") {
        return { ok: false, error: "Ya existe un vigilante con ese DNI/NIF" };
      }
      return { ok: false, error: e.message };
    }
  });

  ipcMain.handle("vigilantes:eliminar", (_e, id) => {
    getDb().prepare("DELETE FROM vigilantes WHERE id = ?").run(id);
    return true;
  });
}

module.exports = { registrarVigilantes };
