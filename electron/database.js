const Database = require("better-sqlite3");
const path = require("path");
const { app } = require("electron");

let db;

function initDatabase() {
  const dbPath = path.join(app.getPath("userData"), "cuadrantes.db");
  db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS vigilantes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        placa TEXT DEFAULT '',
        nombre TEXT NOT NULL,
        apellido1 TEXT NOT NULL,
        apellido2 TEXT DEFAULT '',
        dni TEXT NOT NULL UNIQUE,
        direccion TEXT DEFAULT '',
        cp TEXT DEFAULT '',
        poblacion TEXT DEFAULT '',
        provincia TEXT DEFAULT '',
        telefono TEXT DEFAULT '',
        movil TEXT DEFAULT '',
        email TEXT DEFAULT '',
        servicio TEXT DEFAULT '',
        foto TEXT
    );

    CREATE TABLE IF NOT EXISTS turnos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      codigo TEXT NOT NULL UNIQUE,
      descripcion TEXT,
      hora_inicio TEXT,
      hora_fin TEXT,
      horas_totales REAL NOT NULL DEFAULT 0,
      horas_nocturnas REAL NOT NULL DEFAULT 0,
      color TEXT DEFAULT '#3880ff'
    );

    CREATE TABLE IF NOT EXISTS festivos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fecha TEXT NOT NULL UNIQUE,
      descripcion TEXT
    );

    CREATE TABLE IF NOT EXISTS cuadrantes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      anio INTEGER NOT NULL,
      mes INTEGER NOT NULL,
      servicio TEXT,
      puesto TEXT,
      UNIQUE (anio, mes, servicio)
    );

    CREATE TABLE IF NOT EXISTS asignaciones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cuadrante_id INTEGER NOT NULL REFERENCES cuadrantes(id) ON DELETE CASCADE,
      vigilante_id INTEGER NOT NULL REFERENCES vigilantes(id) ON DELETE CASCADE,
      dia INTEGER NOT NULL,
      turno_codigo TEXT NOT NULL,
      UNIQUE (cuadrante_id, vigilante_id, dia)
    );

    CREATE TABLE IF NOT EXISTS ajustes (
      clave TEXT PRIMARY KEY,
      valor TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cuadrante_filas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cuadrante_id INTEGER NOT NULL REFERENCES cuadrantes(id) ON DELETE CASCADE,
      vigilante_id INTEGER NOT NULL REFERENCES vigilantes(id) ON DELETE CASCADE,
      orden INTEGER NOT NULL,
      UNIQUE (cuadrante_id, vigilante_id)
    );
  `);

  db.prepare(
    "INSERT OR IGNORE INTO ajustes (clave, valor) VALUES ('horas_base', '162')",
  ).run();
  return db;
}

function getDb() {
  return db;
}

function closeDatabase() {
  if (db) {
    db.close();
    db = null;
  }
}

function getDbPath() {
  return path.join(app.getPath('userData'), 'cuadrantes.db');
}

module.exports = { initDatabase, getDb, closeDatabase, getDbPath };

