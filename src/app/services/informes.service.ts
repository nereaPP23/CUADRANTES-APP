import { Injectable } from '@angular/core';
import { ElectronBase } from './electron-base';

export interface ResultadoInforme {
  ok: boolean;
  ruta?: string;
  cancelado?: boolean;
  error?: string;
}

@Injectable({ providedIn: 'root' })
export class InformesService extends ElectronBase {
  guardarPdf(html: string, nombre: string): Promise<ResultadoInforme> {
    return this.dentroDeZona(this.api.informesGuardarPdf(html, nombre));
  }

  imprimir(html: string): Promise<ResultadoInforme> {
    return this.dentroDeZona(this.api.informesImprimir(html));
  }
}