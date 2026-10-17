import {
  Component,
  OnInit,
  ViewChild,
  inject,
  ChangeDetectorRef,
} from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { AlertController, IonSearchbar, ToastController } from '@ionic/angular';
import { Vigilante } from '../models/vigilante';
import { VigilantesService } from '../services/vigilantes.service';
import { dniValidator, letraDni, limpiarDni } from '../shared/dni';
import { Router } from '@angular/router';

type Modo = 'vista' | 'nuevo' | 'edicion';

@Component({
  selector: 'app-vigilantes',
  templateUrl: './vigilantes.page.html',
  styleUrls: ['./vigilantes.page.scss'],
  standalone: false,
})
export class VigilantesPage implements OnInit {
  private fb = inject(FormBuilder);
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);
  private service = inject(VigilantesService);
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);

  @ViewChild('buscador') buscador?: IonSearchbar;

  vigilantes: Vigilante[] = [];
  indice = -1;
  modo: Modo = 'vista';
  pantalla: 'ficha' | 'listado' = 'ficha';
  filtro = '';

  form = this.fb.nonNullable.group({
    placa: [''],
    nombre: ['', Validators.required],
    apellido1: ['', Validators.required],
    apellido2: [''],
    dni: ['', [Validators.required, dniValidator]],
    direccion: [''],
    cp: [''],
    poblacion: [''],
    provincia: [''],
    telefono: [''],
    movil: [''],
    email: ['', Validators.email],
    servicio: [''],
    foto: [null as string | null],
  });

  get editando() {
    return this.modo !== 'vista';
  }
  get actual(): Vigilante | null {
    return this.vigilantes[this.indice] ?? null;
  }

  get nombreCompleto(): string {
    const f = this.form.getRawValue();
    return [f.nombre, f.apellido1, f.apellido2].filter(Boolean).join(' ');
  }

  get errorDni(): string {
    const e = this.form.controls.dni.errors;
    if (!e) return '';
    if (e['required']) return 'Obligatorio';
    if (e['dniFormato']) return 'Formato no válido';
    return 'La letra no es correcta';
  }

  get filtrados(): Vigilante[] {
    const q = this.normalizar(this.filtro);
    if (!q) return this.vigilantes;
    return this.vigilantes.filter((v) =>
      this.normalizar(
        `${v.placa} ${v.nombre} ${v.apellido1} ${v.apellido2} ${v.dni} ${v.servicio}`,
      ).includes(q),
    );
  }

  async ngOnInit() {
    await this.cargar();
  }

  // ---------- Carga y navegación ----------
  async cargar(seleccionarId?: number) {
    this.vigilantes = await this.service.listar();
    if (!this.vigilantes.length) {
      this.indice = -1;
      this.modo = 'vista';
      this.form.reset();
      return;
    }
    const i = this.vigilantes.findIndex((v) => v.id === seleccionarId);
    this.mostrar(
      i >= 0
        ? i
        : Math.min(Math.max(this.indice, 0), this.vigilantes.length - 1),
    );
  }

  mostrar(i: number) {
    this.indice = i;
    this.modo = 'vista';
    this.pantalla = 'ficha';
    this.form.reset(this.vigilantes[i] as any);
  }

  primero() {
    this.mostrar(0);
  }
  anterior() {
    if (this.indice > 0) this.mostrar(this.indice - 1);
  }
  siguiente() {
    if (this.indice < this.vigilantes.length - 1) this.mostrar(this.indice + 1);
  }
  ultimo() {
    this.mostrar(this.vigilantes.length - 1);
  }

  // ---------- Botones ----------
  nuevo() {
    this.pantalla = 'ficha';
    this.modo = 'nuevo';
    this.form.reset();
  }

  editar() {
    if (this.actual) this.modo = 'edicion';
  }

  cancelar() {
    this.cargar();
  }

  async guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      await this.aviso('Revisa los campos obligatorios', 'warning');
      return;
    }
    const f = this.form.getRawValue();
    const vigilante: Vigilante = {
      ...f,
      nombre: f.nombre.trim(),
      apellido1: f.apellido1.trim(),
      apellido2: f.apellido2.trim(),
      dni: limpiarDni(f.dni),
      id: this.modo === 'edicion' ? this.actual!.id : undefined,
    };
    const r = await this.service.guardar(vigilante);
    if (!r.ok) {
      await this.aviso(r.error || 'No se pudo guardar', 'danger');
      return;
    }
    await this.cargar(r.id);
    await this.aviso('Vigilante guardado', 'success');
  }

  async borrar() {
    const v = this.actual;
    if (!v) return;

    const alert = await this.alertCtrl.create({
      header: 'Borrar vigilante',
      message: `¿Seguro que quieres borrar a ${v.nombre} ${v.apellido1}? También se eliminarán sus turnos en los cuadrantes.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Borrar', role: 'destructive' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    if (role !== 'destructive') return;

    try {
      await this.service.eliminar(v.id!);
    } catch {
      await this.aviso('No se pudo borrar el vigilante', 'danger');
      return;
    }

    // Quitarlo de la pantalla al momento
    this.vigilantes = this.vigilantes.filter((x) => x.id !== v.id);

    if (this.vigilantes.length) {
      this.mostrar(Math.min(this.indice, this.vigilantes.length - 1));
    } else {
      this.indice = -1;
      this.modo = 'vista';
      this.form.reset();
    }

    this.cdr.detectChanges();
    await this.aviso('Vigilante borrado');
  }

  soloNumeros(campo: 'telefono' | 'movil', ev: any) {
    const limpio = String(ev.target.value ?? '').replace(/\D/g, '');
    ev.target.value = limpio;
    this.form.controls[campo].setValue(limpio);
  }

  buscar() {
    this.pantalla = 'listado';
    setTimeout(() => this.buscador?.setFocus(), 100);
  }

  listado() {
    this.filtro = '';
    this.pantalla = 'listado';
  }

  abrir(v: Vigilante) {
    this.mostrar(this.vigilantes.indexOf(v));
  }

  irACuadrantes() {
    if (!this.actual) return;
    this.router.navigate(['/cuadrantes'], {
      queryParams: { vigilante: this.actual.id },
    });
  }

  // ---------- DNI y foto ----------
  ponerLetra() {
    const dni = limpiarDni(this.form.controls.dni.value);
    const letra = letraDni(dni);
    if (!letra) {
      this.aviso(
        'Escribe primero los 8 números del DNI (o X/Y/Z + 7 números del NIE)',
        'warning',
      );
      return;
    }
    this.form.controls.dni.setValue(dni.slice(0, 8) + letra);
  }

  async onFoto(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.form.controls.foto.setValue(await this.redimensionar(file, 300));
    input.value = '';
  }

  quitarFoto() {
    this.form.controls.foto.setValue(null);
  }

  private redimensionar(file: File, max: number): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const escala = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * escala);
        c.height = Math.round(img.height * escala);
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = reject;
      img.src = url;
    });
  }

  // ---------- Utilidades ----------
  private normalizar(t: string): string {
    return (t || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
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
