import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular/lazy';

import { VigilantesPageRoutingModule } from './vigilantes-routing.module';

import { VigilantesPage } from './vigilantes.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    IonicModule,
    VigilantesPageRoutingModule,
  ],
  declarations: [VigilantesPage],
})
export class VigilantesPageModule {}
