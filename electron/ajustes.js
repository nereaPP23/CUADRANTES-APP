const { ipcMain, safeStorage, dialog, BrowserWindow } = require('electron');
const fs = require('fs');
const Database = require('better-sqlite3');
const { getDb, initDatabase, closeDatabase, getDbPath } = require('./database');

const leer = (clave) => {
  const f = getDb().prepare('SELECT valor FROM ajustes WHERE clave = ?').get(clave);
  return f ? f.valor : null;
};

const escribir = (clave, valor) =>
  getDb()
    .prepare('INSERT INTO ajustes (clave, valor) VALUES (?, ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor')
    .run(clave, String(valor));

// Para usar en el envío de correo (la contraseña nunca viaja a la pantalla)
function obtenerCredencialesCorreo() {
  const cifrada = leer('smtp_pass');
  let password = '';
  if (cifrada) {
    try {
      password = safeStorage.decryptString(Buffer.from(cifrada, 'base64'));
    } catch {
      password = '';
    }
  }
  const usuario = leer('smtp_usuario') || '';
  return {
    host: leer('smtp_host') || '',
    puerto: Number(leer('smtp_puerto')) || 587,
    seguro: leer('smtp_seguro') === '1',
    usuario,
    password,
    remitente: leer('smtp_remitente') || usuario,
  };
}

function registrarAjustes() {
  // Genérico (no expone la contraseña)
  ipcMain.handle('ajustes:obtener', (_e, clave) =>
    String(clave).startsWith('smtp_pass') ? null : leer(clave)
  );
  ipcMain.handle('ajustes:guardar', (_e, clave, valor) => {
    if (String(clave).startsWith('smtp_pass')) return { ok: false };
    escribir(clave, valor);
    return { ok: true };
  });

  // ---------- Correo ----------
  ipcMain.handle('correo:obtener', () => ({
    host: leer('smtp_host') || '',
    puerto: Number(leer('smtp_puerto')) || 587,
    seguro: leer('smtp_seguro') === '1',
    usuario: leer('smtp_usuario') || '',
    remitente: leer('smtp_remitente') || '',
    tienePassword: !!leer('smtp_pass'),
  }));

  ipcMain.handle('correo:guardar', (_e, c) => {
    const host = String(c.host ?? '').trim();
    const usuario = String(c.usuario ?? '').trim();
    const puerto = Number(c.puerto);
    if (!host || !usuario) return { ok: false, error: 'Servidor y usuario son obligatorios' };
    if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535) {
      return { ok: false, error: 'Puerto no válido' };
    }

    const nueva = String(c.password ?? '');
    if (nueva) {
      if (!safeStorage.isEncryptionAvailable()) {
        return { ok: false, error: 'Este equipo no permite cifrar la contraseña' };
      }
      escribir('smtp_pass', safeStorage.encryptString(nueva).toString('base64'));
    } else if (!leer('smtp_pass')) {
      return { ok: false, error: 'Escribe la contraseña' };
    }

    escribir('smtp_host', host);
    escribir('smtp_puerto', puerto);
    escribir('smtp_seguro', c.seguro ? '1' : '0');
    escribir('smtp_usuario', usuario);
    escribir('smtp_remitente', String(c.remitente ?? '').trim());
    return { ok: true };
  });

  // ---------- Copia de seguridad ----------
  ipcMain.handle('respaldo:exportar', async (e) => {
    const padre = BrowserWindow.fromWebContents(e.sender);
    const hoy = new Date().toISOString().slice(0, 10);
    const { canceled, filePath } = await dialog.showSaveDialog(padre, {
      title: 'Guardar copia de seguridad',
      defaultPath: `Copia_Cuadrantes_${hoy}.db`,
      filters: [{ name: 'Copia de Cuadrantes', extensions: ['db'] }],
    });
    if (canceled || !filePath) return { ok: false, cancelado: true };
    try {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      await getDb().backup(filePath);
      return { ok: true, ruta: filePath };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('respaldo:importar', async (e) => {
    const padre = BrowserWindow.fromWebContents(e.sender);
    const { canceled, filePaths } = await dialog.showOpenDialog(padre, {
      title: 'Elegir copia de seguridad',
      properties: ['openFile'],
      filters: [{ name: 'Copia de Cuadrantes', extensions: ['db'] }],
    });
    if (canceled || !filePaths.length) return { ok: false, cancelado: true };
    const origen = filePaths[0];

    // 1. Comprobar que es una copia válida
    try {
      const prueba = new Database(origen, { readonly: true, fileMustExist: true });
      const tablas = prueba
        .prepare("SELECT name FROM sqlite_master WHERE type='table'")
        .all()
        .map((t) => t.name);
      prueba.close();
      for (const t of ['vigilantes', 'turnos', 'festivos', 'cuadrantes', 'asignaciones']) {
        if (!tablas.includes(t)) throw new Error('falta ' + t);
      }
    } catch {
      return { ok: false, error: 'El archivo no es una copia de seguridad válida' };
    }

    // 2. Guardar una copia de lo que hay ahora y sustituir
    const destino = getDbPath();
    try {
      const antes = destino + '.antes-de-importar';
      if (fs.existsSync(antes)) fs.unlinkSync(antes);
      await getDb().backup(antes);

      closeDatabase();
      for (const ext of ['-wal', '-shm']) {
        if (fs.existsSync(destino + ext)) fs.unlinkSync(destino + ext);
      }
      fs.copyFileSync(origen, destino);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    } finally {
      initDatabase(); // reabre (y completa tablas nuevas si la copia es antigua)
    }
  });
}

module.exports = { registrarAjustes, obtenerCredencialesCorreo };