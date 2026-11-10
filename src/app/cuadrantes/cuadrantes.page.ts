import {
  ChangeDetectorRef,
  Component,
  HostListener,
  inject,
} from '@angular/core';
import { ActionSheetController, AlertController, ToastController } from '@ionic/angular';
import { InformesService } from '../services/informes.service';
import {
  InformeCuadrante,
  generarHtmlCuadrante,
  nombreArchivoInforme,
} from '../shared/cuadrante-html';
import { ActivatedRoute } from '@angular/router';
import { DiaMes, FilaCuadrante, Totales } from '../models/cuadrante';
import { Festivo } from '../models/festivo';
import { Turno } from '../models/turno';
import { Vigilante } from '../models/vigilante';
import { AjustesService } from '../services/ajustes.service';
import { CuadrantesService } from '../services/cuadrantes.service';
import { FestivosService } from '../services/festivos.service';
import { TurnosService } from '../services/turnos.service';
import { VigilantesService } from '../services/vigilantes.service';
import {
  LETRAS_DIA,
  MESES,
  PALETA,
  calcularTotales,
  formatear,
} from '../shared/cuadrante';

const GOMA = '__goma__';
const FILAS_INICIALES = 4;
const SIN_TOTALES: Totales = { total: 0, extras: 0, festivas: 0, nocturnas: 0 };

@Component({
  selector: 'app-cuadrantes',
  templateUrl: './cuadrantes.page.html',
  styleUrls: ['./cuadrantes.page.scss'],
  standalone: false,
})
export class CuadrantesPage {
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);
  private cdr = inject(ChangeDetectorRef);
  private cuadrantesSrv = inject(CuadrantesService);
  private vigilantesSrv = inject(VigilantesService);
  private turnosSrv = inject(TurnosService);
  private festivosSrv = inject(FestivosService);
  private ajustesSrv = inject(AjustesService);
  private route = inject(ActivatedRoute);
  private actionSheetCtrl = inject(ActionSheetController);
  private informesSrv = inject(InformesService);

  readonly GOMA = GOMA;
  readonly meses = MESES;
  anios: number[] = [];

  // Datos del cuadrante
  cuadranteId: number | null = null;
  anio: number;
  mes: number;
  servicio = '';
  puesto = 'Vigilante';
  modificado = false;

  // Catálogos
  vigilantes: Vigilante[] = [];
  turnos: Turno[] = [];
  mapaTurnos = new Map<string, Turno>();
  horasBase = 162;
  private festivosAnio: Festivo[] = [];
  private festivosSet = new Set<string>();

  // Cuadrícula
  dias: DiaMes[] = [];
  filas: FilaCuadrante[] = [];
  filaActiva: number | null = null;
  pincel: string | null = null;
  vista: 'todos' | 'servicio' = 'todos';

  private contador = 0;
  private arrastre: 'pintar' | 'borrar' | null = null;
  private filaArrastre: number | null = null;

  constructor() {
    const hoy = new Date();
    this.anio = hoy.getFullYear();
    this.mes = hoy.getMonth() + 1;
    this.anios = Array.from({ length: 8 }, (_, i) => this.anio - 1 + i);
    this.filas = this.filasVacias();
  }

  // ---------- Ciclo de vida ----------
  async ionViewWillEnter() {
  await this.cargarCatalogos();

  const params = this.route.snapshot.queryParamMap;
  const idCuadrante = Number(params.get('cuadrante')) || null;
  const idVigilante = Number(params.get('vigilante')) || null;

  if (idCuadrante) {
    if (idCuadrante !== this.cuadranteId) await this.abrir(idCuadrante);
    return;
  }

  if (idVigilante) {
    const v = this.vigilantes.find((x) => x.id === idVigilante);
    if (v && !this.estaEnCuadrante(v.id!)) {
      if (!this.servicio && v.servicio) this.servicio = v.servicio;
      this.anadirVigilante(v);
      this.cdr.detectChanges();
    }
  }
}

  puedeSalir(): Promise<boolean> {
    return this.confirmarDescarte();
  }

  private async cargarCatalogos() {
    const [vig, tur, hb] = await Promise.all([
      this.vigilantesSrv.listar(),
      this.turnosSrv.listar(),
      this.ajustesSrv.obtener('horas_base'),
    ]);
    this.vigilantes = vig;
    this.turnos = tur;
    this.horasBase = Number(hb) > 0 ? Number(hb) : 162;
    this.mapaTurnos = new Map(tur.map((t) => [t.codigo, t]));

    if (
      this.pincel !== GOMA &&
      (!this.pincel || !this.mapaTurnos.has(this.pincel))
    ) {
      this.pincel = tur.length ? tur[0].codigo : null;
    }

    // Si se borró un vigilante en su sección, se quita de las filas
    const ids = new Set(vig.map((v) => v.id));
    for (const f of this.filas) {
      if (f.vigilanteId && !ids.has(f.vigilanteId)) {
        f.vigilanteId = null;
        f.turnos = {};
      }
    }

    await this.cargarFestivos();
    this.construirDias();
    this.recalcular();
    this.cdr.detectChanges();
  }

  private async cargarFestivos() {
    const [a, b] = await Promise.all([
      this.festivosSrv.listar(this.anio),
      this.festivosSrv.listar(this.anio + 1),
    ]);
    this.festivosAnio = a;
    this.festivosSet = new Set([...a, ...b].map((f) => f.fecha));
  }

  private esFestivoFecha(dia: number): boolean {
    const f = new Date(this.anio, this.mes - 1, dia); // acepta días fuera del mes
    const dow = f.getDay();
    if (dow === 0 || dow === 6) return true;
    const iso = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
    return this.festivosSet.has(iso);
  }

  // ---------- Días y cálculos ----------
  private construirDias() {
    const n = new Date(this.anio, this.mes, 0).getDate();
    const prefijo = `${this.anio}-${String(this.mes).padStart(2, '0')}-`;
    const festivos = new Map<number, string>();
    for (const f of this.festivosAnio) {
      if (f.fecha.startsWith(prefijo))
        festivos.set(Number(f.fecha.slice(8)), f.descripcion);
    }
    this.dias = Array.from({ length: n }, (_, i) => {
      const d = i + 1;
      const dow = new Date(this.anio, this.mes - 1, d).getDay();
      const finde = dow === 0 || dow === 6;
      const festivoDesc = festivos.get(d);
      return {
        n: d,
        letra: LETRAS_DIA[dow],
        finde,
        esFestivo: finde || festivoDesc !== undefined,
        festivoDesc,
      };
    });
  }

  private totalesDe(f: FilaCuadrante): Totales {
    return calcularTotales(
      f.turnos,
      this.mapaTurnos,
      (d) => this.esFestivoFecha(d),
      this.horasBase,
    );
  }

  private recalcular() {
    for (const f of this.filas) f.totales = this.totalesDe(f);
  }

  fmt(n: number): string {
    return formatear(n);
  }

  colorTurno(codigo: string): string {
    const t = this.mapaTurnos.get(codigo);
    if (!t) return '#8b8f98';
    if (!t.horas_totales) return '#2e9e5b'; // vacaciones (0 horas)
    return PALETA[((t.id ?? 1) - 1) % PALETA.length];
  }

  // ---------- Mes y año ----------
  async cambiarMes(m: number) {
    this.mes = Number(m);
    await this.actualizarPeriodo();
  }

  async cambiarAnio(a: number) {
    this.anio = Number(a);
    await this.actualizarPeriodo();
  }

  private async actualizarPeriodo() {
    await this.cargarFestivos();
    this.construirDias();
    const n = this.dias.length;
    for (const f of this.filas) {
      for (const k of Object.keys(f.turnos)) {
        if (Number(k) > n) delete f.turnos[Number(k)];
      }
    }
    this.recalcular();
    this.cdr.detectChanges();
  }

  private asegurarAnio() {
    if (!this.anios.includes(this.anio)) {
      this.anios = [...this.anios, this.anio].sort((a, b) => a - b);
    }
  }

  // ---------- Filas y vigilantes ----------
  private nuevaFila(
    vigilanteId: number | null = null,
    turnos: Record<number, string> = {},
  ): FilaCuadrante {
    return {
      clave: ++this.contador,
      vigilanteId,
      turnos: { ...turnos },
      totales: { ...SIN_TOTALES },
    };
  }

  private filasVacias(): FilaCuadrante[] {
    return Array.from({ length: FILAS_INICIALES }, () => this.nuevaFila());
  }

  porClave(_: number, f: FilaCuadrante) {
    return f.clave;
  }

  get vigilantesEnCuadrante(): number {
    return this.filas.filter((f) => f.vigilanteId).length;
  }

  get vigilantesVisibles(): Vigilante[] {
    const s = this.normalizar(this.servicio);
    if (this.vista === 'todos' || !s) return this.vigilantes;
    return this.vigilantes.filter((v) => this.normalizar(v.servicio) === s);
  }

  nombre(v: Vigilante): string {
    return [v.nombre, v.apellido1, v.apellido2].filter(Boolean).join(' ');
  }

  nombreDe(id: number | null): string {
    const v = this.vigilantes.find((x) => x.id === id);
    return v ? this.nombre(v) : '';
  }

  opcionesFila(f: FilaCuadrante): Vigilante[] {
    const usados = new Set(
      this.filas
        .filter((x) => x !== f && x.vigilanteId)
        .map((x) => x.vigilanteId),
    );
    return this.vigilantes.filter((v) => !usados.has(v.id!));
  }

  estaEnCuadrante(id: number): boolean {
    return this.filas.some((f) => f.vigilanteId === id);
  }

  cambiarVigilante(f: FilaCuadrante, id: number | null) {
    f.vigilanteId = id;
    if (!id) f.turnos = {};
    f.totales = this.totalesDe(f);
    this.modificado = true;
  }

  anadirVigilante(v: Vigilante) {
    if (this.estaEnCuadrante(v.id!)) {
      this.aviso(`${this.nombre(v)} ya está en el cuadrante`, 'warning');
      return;
    }
    let fila = this.filas.find((f) => !f.vigilanteId);
    if (!fila) {
      fila = this.nuevaFila();
      this.filas.push(fila);
    }
    fila.vigilanteId = v.id!;
    this.modificado = true;
  }

  anadirFila() {
    this.filas.push(this.nuevaFila());
  }

  async eliminarFila() {
    const f = this.filas.find((x) => x.clave === this.filaActiva);
    if (!f) {
      await this.aviso(
        'Haz clic en el nombre de una fila para seleccionarla',
        'warning',
      );
      return;
    }
    if (Object.keys(f.turnos).length) {
      const alert = await this.alertCtrl.create({
        header: 'Eliminar fila',
        message: `Se quitará a ${this.nombreDe(f.vigilanteId)} y todos sus turnos de este cuadrante.`,
        buttons: [
          { text: 'Cancelar', role: 'cancel' },
          { text: 'Eliminar', role: 'destructive' },
        ],
      });
      await alert.present();
      if ((await alert.onDidDismiss()).role !== 'destructive') return;
    }
    this.filas = this.filas.filter((x) => x !== f);
    this.filaActiva = null;
    if (f.vigilanteId) this.modificado = true;
  }

  // ---------- Pintar turnos ----------
  iniciar(f: FilaCuadrante, dia: number, ev: MouseEvent) {
    if (ev.button !== 0) return;
    this.filaActiva = f.clave;
    if (!f.vigilanteId) {
      this.aviso('Elige primero el vigilante de esa fila', 'warning');
      return;
    }
    if (!this.pincel) {
      this.aviso('Elige un turno en la barra "Turno a asignar"', 'warning');
      return;
    }
    this.arrastre =
      this.pincel === GOMA || f.turnos[dia] === this.pincel
        ? 'borrar'
        : 'pintar';
    this.filaArrastre = f.clave;
    this.aplicar(f, dia);
  }

  arrastrar(f: FilaCuadrante, dia: number) {
    if (this.arrastre && this.filaArrastre === f.clave) this.aplicar(f, dia);
  }

  borrarCelda(f: FilaCuadrante, dia: number, ev: MouseEvent) {
    ev.preventDefault();
    if (f.turnos[dia]) {
      delete f.turnos[dia];
      f.totales = this.totalesDe(f);
      this.modificado = true;
    }
  }

  @HostListener('window:mouseup')
  terminarArrastre() {
    this.arrastre = null;
    this.filaArrastre = null;
  }

  private aplicar(f: FilaCuadrante, dia: number) {
    if (this.arrastre === 'borrar') delete f.turnos[dia];
    else f.turnos[dia] = this.pincel!;
    f.totales = this.totalesDe(f);
    this.modificado = true;
  }

  // ---------- Botones del cuadrante ----------
  async nuevo() {
    if (!(await this.confirmarDescarte())) return;
    if (this.cuadranteId !== null) {
      if (this.mes === 12) {
        this.mes = 1;
        this.anio++;
      } else {
        this.mes++;
      }
      this.asegurarAnio();
    }
    this.cuadranteId = null;
    this.filas = this.filasVacias();
    this.filaActiva = null;
    this.modificado = false;
    await this.actualizarPeriodo();
  }

  async cargar() {
    if (!(await this.confirmarDescarte())) return;
    const lista = await this.cuadrantesSrv.listar();
    if (!lista.length) {
      await this.aviso('Todavía no hay cuadrantes guardados');
      return;
    }
    const alert = await this.alertCtrl.create({
      header: 'Cargar cuadrante',
      inputs: lista.map((c, i) => ({
        type: 'radio' as const,
        label: `${this.capitalizar(MESES[c.mes - 1])} ${c.anio}${c.servicio ? ' · ' + c.servicio : ''}`,
        value: c.id,
        checked: i === 0,
      })),
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Cargar', role: 'confirm' },
      ],
    });
    await alert.present();
    const { data, role } = await alert.onDidDismiss();
    if (role !== 'confirm' || data?.values == null) return;
    await this.abrir(Number(data.values));
  }

  private async abrir(id: number) {
    const datos = await this.cuadrantesSrv.obtener(id);
    if (!datos) {
      await this.aviso('No se encontró el cuadrante', 'danger');
      return;
    }
    const c = datos.cuadrante;
    this.cuadranteId = c.id;
    this.anio = c.anio;
    this.mes = c.mes;
    this.servicio = c.servicio;
    this.puesto = c.puesto;
    this.asegurarAnio();

    await this.cargarFestivos();
    this.construirDias();
    this.filas = datos.filas.map((f) =>
      this.nuevaFila(f.vigilanteId, f.turnos),
    );
    while (this.filas.length < FILAS_INICIALES)
      this.filas.push(this.nuevaFila());
    this.filaActiva = null;
    this.recalcular();
    this.modificado = false;
    this.cdr.detectChanges();
  }

  async guardar() {
    const filas = this.filas.filter((f) => f.vigilanteId);
    if (!filas.length) {
      await this.aviso('Añade al menos un vigilante al cuadrante', 'warning');
      return;
    }
    const r = await this.cuadrantesSrv.guardar({
      id: this.cuadranteId ?? undefined,
      anio: this.anio,
      mes: this.mes,
      servicio: this.servicio.trim(),
      puesto: this.puesto.trim(),
      filas: filas.map((f) => ({
        vigilanteId: f.vigilanteId!,
        turnos: f.turnos,
      })),
    });
    if (!r.ok) {
      await this.aviso(r.error || 'No se pudo guardar', 'danger');
      return;
    }
    this.cuadranteId = r.id!;
    this.modificado = false;
    this.cdr.detectChanges();
    await this.aviso('Cuadrante guardado', 'success');
  }

  async borrar() {
    if (this.cuadranteId === null) return;
    const alert = await this.alertCtrl.create({
      header: 'Borrar cuadrante',
      message: `¿Seguro que quieres borrar el cuadrante de ${MESES[this.mes - 1]} de ${this.anio}? No se puede deshacer.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Borrar', role: 'destructive' },
      ],
    });
    await alert.present();
    if ((await alert.onDidDismiss()).role !== 'destructive') return;

    try {
      await this.cuadrantesSrv.eliminar(this.cuadranteId);
    } catch {
      await this.aviso('No se pudo borrar el cuadrante', 'danger');
      return;
    }
    this.cuadranteId = null;
    this.filas = this.filasVacias();
    this.filaActiva = null;
    this.modificado = false;
    this.cdr.detectChanges();
    await this.aviso('Cuadrante borrado');
  }

  async imprimir() {
  const informe = this.construirInforme();
  if (!informe) {
    await this.aviso('Añade al menos un vigilante al cuadrante', 'warning');
    return;
  }

  const hoja = await this.actionSheetCtrl.create({
    header: 'Imprimir cuadrante',
    buttons: [
      { text: 'Imprimir', icon: 'print-outline', data: 'imprimir' },
      { text: 'Guardar como PDF', icon: 'document-outline', data: 'pdf' },
      { text: 'Cancelar', icon: 'close-outline', role: 'cancel' },
    ],
  });
  await hoja.present();
  const { data } = await hoja.onDidDismiss();
  if (data !== 'imprimir' && data !== 'pdf') return;

  const html = generarHtmlCuadrante(informe);
  const r =
    data === 'imprimir'
      ? await this.informesSrv.imprimir(html)
      : await this.informesSrv.guardarPdf(html, nombreArchivoInforme(informe));

  if (r.ok) {
    await this.aviso(data === 'pdf' ? `PDF guardado en ${r.ruta}` : 'Enviado a la impresora', 'success');
  } else if (!r.cancelado) {
    await this.aviso(r.error || 'No se pudo generar el documento', 'danger');
  }
}

private construirInforme(): InformeCuadrante | null {
  const filas = this.filas.filter((f) => f.vigilanteId);
  if (!filas.length) return null;
  this.recalcular();

  const colores: Record<string, string> = {};
  for (const t of this.turnos) colores[t.codigo] = this.colorTurno(t.codigo);

  return {
    anio: this.anio,
    mes: this.mes,
    servicio: this.servicio.trim(),
    puesto: this.puesto.trim(),
    horasBase: this.horasBase,
    dias: this.dias,
    filas: filas.map((f) => ({
      nombre: this.nombreDe(f.vigilanteId),
      turnos: f.turnos,
      totales: f.totales,
    })),
    turnos: this.turnos,
    colores,
  };
}

  // ---------- Estado ----------
  get estadoTexto(): string {
    if (this.cuadranteId === null)
      return this.modificado ? 'Nuevo · sin guardar' : 'Nuevo';
    return this.modificado ? 'Cambios sin guardar' : 'Guardado';
  }

  get estadoColor(): string {
    if (this.modificado) return 'warning';
    return this.cuadranteId === null ? 'medium' : 'success';
  }

  // ---------- Utilidades ----------
  private async confirmarDescarte(): Promise<boolean> {
    if (!this.modificado) return true;
    const alert = await this.alertCtrl.create({
      header: 'Cambios sin guardar',
      message: 'Si continúas, se perderán los cambios del cuadrante actual.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Descartar cambios', role: 'destructive' },
      ],
    });
    await alert.present();
    return (await alert.onDidDismiss()).role === 'destructive';
  }

  private normalizar(t: string): string {
    return (t || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
  }

  private capitalizar(t: string): string {
    return t.charAt(0).toUpperCase() + t.slice(1);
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
