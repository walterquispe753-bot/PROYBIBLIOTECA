import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PersonaService } from '../../core/services/persona.service';
import { SuccessNotificationService } from '../../core/services/success-notification.service';
import { environment } from '../../../environments/environment';
import { GestionDevolucionesComponent } from './gestion-devoluciones.component';

describe('GestionDevolucionesComponent', () => {
  let httpTestingController: HttpTestingController;
  let component: GestionDevolucionesComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [GestionDevolucionesComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: PersonaService, useValue: {} },
        { provide: SuccessNotificationService, useValue: { show: jasmine.createSpy('show') } }
      ]
    });

    httpTestingController = TestBed.inject(HttpTestingController);
    component = TestBed.createComponent(GestionDevolucionesComponent).componentInstance;
  });

  afterEach(() => httpTestingController.verify());

  it('filters loans by their header status rather than individual detail statuses', () => {
    const loan = (codip: number, estado: number, detalleEstado: number) => ({
      codip,
      fecha: '',
      estudiante: '',
      ci: null,
      login: '',
      fechaInicio: '',
      fechaFin: '',
      tipo: '',
      estado,
      detalles: [{
        codip,
        codinv: codip,
        titulo: '',
        estado: detalleEstado,
        registroApi: {}
      }],
      registroApi: { codip, estado }
    });
    component.prestamos = [loan(1, 1, 0), loan(2, 0, 1)];

    expect(component.prestamosFiltrados.map(prestamo => prestamo.codip)).toEqual([1]);

    component.filtroEstado = 'devueltos';
    expect(component.prestamosFiltrados.map(prestamo => prestamo.codip)).toEqual([2]);
  });

  it('marks a fully returned loan as returned and removes it from active loans', async () => {
    const loanRecord = { codip: 3, estado: 1, ci: 123, login: 'estudiante' };
    component.prestamos = [{
      codip: 3,
      fecha: '2026-11-30',
      estudiante: 'Estudiante',
      ci: 123,
      login: 'estudiante',
      fechaInicio: '2026-11-30',
      fechaFin: '2026-12-01',
      tipo: 'Domicilio',
      estado: 1,
      detalles: [{
        codip: 3,
        codinv: 7,
        titulo: 'Libro',
        estado: 1,
        registroApi: { codip: 3, codinv: 7, estado: 1 }
      }],
      registroApi: loanRecord
    }];
    component.prestamoSeleccionado = 3;
    component.ejemplaresMarcados = new Set([7]);

    const operation = component.confirmarDevolucion();
    httpTestingController.expectOne(`${environment.apiUrl}/mdevol`).flush([]);
    await Promise.resolve();

    httpTestingController.expectOne({
      method: 'POST',
      url: `${environment.apiUrl}/mdevol`
    }).flush({ coddev: 1 });
    await Promise.resolve();

    httpTestingController.expectOne({
      method: 'POST',
      url: `${environment.apiUrl}/ddevol`
    }).flush({});
    await Promise.resolve();

    httpTestingController.expectOne({
      method: 'PUT',
      url: `${environment.apiUrl}/dprestamo/3/7`
    }).flush({});
    await Promise.resolve();

    const loanUpdate = httpTestingController.expectOne({
      method: 'PUT',
      url: `${environment.apiUrl}/mprestamo/3`
    });
    expect(loanUpdate.request.body).toEqual(jasmine.objectContaining({ estado: 0 }));
    loanUpdate.flush({});
    await operation;

    expect(component.prestamos[0].estado).toBe(0);
    expect(component.prestamosFiltrados).toEqual([]);
    expect(component.prestamoSeleccionado).toBeNull();

    httpTestingController.expectOne(`${environment.apiUrl}/mdevol`).flush([]);
    httpTestingController.expectOne(`${environment.apiUrl}/ddevol`).flush([]);
  });
});
