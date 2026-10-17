import { Injectable } from '@angular/core';
import { ElectronBase } from './electron-base';

@Injectable({ providedIn: 'root' })
export class AjustesService extends ElectronBase {
  obtener(clave: string): Promise<string | null> {
    return this.dentroDeZona(this.api.ajustesObtener(clave));
  }

  guardar(clave: string, valor: string | number): Promise<{ ok: boolean }> {
    return this.dentroDeZona(this.api.ajustesGuardar(clave, valor));
  }
}
