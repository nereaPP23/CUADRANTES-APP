export interface Turno {
  id?: number;
  codigo: string;
  hora_inicio: string;
  hora_fin: string;
  horas_totales?: number;
  horas_nocturnas?: number;
}
