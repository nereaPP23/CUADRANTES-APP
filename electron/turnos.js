const { ipcMain } = require("electron");
const { getDb } = require("./database");

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

function aMinutos(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

// Total y nocturnas (22:00 a 06:00), en horas
function calcular(entrada, salida) {
  const ini = aMinutos(entrada);
  let dur = aMinutos(salida) - ini;
  if (dur < 0) dur += 1440; // cruza la medianoche
  let noct = 0;
  for (let i = 0; i < dur; i++) {
    const m = (ini + i) % 1440;
    if (m >= 1320 || m < 360) noct++;
  }
  return { horas_totales: dur / 60, horas_nocturnas: noct / 60 };
}

function registrarTurnos() {
  ipcMain.handle("turnos:listar", () =>
    getDb().prepare("SELECT * FROM turnos ORDER BY id").all(),
  );

  ipcMain.handle("turnos:guardar", (_e, t) => {
    const db = getDb();
    const codigo = String(t.codigo ?? "")
      .trim()
      .toUpperCase();
    const entrada = String(t.hora_inicio ?? "");
    const salida = String(t.hora_fin ?? "");

    if (!codigo) return { ok: false, error: "El código es obligatorio" };
    if (!/^[A-Z0-9]{1,6}$/.test(codigo)) {
      return {
        ok: false,
        error: "El código solo admite letras y números (máx. 6)",
      };
    }
    if (!HORA.test(entrada) || !HORA.test(salida)) {
      return { ok: false, error: "Indica hora de entrada y de salida" };
    }

    const datos = {
      codigo,
      hora_inicio: entrada,
      hora_fin: salida,
      ...calcular(entrada, salida),
    };

    try {
      if (t.id) {
        db.transaction(() => {
          const anterior = db
            .prepare("SELECT codigo FROM turnos WHERE id = ?")
            .get(t.id);
          db.prepare(
            `UPDATE turnos SET codigo=@codigo, hora_inicio=@hora_inicio, hora_fin=@hora_fin,
             horas_totales=@horas_totales, horas_nocturnas=@horas_nocturnas WHERE id=@id`,
          ).run({ ...datos, id: t.id });
          if (anterior && anterior.codigo !== codigo) {
            db.prepare(
              "UPDATE asignaciones SET turno_codigo = ? WHERE turno_codigo = ?",
            ).run(codigo, anterior.codigo);
          }
        })();
        return { ok: true, id: t.id };
      }
      const r = db
        .prepare(
          `INSERT INTO turnos (codigo, hora_inicio, hora_fin, horas_totales, horas_nocturnas)
         VALUES (@codigo, @hora_inicio, @hora_fin, @horas_totales, @horas_nocturnas)`,
        )
        .run(datos);
      return { ok: true, id: Number(r.lastInsertRowid) };
    } catch (e) {
      if (e.code === "SQLITE_CONSTRAINT_UNIQUE") {
        return { ok: false, error: "Ya existe un turno con ese código" };
      }
      return { ok: false, error: e.message };
    }
  });

  ipcMain.handle("turnos:eliminar", (_e, id) => {
    const db = getDb();
    const t = db.prepare("SELECT codigo FROM turnos WHERE id = ?").get(id);
    if (!t) return { ok: true };
    const uso = db
      .prepare(
        "SELECT COUNT(DISTINCT cuadrante_id) AS n FROM asignaciones WHERE turno_codigo = ?",
      )
      .get(t.codigo).n;
    if (uso > 0) {
      return {
        ok: false,
        error: `No se puede borrar: el turno ${t.codigo} se usa en ${uso} cuadrante(s)`,
      };
    }
    db.prepare("DELETE FROM turnos WHERE id = ?").run(id);
    return { ok: true };
  });
}

module.exports = { registrarTurnos };
