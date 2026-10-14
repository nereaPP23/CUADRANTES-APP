import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VigilantesPage } from './vigilantes.page';

describe('VigilantesPage', () => {
  let component: VigilantesPage;
  let fixture: ComponentFixture<VigilantesPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(VigilantesPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
