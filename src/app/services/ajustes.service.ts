import { Injectable } from '@angular/core';
import { ElectronBase } from './electron-base';

export interface ConfigCorreo {
  host: string;
  puerto: number;
  seguro: boolean;
  usuario: string;
  remitente: string;
  tienePassword: boolean;
}

export interface GuardarCorreo {
  host: string;
  puerto: number;
  seguro: boolean;
  usuario: string;
  password: string;
  remitente: string;
}

export interface ResultadoArchivo {
  ok: boolean;
  ruta?: string;
  cancelado?: boolean;
  error?: string;
}

@Injectable({ providedIn: 'root' })
export class AjustesService extends ElectronBase {
  obtener(clave: string): Promise<string | null> {
    return this.dentroDeZona(this.api.ajustesObtener(clave));
  }

  guardar(clave: string, valor: string | number): Promise<{ ok: boolean }> {
    return this.dentroDeZona(this.api.ajustesGuardar(clave, valor));
  }

  obtenerCorreo(): Promise<ConfigCorreo> {
    return this.dentroDeZona(this.api.correoObtener());
  }

  guardarCorreo(c: GuardarCorreo): Promise<{ ok: boolean; error?: string }> {
    return this.dentroDeZona(this.api.correoGuardar(c));
  }

  exportar(): Promise<ResultadoArchivo> {
    return this.dentroDeZona(this.api.respaldoExportar());
  }

  importar(): Promise<ResultadoArchivo> {
    return this.dentroDeZona(this.api.respaldoImportar());
  }
}