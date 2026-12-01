import { PLATFORM_ID } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

describe('AuthService', () => {
  let authService: AuthService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: Router, useValue: {} }
      ]
    });

    authService = TestBed.inject(AuthService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
    sessionStorage.clear();
  });

  it('loads the assigned menus for the logged-in user roles', () => {
    let loginResponse: unknown;
    authService.login({ login: 'bibliotecario', passwd: 'password' }).subscribe(response => {
      loginResponse = response;
    });

    httpTestingController.expectOne(`${environment.apiUrl}/auth/login`).flush({
      jwt: 'test-token',
      roles: ['BIBLIOTECARIO']
    });

    httpTestingController.expectOne(`${environment.apiUrl}/roles`).flush([
      { codr: 3, nombre: 'BIBLIOTECARIO' }
    ]);
    httpTestingController.expectOne(`${environment.apiUrl}/menus`).flush([
      { codm: 1, nombre: 'Inicio', estado: 1 },
      { codm: 4, nombre: 'Libros', estado: 1 },
      { codm: 5, nombre: 'Reportes', estado: 0 }
    ]);
    httpTestingController.expectOne(`${environment.apiUrl}/rolme`).flush([
      { id: { codr: 3, codm: 1 } },
      { id: { codr: 3, codm: 4 } },
      { id: { codr: 3, codm: 5 } }
    ]);

    expect(loginResponse).toEqual(jasmine.objectContaining({ jwt: 'test-token' }));
    expect(authService.currentMenus()).toEqual(['Inicio', 'Libros']);
    expect(JSON.parse(sessionStorage.getItem('roleMenusMap') ?? '{}')).toEqual({
      BIBLIOTECARIO: ['Inicio', 'Libros']
    });
  });

  it('removes inactive menus from role assignments already returned by the server', () => {
    authService.login({ login: 'bibliotecario', passwd: 'password' }).subscribe();

    httpTestingController.expectOne(`${environment.apiUrl}/auth/login`).flush({
      jwt: 'test-token',
      roles: ['BIBLIOTECARIO'],
      roleMenus: { BIBLIOTECARIO: ['Inicio', 'Reportes'] }
    });

    httpTestingController.expectOne(`${environment.apiUrl}/menus`).flush([
      { codm: 1, nombre: 'Inicio', estado: 1 },
      { codm: 5, nombre: 'Reportes', estado: 0 }
    ]);

    expect(authService.currentMenus()).toEqual(['Inicio']);
    expect(authService.roleMenusMap()).toEqual({ BIBLIOTECARIO: ['Inicio'] });
    expect(JSON.parse(sessionStorage.getItem('userMenus') ?? '[]')).toEqual(['Inicio']);
  });

  it('keeps an explicitly empty role assignment instead of using generic login menus', () => {
    authService.login({ login: 'bibliotecario', passwd: 'password' }).subscribe();

    httpTestingController.expectOne(`${environment.apiUrl}/auth/login`).flush({
      jwt: 'test-token',
      roles: ['BIBLIOTECARIO'],
      menus: ['Inicio']
    });
    httpTestingController.expectOne(`${environment.apiUrl}/roles`).flush([
      { codr: 3, nombre: 'BIBLIOTECARIO' }
    ]);
    httpTestingController.expectOne(`${environment.apiUrl}/menus`).flush([
      { codm: 1, nombre: 'Inicio', estado: 1 }
    ]);
    httpTestingController.expectOne(`${environment.apiUrl}/rolme`).flush([]);

    expect(authService.currentMenus()).toEqual([]);
    expect(JSON.parse(sessionStorage.getItem('roleMenusMap') ?? '{}')).toEqual({
      BIBLIOTECARIO: []
    });
  });
});
