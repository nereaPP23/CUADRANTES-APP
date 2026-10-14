const { ipcMain } = require("electron");
const { getDb } = require("./database");

const NACIONALES = [
  ["01-01", "Año Nuevo"],
  ["01-06", "Reyes"],
  ["05-01", "Día del Trabajador"],
  ["08-15", "Virgen de Agosto"],
  ["10-12", "Fiesta Nacional de España"],
  ["11-01", "Todos los Santos"],
  ["12-06", "Día de la Constitución"],
  ["12-08", "Inmaculada Concepción"],
  ["12-25", "Navidad"],
];

function fechaValida(f) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(f);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === mo - 1 &&
    dt.getUTCDate() === d
  );
}

function registrarFestivos() {
  ipcMain.handle("festivos:listar", (_e, anio) =>
    getDb()
      .prepare(
        "SELECT * FROM festivos WHERE fecha >= ? AND fecha <= ? ORDER BY fecha",
      )
      .all(`${anio}-01-01`, `${anio}-12-31`),
  );

  ipcMain.handle("festivos:guardar", (_e, f) => {
    const db = getDb();
    const fecha = String(f.fecha ?? "");
    const descripcion = String(f.descripcion ?? "").trim();

    if (!fechaValida(fecha)) return { ok: false, error: "Esa fecha no existe" };
    if (!descripcion)
      return { ok: false, error: "La festividad es obligatoria" };

    try {
      if (f.id) {
        db.prepare(
          "UPDATE festivos SET fecha = ?, descripcion = ? WHERE id = ?",
        ).run(fecha, descripcion, f.id);
        return { ok: true, id: f.id };
      }
      const r = db
        .prepare("INSERT INTO festivos (fecha, descripcion) VALUES (?, ?)")
        .run(fecha, descripcion);
      return { ok: true, id: Number(r.lastInsertRowid) };
    } catch (e) {
      if (e.code === "SQLITE_CONSTRAINT_UNIQUE") {
        return { ok: false, error: "Ya existe un festivo en esa fecha" };
      }
      return { ok: false, error: e.message };
    }
  });

  ipcMain.handle("festivos:eliminar", (_e, id) => {
    getDb().prepare("DELETE FROM festivos WHERE id = ?").run(id);
    return { ok: true };
  });

  ipcMain.handle("festivos:nacionales", (_e, anio) => {
    const db = getDb();
    const ins = db.prepare(
      "INSERT OR IGNORE INTO festivos (fecha, descripcion) VALUES (?, ?)",
    );
    let anadidos = 0;
    db.transaction(() => {
      for (const [md, nombre] of NACIONALES) {
        anadidos += ins.run(`${anio}-${md}`, nombre).changes;
      }
    })();
    return { anadidos, existentes: NACIONALES.length - anadidos };
  });
}

module.exports = { registrarFestivos };
