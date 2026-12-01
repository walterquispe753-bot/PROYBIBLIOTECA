import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PersonaService } from '../../core/services/persona.service';
import { SuccessNotificationService } from '../../core/services/success-notification.service';
import { environment } from '../../../environments/environment';
import { AnulacionDevolucionesComponent } from './anulacion-devoluciones.component';

describe('AnulacionDevolucionesComponent', () => {
  let httpTestingController: HttpTestingController;
  let component: AnulacionDevolucionesComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AnulacionDevolucionesComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: PersonaService,
          useValue: { getPersonas: () => of([]), getDatos: () => of([]) }
        },
        { provide: SuccessNotificationService, useValue: { show: jasmine.createSpy('show') } }
      ]
    });

    httpTestingController = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AnulacionDevolucionesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    httpTestingController.expectOne(`${environment.apiUrl}/mdevol`).flush([
      { coddev: 5, codip: 3, estado: 1, fecha: '2026-11-30' }
    ]);
    httpTestingController.expectOne(`${environment.apiUrl}/ddevol`).flush([
      { id: { coddev: 5, codinv: 7 }, coddev: 5, codinv: 7 }
    ]);
    httpTestingController.expectOne(`${environment.apiUrl}/mprestamo`).flush([
      { codip: 3, estado: 0, ci: 123, login: 'estudiante' }
    ]);
    httpTestingController.expectOne(`${environment.apiUrl}/dprestamo`).flush([
      { id: { codip: 3, codinv: 7 }, codip: 3, codinv: 7, estado: 0 }
    ]);
    httpTestingController.expectOne(`${environment.apiUrl}/ejemplares`).flush([
      { codinv: 7, codt: 9, disponible: 1, estado: 1 }
    ]);
    httpTestingController.expectOne(`${environment.apiUrl}/textos`).flush([
      { codt: 9, titulo: 'Libro' }
    ]);
  });

  afterEach(() => httpTestingController.verify());

  it('restores the loan to active when its return is annulled', async () => {
    component.devolucionPendiente = component.devoluciones[0];
    const operation = component.confirmarAnulacion();

    httpTestingController.expectOne({
      method: 'PUT',
      url: `${environment.apiUrl}/dprestamo/3/7`
    }).flush({});
    await Promise.resolve();

    const loanUpdate = httpTestingController.expectOne({
      method: 'PUT',
      url: `${environment.apiUrl}/mprestamo/3`
    });
    expect(loanUpdate.request.body).toEqual(jasmine.objectContaining({ estado: 1 }));
    loanUpdate.flush({});
    await Promise.resolve();

    httpTestingController.expectOne({
      method: 'PUT',
      url: `${environment.apiUrl}/ejemplares/7`
    }).flush({});
    await Promise.resolve();

    httpTestingController.expectOne({
      method: 'PUT',
      url: `${environment.apiUrl}/mdevol/5`
    }).flush({});
    await operation;

    expect(component.devoluciones[0].estado).toBe(0);
    expect(component.devolucionesFiltradas).toEqual([]);
  });
});
