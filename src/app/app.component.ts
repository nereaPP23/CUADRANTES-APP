import { Component, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  private router = inject(Router);

  paginas = [
    { titulo: 'Inicio', url: '/home', icono: 'home-outline' },
    { titulo: 'Cuadrantes', url: '/cuadrantes', icono: 'calendar-outline' },
    { titulo: 'Vigilantes', url: '/vigilantes', icono: 'people-outline' },
    { titulo: 'Turnos', url: '/turnos', icono: 'time-outline' },
    { titulo: 'Festivos', url: '/festivos', icono: 'flag-outline' },
    { titulo: 'Email', url: '/email', icono: 'mail-outline' },
    { titulo: 'Ajustes', url: '/ajustes', icono: 'settings-outline' },
  ];

  private preferencia = localStorage.getItem('menuCompacto') === '1';
  private enCuadrantes = false;
  compacto = this.preferencia;

  constructor() {
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe((e) => {
        this.enCuadrantes = (e as NavigationEnd).urlAfterRedirects.startsWith(
          '/cuadrantes',
        );
        this.compacto = this.enCuadrantes ? true : this.preferencia;
      });
  }

  alternar() {
    this.compacto = !this.compacto;
    if (!this.enCuadrantes) {
      this.preferencia = this.compacto;
      localStorage.setItem('menuCompacto', this.compacto ? '1' : '0');
    }
  }
}
