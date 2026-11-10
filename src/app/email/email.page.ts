import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { AlertController, ToastController } from '@ionic/angular';
import { CuadranteResumen } from '../models/cuadrante';
import { AjustesService } from '../services/ajustes.service';
import { ConstructorInformesService } from '../services/constructor-informes.service';
import { CorreoService } from '../services/correo.service';
import { CuadrantesService } from '../services/cuadrantes.service';
import { MESES } from '../shared/cuadrante';

@Component({
  selector: 'app-email',
  templateUrl: './email.page.html',
  styleUrls: ['./email.page.scss'],
  standalone: false,
})
export class EmailPage {
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);
  private cdr = inject(ChangeDetectorRef);
  private cuadrantesSrv = inject(CuadrantesService);
  private ajustesSrv = inject(AjustesService);
  private correoSrv = inject(CorreoService);
  private constructorSrv = inject(ConstructorInformesService);

  cuadrantes: CuadranteResumen[] = [];
  anios: number[] = [];
  anio = new Date().getFullYear();
  seleccion = new Set<number>();

  destinatarios = '';
  asunto = '';
  asuntoEditado = false;
  mensaje = 'Buenos días,\n\nAdjunto el cuadrante.\n\nUn saludo.';

  cuentaLista = true;
  enviando = false;

  async ionViewWillEnter() {
    const [lista, cuenta, dest] = await Promise.all([
      this.cuadrantesSrv.listar(),
      this.ajustesSrv.obtenerCorreo(),
      this.ajustesSrv.obtener('email_destinatarios'),
    ]);
    this.cuadrantes = lista;
    this.anios = [...new Set(lista.map((c) => c.anio))].sort((a, b) => b - a);
    if (this.anios.length && !this.anios.includes(this.anio))
      this.anio = this.anios[0];

    const ids = new Set(lista.map((c) => c.id));
    for (const id of [...this.seleccion])
      if (!ids.has(id)) this.seleccion.delete(id);

    this.cuentaLista = !!(
      cuenta.host &&
      cuenta.usuario &&
      cuenta.tienePassword
    );
    if (!this.destinatarios && dest) this.destinatarios = dest;
    this.actualizarAsunto();
    this.cdr.detectChanges();
  }

  // ---------- Lista y selección ----------
  get visibles(): CuadranteResumen[] {
    return this.cuadrantes
      .filter((c) => c.anio === this.anio)
      .sort((a, b) => a.mes - b.mes || a.servicio.localeCompare(b.servicio));
  }

  get seleccionados(): CuadranteResumen[] {
    return this.visibles.filter((c) => this.seleccion.has(c.id));
  }

  get todosMarcados(): boolean {
    return (
      this.visibles.length > 0 &&
      this.seleccionados.length === this.visibles.length
    );
  }

  etiqueta(c: CuadranteResumen): string {
    const mes = MESES[c.mes - 1];
    return `${mes.charAt(0).toUpperCase()}${mes.slice(1)} ${c.anio}`;
  }

  cambiarAnio(a: number) {
    this.anio = Number(a);
    this.seleccion.clear();
    this.actualizarAsunto();
  }

  marcar(id: number, marcado: boolean) {
    if (marcado === this.seleccion.has(id)) return;
    if (marcado) this.seleccion.add(id);
    else this.seleccion.delete(id);
    this.actualizarAsunto();
  }

  marcarTodos(marcado: boolean) {
    if (marcado === this.todosMarcados) return;
    for (const c of this.visibles) {
      if (marcado) this.seleccion.add(c.id);
      else this.seleccion.delete(c.id);
    }
    this.actualizarAsunto();
  }

  private actualizarAsunto() {
    if (this.asuntoEditado) return;
    const sel = this.seleccionados;
    if (!sel.length) {
      this.asunto = '';
    } else if (sel.length === 1) {
      const c = sel[0];
      this.asunto =
        `Cuadrante de ${MESES[c.mes - 1]} de ${c.anio}` +
        (c.servicio ? ` - ${c.servicio}` : '');
    } else if (sel.length === this.visibles.length) {
      this.asunto = `Cuadrantes de ${this.anio}`;
    } else {
      this.asunto = `Cuadrantes de ${this.anio} (${sel.length})`;
    }
  }

  // ---------- Envío ----------
  async enviar() {
    const sel = this.seleccionados;
    if (!this.cuentaLista) {
      await this.aviso(
        'Configura primero la cuenta de correo en Ajustes',
        'warning',
      );
      return;
    }
    if (!sel.length) {
      await this.aviso('Marca al menos un cuadrante', 'warning');
      return;
    }
    if (!this.destinatarios.trim()) {
      await this.aviso('Escribe el destinatario', 'warning');
      return;
    }

    const alert = await this.alertCtrl.create({
      header: 'Enviar correo',
      message: `Se enviarán ${sel.length} cuadrante(s) en PDF a ${this.destinatarios.trim()}.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Enviar', role: 'confirm' },
      ],
    });
    await alert.present();
    if ((await alert.onDidDismiss()).role !== 'confirm') return;

    this.enviando = true;
    this.cdr.detectChanges();
    try {
      const adjuntos = await this.constructorSrv.generarAdjuntos(
        sel.map((c) => c.id),
      );
      const r = await this.correoSrv.enviar({
        destinatarios: this.destinatarios.trim(),
        asunto: this.asunto.trim() || 'Cuadrantes',
        mensaje: this.mensaje,
        adjuntos,
      });
      if (r.ok) {
        await this.ajustesSrv.guardar(
          'email_destinatarios',
          this.destinatarios.trim(),
        );
        await this.aviso(
          `Correo enviado con ${r.enviados} PDF adjunto(s)`,
          'success',
        );
      } else {
        await this.aviso(r.error || 'No se pudo enviar el correo', 'danger');
      }
    } catch {
      await this.aviso('No se pudo enviar el correo', 'danger');
    } finally {
      this.enviando = false;
      this.cdr.detectChanges();
    }
  }

  private async aviso(message: string, color = 'dark') {
    const t = await this.toastCtrl.create({
      message,
      color,
      duration: 3500,
      position: 'top',
    });
    await t.present();
  }
}
