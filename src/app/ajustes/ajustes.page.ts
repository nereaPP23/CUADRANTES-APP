import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { AlertController, ToastController } from '@ionic/angular';
import { AjustesService } from '../services/ajustes.service';

@Component({
  selector: 'app-ajustes',
  templateUrl: './ajustes.page.html',
  styleUrls: ['./ajustes.page.scss'],
  standalone: false,
})
export class AjustesPage implements OnInit {
  private fb = inject(FormBuilder);
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);
  private service = inject(AjustesService);
  private cdr = inject(ChangeDetectorRef);

  tienePassword = false;
  verPassword = false;

  form = this.fb.nonNullable.group({
    host: ['', Validators.required],
    puerto: [587, [Validators.required, Validators.min(1), Validators.max(65535)]],
    seguro: [false],
    usuario: ['', Validators.required],
    password: [''],
    remitente: ['', Validators.email],
  });

  async ngOnInit() {
    const c = await this.service.obtenerCorreo();
    this.tienePassword = c.tienePassword;
    this.form.patchValue({
      host: c.host,
      puerto: c.puerto,
      seguro: c.seguro,
      usuario: c.usuario,
      remitente: c.remitente,
    });
    this.cdr.detectChanges();
  }

  // 465 = conexión segura directa; 587 = STARTTLS (seguro desactivado)
  alCambiarPuerto() {
    const p = Number(this.form.controls.puerto.value);
    if (p === 465) this.form.controls.seguro.setValue(true);
    if (p === 587) this.form.controls.seguro.setValue(false);
  }

  async guardarCorreo() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      await this.aviso('Revisa los campos del correo', 'warning');
      return;
    }
    const f = this.form.getRawValue();
    const r = await this.service.guardarCorreo({ ...f, puerto: Number(f.puerto) });
    if (!r.ok) {
      await this.aviso(r.error || 'No se pudo guardar', 'danger');
      return;
    }
    this.tienePassword = true;
    this.form.controls.password.reset('');
    this.cdr.detectChanges();
    await this.aviso('Cuenta de correo guardada', 'success');
  }

  async exportar() {
    const r = await this.service.exportar();
    if (r.ok) await this.aviso(`Copia guardada en ${r.ruta}`, 'success');
    else if (!r.cancelado) await this.aviso(r.error || 'No se pudo crear la copia', 'danger');
  }

  async importar() {
    const alert = await this.alertCtrl.create({
      header: 'Importar copia de seguridad',
      message:
        'Se sustituirán TODOS los datos actuales (vigilantes, turnos, festivos y cuadrantes) por los de la copia. ' +
        'Antes se guarda una copia automática de lo que hay ahora. La contraseña del correo tendrás que escribirla de nuevo.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Elegir copia…', role: 'destructive' },
      ],
    });
    await alert.present();
    if ((await alert.onDidDismiss()).role !== 'destructive') return;

    const r = await this.service.importar();
    if (r.ok) {
      await this.aviso('Copia importada. Recargando…', 'success');
      setTimeout(() => window.location.reload(), 1200);
    } else if (!r.cancelado) {
      await this.aviso(r.error || 'No se pudo importar la copia', 'danger');
    }
  }

  private async aviso(message: string, color = 'dark') {
    const t = await this.toastCtrl.create({ message, color, duration: 2600, position: 'top' });
    await t.present();
  }
}