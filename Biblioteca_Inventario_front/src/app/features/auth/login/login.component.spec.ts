import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of } from 'rxjs';
import { Router } from '@angular/router';

import { AuthService } from '../auth.service';
import { PersonaService } from '../../../core/services/persona.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  // Entorno de prueba que expone la instancia y el elemento del componente.
  let fixture: ComponentFixture<LoginComponent>;
  // Instancia sometida a las verificaciones.
  let component: LoginComponent;
  // Doble de prueba para controlar las respuestas de autenticación.
  let authService: jasmine.SpyObj<AuthService>;
  // Doble de prueba para las consultas de datos personales.
  let personaService: jasmine.SpyObj<PersonaService>;
  // Doble de prueba que permite verificar las redirecciones.
  let router: jasmine.SpyObj<Router>;

  /** Prepara dobles de servicios, módulos y componente antes de cada prueba. */
  beforeEach(async () => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', [
      'login',
      'isLoggedIn',
      'logout',
      'getUserName',
      'getToken'
    ]);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    personaService = jasmine.createSpyObj<PersonaService>('PersonaService', ['getUsuarios', 'getPersonas', 'getFoto', 'getPhotoUrl']);

    await TestBed.configureTestingModule({
      imports: [LoginComponent, ReactiveFormsModule],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: PersonaService, useValue: personaService },
        { provide: Router, useValue: router }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    component.connectionMode = true;
    fixture.detectChanges();
  });

  /** Comprueba que una respuesta sin token no autentica ni redirige. */
  it('should not authenticate when the backend response is not a valid login token', () => {
    // Simula una respuesta del backend sin un token válido.
    authService.login.and.returnValue(of({ message: 'Usuario o contraseña incorrectos' }));
    spyOn(component.authenticated, 'emit');

    component.loginForm.setValue({
      login: 'usuario',
      passwd: 'mal'
    });

    component.onSubmit();

    expect(component.errorMessage).toBe('Usuario o contraseña incorrectos');
    expect(component.authenticated.emit).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
