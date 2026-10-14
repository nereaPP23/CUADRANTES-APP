import { Injectable } from '@angular/core';
import { Vigilante } from '../models/vigilante';

@Injectable({ providedIn: 'root' })
export class VigilantesService {
  private get api() {
    return (window as any).api;
  }

  listar(): Promise<Vigilante[]> {
    return this.api.vigilantesListar();
  }

  guardar(v: Vigilante): Promise<{ ok: boolean; id?: number; error?: string }> {
    return this.api.vigilantesGuardar(v);
  }

  eliminar(id: number): Promise<boolean> {
    return this.api.vigilantesEliminar(id);
  }
}
