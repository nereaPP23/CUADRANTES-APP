import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  constructor() {}

  paginas = [
    { titulo: 'Inicio', url: '/home', icono: 'home-outline' },
    { titulo: 'Vigilantes', url: '/vigilantes', icono: 'people-outline' },
    { titulo: 'Turnos', url: '/turnos', icono: 'time-outline' },
    { titulo: 'Festivos', url: '/festivos', icono: 'flag-outline' },
  ];
}
