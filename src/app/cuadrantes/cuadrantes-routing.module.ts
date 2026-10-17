import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { CuadrantesPage } from './cuadrantes.page';

const routes: Routes = [
  {
    path: '',
    component: CuadrantesPage,
    canDeactivate: [(page: CuadrantesPage) => page.puedeSalir()],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class CuadrantesPageRoutingModule {}
