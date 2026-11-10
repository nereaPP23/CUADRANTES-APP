import { Injectable } from '@angular/core';
import { ElectronBase } from './electron-base';

export interface AdjuntoCorreo {
  nombre: string;
  html: string;
}

export interface MensajeCorreo {
  destinatarios: string;
  asunto: string;
  mensaje: string;
  adjuntos: AdjuntoCorreo[];
}

@Injectable({ providedIn: 'root' })
export class CorreoService extends ElectronBase {
  enviar(
    m: MensajeCorreo,
  ): Promise<{ ok: boolean; enviados?: number; error?: string }> {
    return this.dentroDeZona(this.api.correoEnviar(m));
  }
}
