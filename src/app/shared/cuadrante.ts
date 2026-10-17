import { Totales } from '../models/cuadrante';
import { Turno } from '../models/turno';

export const MESES = [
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

export const LETRAS_DIA = ['D', 'L', 'M', 'X', 'J', 'V', 'S']; // getDay(): 0 = domingo

export const PALETA = [
  '#3b6fd8',
  '#e8892b',
  '#7a52c7',
  '#1f9d8b',
  '#d6475f',
  '#8a9a1f',
  '#2d8fc4',
  '#a8567e',
];

const redondear = (n: number) => Math.round(n * 100) / 100;

export function calcularTotales(
  turnosFila: Record<number, string>,
  turnos: Map<string, Turno>,
  esFestivoFecha: (dia: number) => boolean, // dia puede ser n+1 (el día siguiente)
  horasBase: number,
): Totales {
  let total = 0,
    festivas = 0,
    nocturnas = 0;
  for (const [diaTxt, codigo] of Object.entries(turnosFila)) {
    const t = turnos.get(codigo);
    if (!t) continue;
    const dia = Number(diaTxt);
    const horas = t.horas_totales ?? 0;
    total += horas;
    nocturnas += t.horas_nocturnas ?? 0;

    // Horas festivas: se reparte el turno entre el día de inicio y el siguiente
    const dur = Math.round(horas * 60);
    const [h, m] = (t.hora_inicio || '00:00').split(':').map(Number);
    const ini = h * 60 + m;
    const enDiaInicio = Math.min(dur, 1440 - ini);
    const enDiaSiguiente = dur - enDiaInicio;
    let min = 0;
    if (esFestivoFecha(dia)) min += enDiaInicio;
    if (enDiaSiguiente > 0 && esFestivoFecha(dia + 1)) min += enDiaSiguiente;
    festivas += min / 60;
  }
  return {
    total: redondear(total),
    extras: redondear(Math.max(0, total - horasBase)),
    festivas: redondear(festivas),
    nocturnas: redondear(nocturnas),
  };
}

export function formatear(n: number): string {
  return n.toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
