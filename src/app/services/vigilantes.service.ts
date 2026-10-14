import { Injectable, NgZone, inject } from '@angular/core';
import { Vigilante } from '../models/vigilante';

@Injectable({ providedIn: 'root' })
export class VigilantesService {
  private zone = inject(NgZone);

  private get api() {
    return (window as any).api;
  }

  // Devuelve la respuesta dentro de la zona de Angular para que la pantalla se refresque
  private dentroDeZona<T>(promesa: Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      promesa.then(
        (valor) => this.zone.run(() => resolve(valor)),
        (error) => this.zone.run(() => reject(error)),
      );
    });
  }

  listar(): Promise<Vigilante[]> {
    return this.dentroDeZona(this.api.vigilantesListar());
  }

  guardar(v: Vigilante): Promise<{ ok: boolean; id?: number; error?: string }> {
    return this.dentroDeZona(this.api.vigilantesGuardar(v));
  }

  eliminar(id: number): Promise<boolean> {
    return this.dentroDeZona(this.api.vigilantesEliminar(id));
  }
}
