import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular/lazy';

import { FestivosPageRoutingModule } from './festivos-routing.module';

import { FestivosPage } from './festivos.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    IonicModule,
    FestivosPageRoutingModule,
  ],
  declarations: [FestivosPage],
})
export class FestivosPageModule {}
