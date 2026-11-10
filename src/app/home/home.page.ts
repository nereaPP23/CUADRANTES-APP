import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CuadranteResumen } from '../models/cuadrante';
import { AjustesService } from '../services/ajustes.service';
import { CuadrantesService } from '../services/cuadrantes.service';
import { FestivosService } from '../services/festivos.service';
import { TurnosService } from '../services/turnos.service';
import { VigilantesService } from '../services/vigilantes.service';
import { MESES } from '../shared/cuadrante';

interface Aviso {
  texto: string;
  enlace: string;
  accion: string;
}

interface ProximoFestivo {
  fecha: Date;
  descripcion: string;
  cuando: string;
}

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
export class HomePage {
  private cdr = inject(ChangeDetectorRef);
  private cuadrantesSrv = inject(CuadrantesService);
  private vigilantesSrv = inject(VigilantesService);
  private turnosSrv = inject(TurnosService);
  private festivosSrv = inject(FestivosService);
  private ajustesSrv = inject(AjustesService);

  hoy = new Date();
  cargado = false;

  numVigilantes = 0;
  numTurnos = 0;
  cuadrantesAnio = 0;
  cuadrantesMes: CuadranteResumen[] = [];
  proximos: ProximoFestivo[] = [];
  avisos: Aviso[] = [];

  async ionViewWillEnter() {
    await this.cargar();
  }

  get saludo(): string {
    const h = this.hoy.getHours();
    if (h < 14) return 'Buenos días';
    if (h < 21) return 'Buenas tardes';
    return 'Buenas noches';
  }

  get fechaLarga(): string {
    return this.hoy.toLocaleDateString('es-ES', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });
  }

  get nombreMes(): string {
    return MESES[this.hoy.getMonth()];
  }

  get anio(): number {
    return this.hoy.getFullYear();
  }

  private async cargar() {
    const hoy = new Date();
    this.hoy = hoy;
    const anio = hoy.getFullYear();
    const mes = hoy.getMonth() + 1;

    const [cuadrantes, vigilantes, turnos, festivosAnio, festivosSig, cuenta] = await Promise.all([
      this.cuadrantesSrv.listar(),
      this.vigilantesSrv.listar(),
      this.turnosSrv.listar(),
      this.festivosSrv.listar(anio),
      this.festivosSrv.listar(anio + 1),
      this.ajustesSrv.obtenerCorreo(),
    ]);

    this.numVigilantes = vigilantes.length;
    this.numTurnos = turnos.length;
    this.cuadrantesAnio = cuadrantes.filter((c) => c.anio === anio).length;
    this.cuadrantesMes = cuadrantes.filter((c) => c.anio === anio && c.mes === mes);

    // Próximos festivos (los fines de semana no se guardan como festivos)
    const iso = `${anio}-${String(mes).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
    const inicioHoy = new Date(anio, mes - 1, hoy.getDate());
    this.proximos = [...festivosAnio, ...festivosSig]
      .filter((f) => f.fecha >= iso)
      .slice(0, 5)
      .map((f) => {
        const [y, m, d] = f.fecha.split('-').map(Number);
        const fecha = new Date(y, m - 1, d);
        const dias = Math.round((fecha.getTime() - inicioHoy.getTime()) / 86400000);
        const cuando = dias === 0 ? 'Hoy' : dias === 1 ? 'Mañana' : `En ${dias} días`;
        return { fecha, descripcion: f.descripcion, cuando };
      });

    // Avisos
    const cuentaLista = !!(cuenta.host && cuenta.usuario && cuenta.tienePassword);
    const avisos: Aviso[] = [];
    if (!vigilantes.length) {
      avisos.push({ texto: 'Todavía no hay vigilantes.', enlace: '/vigilantes', accion: 'Añadir' });
    }
    if (!turnos.length) {
      avisos.push({ texto: 'Todavía no hay turnos definidos.', enlace: '/turnos', accion: 'Crear' });
    }
    if (!festivosAnio.length) {
      avisos.push({ texto: `No hay festivos de ${anio}.`, enlace: '/festivos', accion: 'Añadir' });
    }
    if (!cuentaLista) {
      avisos.push({ texto: 'La cuenta de correo no está configurada.', enlace: '/ajustes', accion: 'Configurar' });
    }
    this.avisos = avisos;

    this.cargado = true;
    this.cdr.detectChanges();
  }

  etiqueta(c: CuadranteResumen): string {
    const mes = MESES[c.mes - 1];
    return `${mes.charAt(0).toUpperCase()}${mes.slice(1)} ${c.anio}`;
  }
}