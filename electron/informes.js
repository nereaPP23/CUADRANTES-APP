const { ipcMain, BrowserWindow, dialog, app } = require("electron");
const fs = require("fs");
const path = require("path");

// Ventana oculta, sin JavaScript, solo para maquetar el documento
async function ventanaOculta(html) {
  const win = new BrowserWindow({
    show: false,
    webPreferences: { javascript: false, sandbox: true },
  });
  await win.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(html));
  return win;
}

function registrarInformes() {
  ipcMain.handle("informes:guardarPdf", async (e, html, nombre) => {
    const padre = BrowserWindow.fromWebContents(e.sender);
    const { canceled, filePath } = await dialog.showSaveDialog(padre, {
      title: "Guardar cuadrante en PDF",
      defaultPath: path.join(
        app.getPath("documents"),
        String(nombre || "Cuadrante.pdf"),
      ),
      filters: [{ name: "PDF", extensions: ["pdf"] }],
    });
    if (canceled || !filePath) return { ok: false, cancelado: true };

    let win;
    try {
      win = await ventanaOculta(html);
      const pdf = await win.webContents.printToPDF({
        landscape: true,
        pageSize: "A4",
        printBackground: true,
        preferCSSPageSize: true,
      });
      fs.writeFileSync(filePath, pdf);
      return { ok: true, ruta: filePath };
    } catch (err) {
      return { ok: false, error: err.message };
    } finally {
      if (win) win.destroy();
    }
  });

  ipcMain.handle("informes:imprimir", async (_e, html) => {
    let win;
    try {
      win = await ventanaOculta(html);
      return await new Promise((resolve) => {
        win.webContents.print(
          {
            silent: false,
            printBackground: true,
            landscape: true,
            pageSize: "A4",
          },
          (ok, motivo) =>
            resolve(
              ok
                ? { ok: true }
                : {
                    ok: false,
                    cancelado: /cancel/i.test(String(motivo)),
                    error: motivo,
                  },
            ),
        );
      });
    } catch (err) {
      return { ok: false, error: err.message };
    } finally {
      if (win) win.destroy();
    }
  });

  async function htmlAPdf(html) {
    const win = await ventanaOculta(html);
    try {
      return await win.webContents.printToPDF({
        landscape: true,
        pageSize: "A4",
        printBackground: true,
        preferCSSPageSize: true,
      });
    } finally {
      win.destroy();
    }
  }
}
module.exports = { registrarInformes, htmlAPdf };
