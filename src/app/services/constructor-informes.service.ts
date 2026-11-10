import { Injectable, inject } from '@angular/core';
import { DiaMes } from '../models/cuadrante';
import { Turno } from '../models/turno';
import { calcularTotales, LETRAS_DIA, PALETA } from '../shared/cuadrante';
import {
  generarHtmlCuadrante,
  nombreArchivoInforme,
} from '../shared/cuadrante-html';
import { AjustesService } from './ajustes.service';
import { CuadrantesService } from './cuadrantes.service';
import { FestivosService } from './festivos.service';
import { TurnosService } from './turnos.service';
import { VigilantesService } from './vigilantes.service';

@Injectable({ providedIn: 'root' })
export class ConstructorInformesService {
  private cuadrantesSrv = inject(CuadrantesService);
  private vigilantesSrv = inject(VigilantesService);
  private turnosSrv = inject(TurnosService);
  private festivosSrv = inject(FestivosService);
  private ajustesSrv = inject(AjustesService);

  // Mismo criterio de colores que la pantalla de Cuadrantes
  private color(t: Turno): string {
    if (!t.horas_totales) return '#2e9e5b';
    return PALETA[((t.id ?? 1) - 1) % PALETA.length];
  }

  async generarAdjuntos(
    ids: number[],
  ): Promise<{ nombre: string; html: string }[]> {
    const [vigilantes, turnos, hb] = await Promise.all([
      this.vigilantesSrv.listar(),
      this.turnosSrv.listar(),
      this.ajustesSrv.obtener('horas_base'),
    ]);
    const horasBase = Number(hb) > 0 ? Number(hb) : 162;
    const mapa = new Map(turnos.map((t) => [t.codigo, t]));
    const colores: Record<string, string> = {};
    for (const t of turnos) colores[t.codigo] = this.color(t);

    const nombres = new Map<number, string>(
      vigilantes.map((v) => [
        v.id!,
        [v.nombre, v.apellido1, v.apellido2].filter(Boolean).join(' '),
      ]),
    );

    // Festivos de cada año (y del siguiente, por los turnos del 31 de diciembre)
    const cache = new Map<number, Map<string, string>>();
    const festivosDe = async (anio: number) => {
      if (!cache.has(anio)) {
        const [a, b] = await Promise.all([
          this.festivosSrv.listar(anio),
          this.festivosSrv.listar(anio + 1),
        ]);
        cache.set(
          anio,
          new Map([...a, ...b].map((f) => [f.fecha, f.descripcion])),
        );
      }
      return cache.get(anio)!;
    };

    const resultado: { nombre: string; html: string }[] = [];
    for (const id of ids) {
      const datos = await this.cuadrantesSrv.obtener(id);
      if (!datos) continue;
      const c = datos.cuadrante;
      const festivos = await festivosDe(c.anio);

      const iso = (d: Date) =>
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

      const esFestivoFecha = (dia: number) => {
        const f = new Date(c.anio, c.mes - 1, dia);
        const dow = f.getDay();
        return dow === 0 || dow === 6 || festivos.has(iso(f));
      };

      const n = new Date(c.anio, c.mes, 0).getDate();
      const dias: DiaMes[] = Array.from({ length: n }, (_, i) => {
        const d = i + 1;
        const f = new Date(c.anio, c.mes - 1, d);
        const finde = f.getDay() === 0 || f.getDay() === 6;
        const festivoDesc = festivos.get(iso(f));
        return {
          n: d,
          letra: LETRAS_DIA[f.getDay()],
          finde,
          esFestivo: finde || festivoDesc !== undefined,
          festivoDesc,
        };
      });

      const informe = {
        anio: c.anio,
        mes: c.mes,
        servicio: c.servicio,
        puesto: c.puesto,
        horasBase,
        dias,
        filas: datos.filas.map((f) => ({
          nombre: nombres.get(f.vigilanteId) ?? '(vigilante eliminado)',
          turnos: f.turnos,
          totales: calcularTotales(f.turnos, mapa, esFestivoFecha, horasBase),
        })),
        turnos,
        colores,
      };
      resultado.push({
        nombre: nombreArchivoInforme(informe),
        html: generarHtmlCuadrante(informe),
      });
    }
    return resultado;
  }
}
