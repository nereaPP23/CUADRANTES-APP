const { ipcMain } = require("electron");
const nodemailer = require("nodemailer");
const { obtenerCredencialesCorreo } = require("./ajustes");
const { htmlAPdf } = require("./informes");

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function traducirError(e) {
  const c = e && e.code;
  if (c === "EAUTH") {
    return "El servidor rechazó el usuario o la contraseña. Con Gmail u Outlook hace falta una contraseña de aplicación.";
  }
  if (c === "ENOTFOUND" || c === "EDNS")
    return "No se encuentra el servidor SMTP. Revisa el nombre en Ajustes.";
  if (c === "ETIMEDOUT" || c === "ECONNECTION" || c === "ESOCKET") {
    return "No se pudo conectar con el servidor. Revisa el puerto, la conexión segura y tu conexión a internet.";
  }
  return (e && e.message) || "No se pudo enviar el correo";
}

function registrarCorreo() {
  ipcMain.handle("correo:enviar", async (_e, m) => {
    const cred = obtenerCredencialesCorreo();
    if (!cred.host || !cred.usuario || !cred.password) {
      return {
        ok: false,
        error: "Configura primero la cuenta de correo en Ajustes",
      };
    }

    const destinatarios = String(m.destinatarios ?? "")
      .split(/[;,\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!destinatarios.length || destinatarios.some((d) => !EMAIL.test(d))) {
      return {
        ok: false,
        error: "Revisa el destinatario: algún e-mail no es válido",
      };
    }

    const adjuntos = Array.isArray(m.adjuntos) ? m.adjuntos : [];
    if (!adjuntos.length)
      return { ok: false, error: "No hay ningún cuadrante para adjuntar" };

    try {
      const attachments = [];
      for (const a of adjuntos) {
        attachments.push({
          filename: String(a.nombre || "Cuadrante.pdf"),
          content: await htmlAPdf(String(a.html)),
          contentType: "application/pdf",
        });
      }

      const transporte = nodemailer.createTransport({
        host: cred.host,
        port: cred.puerto,
        secure: cred.seguro,
        auth: { user: cred.usuario, pass: cred.password },
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 60000,
      });

      await transporte.sendMail({
        from: cred.remitente || cred.usuario,
        to: destinatarios,
        subject: String(m.asunto || "Cuadrantes"),
        text: String(m.mensaje || ""),
        attachments,
      });
      return { ok: true, enviados: attachments.length };
    } catch (err) {
      return { ok: false, error: traducirError(err) };
    }
  });
}

module.exports = { registrarCorreo };
