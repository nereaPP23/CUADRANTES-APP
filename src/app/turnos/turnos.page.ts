import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { AlertController, ToastController } from '@ionic/angular';
import { Turno } from '../models/turno';
import { TurnosService } from '../services/turnos.service';

type Modo = 'nuevo' | 'vista' | 'edicion';

@Component({
  selector: 'app-turnos',
  templateUrl: './turnos.page.html',
  styleUrls: ['./turnos.page.scss'],
  standalone: false,
})
export class TurnosPage implements OnInit {
  private fb = inject(FormBuilder);
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);
  private service = inject(TurnosService);
  private cdr = inject(ChangeDetectorRef);

  turnos: Turno[] = [];
  seleccionado: Turno | null = null;
  modo: Modo = 'nuevo';

  form = this.fb.nonNullable.group({
    codigo: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9]+$/)]],
    entrada: ['', Validators.required],
    salida: ['', Validators.required],
  });

  async ngOnInit() {
    await this.cargar();
  }

  async cargar() {
    this.turnos = await this.service.listar();
    this.cdr.detectChanges();
  }

  // ---------- Estados del formulario ----------
  nuevoVacio() {
    this.seleccionado = null;
    this.modo = 'nuevo';
    this.form.enable();
    this.form.reset({ codigo: '', entrada: '', salida: '' });
  }

  seleccionar(t: Turno) {
    this.seleccionado = t;
    this.modo = 'vista';
    this.form.reset({
      codigo: t.codigo,
      entrada: t.hora_inicio,
      salida: t.hora_fin,
    });
    this.form.disable();
  }

  // ---------- Botones ----------
  editar() {
    if (!this.seleccionado) return;
    this.modo = 'edicion';
    this.form.enable();
  }

  cancelar() {
    if (this.modo === 'edicion' && this.seleccionado) {
      this.seleccionar(this.seleccionado);
    } else {
      this.nuevoVacio();
    }
  }

  async guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      await this.aviso('Revisa el código y las horas', 'warning');
      return;
    }
    const f = this.form.getRawValue();
    const turno: Turno = {
      id: this.modo === 'edicion' ? this.seleccionado!.id : undefined,
      codigo: f.codigo.trim().toUpperCase(),
      hora_inicio: f.entrada,
      hora_fin: f.salida,
    };

    const r = await this.service.guardar(turno);
    if (!r.ok) {
      await this.aviso(r.error || 'No se pudo guardar', 'danger');
      return;
    }

    const eraNuevo = this.modo === 'nuevo';
    await this.cargar();
    if (eraNuevo) {
      this.nuevoVacio(); // listo para añadir otro
    } else {
      const t = this.turnos.find((x) => x.id === r.id);
      if (t) this.seleccionar(t);
    }
    this.cdr.detectChanges();
    await this.aviso('Turno guardado', 'success');
  }

  async borrar() {
    const t = this.seleccionado;
    if (!t) return;

    const alert = await this.alertCtrl.create({
      header: 'Borrar turno',
      message: `¿Seguro que quieres borrar el turno ${t.codigo}?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Borrar', role: 'destructive' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    if (role !== 'destructive') return;

    let r: { ok: boolean; error?: string };
    try {
      r = await this.service.eliminar(t.id!);
    } catch {
      await this.aviso('No se pudo borrar el turno', 'danger');
      return;
    }
    if (!r.ok) {
      await this.aviso(r.error || 'No se pudo borrar el turno', 'danger');
      return;
    }

    this.turnos = this.turnos.filter((x) => x.id !== t.id);
    this.nuevoVacio();
    this.cdr.detectChanges();
    await this.aviso('Turno borrado');
  }

  // ---------- Utilidades ----------
  codigoEnMayusculas(ev: any) {
    const v = String(ev.target.value ?? '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
    ev.target.value = v;
    this.form.controls.codigo.setValue(v);
  }

  duracion(horas?: number): string {
    const min = Math.round((horas ?? 0) * 60);
    return `${Math.floor(min / 60)} h ${min % 60} min`;
  }

  private async aviso(message: string, color = 'dark') {
    const t = await this.toastCtrl.create({
      message,
      color,
      duration: 2200,
      position: 'top',
    });
    await t.present();
  }
}
