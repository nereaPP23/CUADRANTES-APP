import { Component } from '@angular/core';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
export class HomePage {
  constructor() {}

  async ngOnInit() {
    const respuesta = await (window as any).api?.ping();
    console.log('Respuesta:', respuesta);
  }
}
