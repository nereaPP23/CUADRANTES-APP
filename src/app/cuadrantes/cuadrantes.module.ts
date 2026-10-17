import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular/lazy';

import { CuadrantesPageRoutingModule } from './cuadrantes-routing.module';

import { CuadrantesPage } from './cuadrantes.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    CuadrantesPageRoutingModule
  ],
  declarations: [CuadrantesPage]
})
export class CuadrantesPageModule {}
