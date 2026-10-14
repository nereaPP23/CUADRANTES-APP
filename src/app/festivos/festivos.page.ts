import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { AlertController, ToastController } from '@ionic/angular';
import { Festivo } from '../models/festivo';
import { FestivosService } from '../services/festivos.service';

type Modo = 'nuevo' | 'vista' | 'edicion';

@Component({
  selector: 'app-festivos',
  templateUrl: './festivos.page.html',
  styleUrls: ['./festivos.page.scss'],
  standalone: false,
})
export class FestivosPage implements OnInit {
  private fb = inject(FormBuilder);
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);
  private service = inject(FestivosService);
  private cdr = inject(ChangeDetectorRef);

  anio = new Date().getFullYear();
  anios = Array.from({ length: 8 }, (_, i) => this.anio - 1 + i);
  dias = Array.from({ length: 31 }, (_, i) => i + 1);
  meses = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ];

  festivos: Festivo[] = [];
  seleccionado: Festivo | null = null;
  modo: Modo = 'nuevo';

  form = this.fb.nonNullable.group({
    dia: [1, Validators.required],
    mes: [1, Validators.required],
    festividad: ['', Validators.required],
  });

  async ngOnInit() {
    await this.cargar();
  }

  async cargar() {
    this.festivos = await this.service.listar(this.anio);
    this.cdr.detectChanges();
  }

  async cambiarAnio(anio: number) {
    this.anio = Number(anio);
    this.nuevoVacio();
    await this.cargar();
  }

  // ---------- Estados del formulario ----------
  nuevoVacio() {
    this.seleccionado = null;
    this.modo = 'nuevo';
    this.form.enable();
    this.form.reset({ dia: 1, mes: 1, festividad: '' });
  }

  seleccionar(f: Festivo) {
    const { dia, mes } = this.partes(f);
    this.seleccionado = f;
    this.modo = 'vista';
    this.form.reset({ dia, mes, festividad: f.descripcion });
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
      await this.aviso('Indica día, mes y festividad', 'warning');
      return;
    }
    const f = this.form.getRawValue();
    const fecha = `${this.anio}-${this.dos(f.mes)}-${this.dos(f.dia)}`;
    const festivo: Festivo = {
      id: this.modo === 'edicion' ? this.seleccionado!.id : undefined,
      fecha,
      descripcion: f.festividad.trim(),
    };

    const r = await this.service.guardar(festivo);
    if (!r.ok) {
      await this.aviso(r.error || 'No se pudo guardar', 'danger');
      return;
    }

    const eraNuevo = this.modo === 'nuevo';
    await this.cargar();
    if (eraNuevo) {
      this.nuevoVacio();
    } else {
      const x = this.festivos.find((v) => v.id === r.id);
      if (x) this.seleccionar(x);
    }
    this.cdr.detectChanges();
    await this.aviso('Festivo guardado', 'success');
  }

  async borrar() {
    const f = this.seleccionado;
    if (!f) return;

    const alert = await this.alertCtrl.create({
      header: 'Borrar festivo',
      message: `¿Seguro que quieres borrar "${f.descripcion}" (${this.fechaLarga(f)})?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Borrar', role: 'destructive' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    if (role !== 'destructive') return;

    try {
      await this.service.eliminar(f.id!);
    } catch {
      await this.aviso('No se pudo borrar el festivo', 'danger');
      return;
    }

    this.festivos = this.festivos.filter((x) => x.id !== f.id);
    this.nuevoVacio();
    this.cdr.detectChanges();
    await this.aviso('Festivo borrado');
  }

  async nacionales() {
    const r = await this.service.nacionales(this.anio);
    await this.cargar();
    const msg = r.anadidos
      ? `Añadidos ${r.anadidos} festivos nacionales` +
        (r.existentes ? ` (${r.existentes} ya existían)` : '')
      : 'Los festivos nacionales de este año ya estaban añadidos';
    await this.aviso(msg, r.anadidos ? 'success' : 'dark');
  }

  // ---------- Utilidades ----------
  partes(f: Festivo) {
    const [, mes, dia] = f.fecha.split('-').map(Number);
    return { dia, mes };
  }

  dos(n: number): string {
    return String(n).padStart(2, '0');
  }

  fechaLarga(f: Festivo): string {
    const { dia, mes } = this.partes(f);
    return `${this.dos(dia)} de ${this.meses[mes - 1]}`;
  }

  diaSemana(f: Festivo): string {
    const { dia, mes } = this.partes(f);
    const d = new Date(this.anio, mes - 1, dia).getDay();
    return ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'][d];
  }

  esFinDeSemana(f: Festivo): boolean {
    const s = this.diaSemana(f);
    return s === 'sáb' || s === 'dom';
  }

  private async aviso(message: string, color = 'dark') {
    const t = await this.toastCtrl.create({
      message,
      color,
      duration: 2400,
      position: 'top',
    });
    await t.present();
  }
}
