import { Injectable, NgZone, inject } from '@angular/core';
import { Festivo } from '../models/festivo';

@Injectable({ providedIn: 'root' })
export class FestivosService {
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

  listar(anio: number): Promise<Festivo[]> {
    return this.dentroDeZona(this.api.festivosListar(anio));
  }

  guardar(f: Festivo): Promise<{ ok: boolean; id?: number; error?: string }> {
    return this.dentroDeZona(this.api.festivosGuardar(f));
  }

  eliminar(id: number): Promise<{ ok: boolean }> {
    return this.dentroDeZona(this.api.festivosEliminar(id));
  }

  nacionales(anio: number): Promise<{ anadidos: number; existentes: number }> {
    return this.dentroDeZona(this.api.festivosNacionales(anio));
  }
}
