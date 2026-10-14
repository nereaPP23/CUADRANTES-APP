import { Injectable, NgZone, inject } from '@angular/core';
import { Turno } from '../models/turno';

@Injectable({ providedIn: 'root' })
export class TurnosService {
  private zone = inject(NgZone);

  private get api() {
    return (window as any).api;
  }

  private dentroDeZona<T>(promesa: Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      promesa.then(
        (valor) => this.zone.run(() => resolve(valor)),
        (error) => this.zone.run(() => reject(error)),
      );
    });
  }

  listar(): Promise<Turno[]> {
    return this.dentroDeZona(this.api.turnosListar());
  }

  guardar(t: Turno): Promise<{ ok: boolean; id?: number; error?: string }> {
    return this.dentroDeZona(this.api.turnosGuardar(t));
  }

  eliminar(id: number): Promise<{ ok: boolean; error?: string }> {
    return this.dentroDeZona(this.api.turnosEliminar(id));
  }
}
