import { Injectable } from '@angular/core';
import {
  CuadranteCompleto,
  CuadranteParaGuardar,
  CuadranteResumen,
} from '../models/cuadrante';
import { ElectronBase } from './electron-base';

@Injectable({ providedIn: 'root' })
export class CuadrantesService extends ElectronBase {
  listar(): Promise<CuadranteResumen[]> {
    return this.dentroDeZona(this.api.cuadrantesListar());
  }

  obtener(id: number): Promise<CuadranteCompleto | null> {
    return this.dentroDeZona(this.api.cuadrantesObtener(id));
  }

  guardar(
    c: CuadranteParaGuardar,
  ): Promise<{ ok: boolean; id?: number; error?: string }> {
    return this.dentroDeZona(this.api.cuadrantesGuardar(c));
  }

  eliminar(id: number): Promise<{ ok: boolean }> {
    return this.dentroDeZona(this.api.cuadrantesEliminar(id));
  }
}
