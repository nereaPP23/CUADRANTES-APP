import { NgZone, inject } from '@angular/core';

export abstract class ElectronBase {
  protected zone = inject(NgZone);

  protected get api() {
    return (window as any).api;
  }

  protected dentroDeZona<T>(promesa: Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      promesa.then(
        (valor) => this.zone.run(() => resolve(valor)),
        (error) => this.zone.run(() => reject(error)),
      );
    });
  }
}
