export interface Totales {
  total: number;
  extras: number;
  festivas: number;
  nocturnas: number;
}

export interface DiaMes {
  n: number;
  letra: string;
  finde: boolean;
  esFestivo: boolean;
  festivoDesc?: string;
}

export interface FilaCuadrante {
  clave: number;
  vigilanteId: number | null;
  turnos: Record<number, string>;
  totales: Totales;
}

export interface CuadranteResumen {
  id: number;
  anio: number;
  mes: number;
  servicio: string;
  puesto: string;
  vigilantes?: number;
}

export interface FilaGuardada {
  vigilanteId: number;
  turnos: Record<number, string>;
}

export interface CuadranteCompleto {
  cuadrante: CuadranteResumen;
  filas: FilaGuardada[];
}

export interface CuadranteParaGuardar {
  id?: number;
  anio: number;
  mes: number;
  servicio: string;
  puesto: string;
  filas: FilaGuardada[];
}
