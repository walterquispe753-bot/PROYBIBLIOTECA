import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../auth/auth.service';
import { SuccessNotificationService } from '../../core/services/success-notification.service';
import { environment } from '../../../environments/environment';
import { GestionEjemplaresComponent } from './gestion-ejemplares.component';

describe('GestionEjemplaresComponent', () => {
  let httpTestingController: HttpTestingController;
  let component: GestionEjemplaresComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [GestionEjemplaresComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: { getToken: () => null, getUserName: () => 'bibliotecario' }
        },
        { provide: SuccessNotificationService, useValue: { show: jasmine.createSpy('show') } }
      ]
    });

    httpTestingController = TestBed.inject(HttpTestingController);
    component = TestBed.createComponent(GestionEjemplaresComponent).componentInstance;
  });

  afterEach(() => httpTestingController.verify());

  it('reactivates the text and shows it with its exemplar in active lists', async () => {
    const specimen = {
      codinv: 3,
      codt: 8,
      estado: 0,
      disponible: 0
    };
    component.confirmacion = { tipo: 'habilitar', registro: specimen };
    component.filtroTextos = 'bajas';
    component.filtroEjemplares = 'bajas';
    component.textoSeleccionado = '8';
    component.textosRegistrados = [{ codt: 8, titulo: 'El Anticristo', estado: 0 }];

    const operation = component.confirmarCambio();
    const updateRequest = httpTestingController.expectOne(`${environment.apiUrl}/ejemplares/3`);
    expect(updateRequest.request.body).toEqual(jasmine.objectContaining({
      codinv: 3,
      codt: 8,
      estado: 1,
      disponible: 1
    }));
    updateRequest.flush({ ...specimen, estado: 1, disponible: 1 });
    await Promise.resolve();

    httpTestingController.expectOne(`${environment.apiUrl}/ejemplares`).flush([
      { ...specimen, estado: 1, disponible: 1 }
    ]);
    await Promise.resolve();
    httpTestingController.expectOne(`${environment.apiUrl}/textos`).flush([
      { codt: 8, titulo: 'El Anticristo', estado: 1 }
    ]);

    await operation;

    expect(component.filtroTextos).toBe('activos');
    expect(component.filtroEjemplares).toBe('activos');
    expect(component.textosPagina.map(texto => texto.codt)).toEqual(['8']);
    expect(component.ejemplaresPagina.map(registro => registro['codinv'])).toEqual([3]);
  });
});
