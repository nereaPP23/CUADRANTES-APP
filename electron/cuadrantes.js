const { ipcMain } = require("electron");
const { getDb } = require("./database");

function registrarCuadrantes() {
  ipcMain.handle("cuadrantes:listar", () =>
    getDb()
      .prepare(
        `SELECT c.id, c.anio, c.mes, COALESCE(c.servicio,'') AS servicio, COALESCE(c.puesto,'') AS puesto,
                (SELECT COUNT(*) FROM cuadrante_filas f WHERE f.cuadrante_id = c.id) AS vigilantes
         FROM cuadrantes c ORDER BY c.anio DESC, c.mes DESC, c.servicio`,
      )
      .all(),
  );

  ipcMain.handle("cuadrantes:obtener", (_e, id) => {
    const db = getDb();
    const cuadrante = db
      .prepare(
        `SELECT id, anio, mes, COALESCE(servicio,'') AS servicio, COALESCE(puesto,'') AS puesto
                FROM cuadrantes WHERE id = ?`,
      )
      .get(id);
    if (!cuadrante) return null;

    const filas = db
      .prepare(
        "SELECT vigilante_id FROM cuadrante_filas WHERE cuadrante_id = ? ORDER BY orden",
      )
      .all(id);
    const asig = db
      .prepare(
        "SELECT vigilante_id, dia, turno_codigo FROM asignaciones WHERE cuadrante_id = ?",
      )
      .all(id);

    return {
      cuadrante,
      filas: filas.map((f) => {
        const turnos = {};
        for (const a of asig)
          if (a.vigilante_id === f.vigilante_id) turnos[a.dia] = a.turno_codigo;
        return { vigilanteId: f.vigilante_id, turnos };
      }),
    };
  });

  ipcMain.handle("cuadrantes:guardar", (_e, c) => {
    const db = getDb();
    const anio = Number(c.anio);
    const mes = Number(c.mes);
    const servicio = String(c.servicio ?? "").trim();
    const puesto = String(c.puesto ?? "").trim();

    if (
      !Number.isInteger(anio) ||
      !Number.isInteger(mes) ||
      mes < 1 ||
      mes > 12
    ) {
      return { ok: false, error: "Mes o año no válidos" };
    }
    const diasMes = new Date(anio, mes, 0).getDate();
    let id = c.id;

    try {
      db.transaction(() => {
        if (id) {
          db.prepare(
            "UPDATE cuadrantes SET anio=?, mes=?, servicio=?, puesto=? WHERE id=?",
          ).run(anio, mes, servicio, puesto, id);
          db.prepare("DELETE FROM cuadrante_filas WHERE cuadrante_id = ?").run(
            id,
          );
          db.prepare("DELETE FROM asignaciones WHERE cuadrante_id = ?").run(id);
        } else {
          const r = db
            .prepare(
              "INSERT INTO cuadrantes (anio, mes, servicio, puesto) VALUES (?,?,?,?)",
            )
            .run(anio, mes, servicio, puesto);
          id = Number(r.lastInsertRowid);
        }

        const insFila = db.prepare(
          "INSERT INTO cuadrante_filas (cuadrante_id, vigilante_id, orden) VALUES (?,?,?)",
        );
        const insAsig = db.prepare(
          "INSERT INTO asignaciones (cuadrante_id, vigilante_id, dia, turno_codigo) VALUES (?,?,?,?)",
        );
        (c.filas || []).forEach((f, i) => {
          insFila.run(id, f.vigilanteId, i);
          for (const [dia, codigo] of Object.entries(f.turnos || {})) {
            const d = Number(dia);
            if (codigo && d >= 1 && d <= diasMes)
              insAsig.run(id, f.vigilanteId, d, String(codigo));
          }
        });
      })();
      return { ok: true, id };
    } catch (e) {
      if (String(e.message).includes("cuadrantes.anio")) {
        return {
          ok: false,
          error: "Ya existe un cuadrante de ese mes y servicio",
        };
      }
      return { ok: false, error: e.message };
    }
  });

  ipcMain.handle("cuadrantes:eliminar", (_e, id) => {
    getDb().prepare("DELETE FROM cuadrantes WHERE id = ?").run(id);
    return { ok: true };
  });
}

module.exports = { registrarCuadrantes };
