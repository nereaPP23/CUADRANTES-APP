import { DiaMes, Totales } from '../models/cuadrante';
import { Turno } from '../models/turno';
import { MESES, formatear } from './cuadrante';

export interface FilaInforme {
  nombre: string;
  turnos: Record<number, string>;
  totales: Totales;
}

export interface InformeCuadrante {
  anio: number;
  mes: number;
  servicio: string;
  puesto: string;
  horasBase: number;
  dias: DiaMes[];
  filas: FilaInforme[];
  turnos: Turno[];
  colores: Record<string, string>;
}

const esc = (t: unknown) =>
  String(t ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const horas = (n?: number) =>
  `${(n ?? 0).toLocaleString('es-ES', { maximumFractionDigits: 2 })} h`;

export function nombreArchivoInforme(i: InformeCuadrante): string {
  const mm = String(i.mes).padStart(2, '0');
  const serv = i.servicio
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return `Cuadrante_${i.anio}-${mm}${serv ? '_' + serv : ''}.pdf`;
}

export function generarHtmlCuadrante(i: InformeCuadrante): string {
  const usados = new Set<string>();
  for (const f of i.filas) for (const c of Object.values(f.turnos)) usados.add(c);

  const leyenda = i.turnos
    .filter((t) => usados.has(t.codigo))
    .map((t) => {
      const texto =
        t.codigo === 'V'
          ? 'Vacaciones'
          : `de ${esc(t.hora_inicio)} a ${esc(t.hora_fin)} · ${horas(t.horas_totales)}`;
      return `<span class="ley"><b style="background:${esc(i.colores[t.codigo] ?? '#888')}">${esc(t.codigo)}</b> ${texto}</span>`;
    })
    .join('');

  const cabDias = i.dias
    .map((d) => `<th class="dia${d.esFestivo ? ' fest' : ''}">${esc(d.letra)}<br>${d.n}</th>`)
    .join('');

  const filas = i.filas
    .map((f) => {
      const celdas = i.dias
        .map((d) => {
          const c = f.turnos[d.n];
          if (c) {
            return `<td class="t" style="background:${esc(i.colores[c] ?? '#888')}">${esc(c)}</td>`;
          }
          return `<td${d.esFestivo ? ' class="fest"' : ''}></td>`;
        })
        .join('');
      const extra = f.totales.extras > 0 ? ' class="tot extra"' : ' class="tot"';
      return `<tr>
        <td class="nombre">${esc(f.nombre)}</td>${celdas}
        <td class="tot">${formatear(f.totales.total)}</td>
        <td${extra}>${formatear(f.totales.extras)}</td>
        <td class="tot">${formatear(f.totales.festivas)}</td>
        <td class="tot">${formatear(f.totales.nocturnas)}</td>
      </tr>`;
    })
    .join('');

  const mes = MESES[i.mes - 1];
  const titulo = `Cuadrante de ${mes} de ${i.anio}`;
  const generado = new Date().toLocaleDateString('es-ES');

  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title>
<style>
  @page { size: A4 landscape; margin: 10mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #111;
         -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  h1 { font-size: 15pt; margin: 0 0 2mm; text-transform: capitalize; }
  .meta { display: flex; gap: 12mm; font-size: 9pt; margin-bottom: 4mm; }
  table { border-collapse: collapse; width: 100%; table-layout: fixed; }
  th, td { border: 0.3mm solid #666; text-align: center; padding: 0; height: 7mm;
           font-size: 6.5pt; overflow: hidden; white-space: nowrap; }
  tr { break-inside: avoid; }
  th { background: #f0f0f0; height: 9mm; line-height: 1.25; }
  th.nombre { text-align: left; padding-left: 1.5mm; font-size: 8pt; }
  td.nombre { text-align: left; padding-left: 1.5mm; font-size: 8pt; }
  th.dia.fest { background: #ffcc00; }
  td.fest { background: #ffe680; }
  td.t { color: #fff; font-weight: 700; }
  .tot { font-size: 8pt; font-weight: 700; }
  .extra { color: #c00000; }
  .leyenda { margin-top: 5mm; font-size: 8pt; display: flex; flex-wrap: wrap; gap: 3mm 8mm; }
  .ley b { display: inline-block; min-width: 7mm; padding: 0.5mm 1.5mm; margin-right: 1.5mm;
           color: #fff; text-align: center; border-radius: 1mm; }
  .pie { margin-top: 4mm; font-size: 7.5pt; color: #555; display: flex; justify-content: space-between; }
</style></head>
<body>
  <h1>${esc(titulo)}</h1>
  <div class="meta">
    <span><b>Servicio:</b> ${esc(i.servicio) || '—'}</span>
    <span><b>Puesto:</b> ${esc(i.puesto) || '—'}</span>
  </div>
  <table>
    <colgroup>
      <col style="width:46mm">${i.dias.map(() => '<col>').join('')}
      <col style="width:15mm"><col style="width:15mm"><col style="width:15mm"><col style="width:15mm">
    </colgroup>
    <thead><tr>
      <th class="nombre">Nombre</th>${cabDias}
      <th>Total</th><th>Extras</th><th>Festivas</th><th>Noct.</th>
    </tr></thead>
    <tbody>${filas}</tbody>
  </table>
  <div class="leyenda">${leyenda}</div>
  <div class="pie">
    <span>Horas base: ${horas(i.horasBase)}. Amarillo: fin de semana o festivo.</span>
    <span>Generado el ${generado}</span>
  </div>
</body></html>`;
}