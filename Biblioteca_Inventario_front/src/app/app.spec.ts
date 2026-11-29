import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  // Prepara el módulo de pruebas con el componente raíz antes de cada caso.
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  // Comprueba que Angular pueda crear la instancia del componente.
  it('should create the app', () => {
    // fixture controla el componente de prueba y app es su instancia.
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  // Comprueba que la plantilla muestre el título esperado.
  it('should render title', () => {
    // fixture instancia el componente; compiled permite consultar su HTML renderizado.
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Hello, Biblioteca_Inventario');
  });
});
