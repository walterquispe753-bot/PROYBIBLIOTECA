import { Injectable, signal, PLATFORM_ID, Inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { tap } from 'rxjs/operators';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../../environments/environment';

interface RoleRecord {
  codr?: number;
  nombre?: string;
}

interface MenuRecord {
  codm?: number;
  nombre?: string;
  estado?: number;
}

interface RoleMenuRecord {
  codr?: number;
  codm?: number;
  id?: { codr?: number; codm?: number };
  rolmeId?: { codr?: number; codm?: number };
  role?: { codr?: number };
  roles?: { codr?: number };
  menu?: { codm?: number };
  menus?: { codm?: number };
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private apiUrl = `${environment.apiUrl}/auth/login`;
  private registerUrl = `${environment.apiUrl}/auth/register`;

  private currentToken: string | null = null;

  private readonly defaultMenusByRole: Record<string, string[]> = {
    administrador: [
      'Inicio',
      'Personal',
      'Libros',
      'Servicios'
    ],
    bibliotecario: [
      'Inicio',
      'Libros',
      'Servicios'
    ],
    cliente: [
      'Inicio',
      'Catálogo de Libros',
      'Mis Préstamos'
    ]
  };

  currentUser = signal<string | null>(null);
  currentProfilePhoto = signal<string | null>(null);
  currentRoles = signal<string[]>([]);
  currentRole = signal<string | null>(null);
  roleMenusMap = signal<{ [rol: string]: string[] }>({});
  currentMenus = signal<string[]>([]);
  currentDate = signal<string>('');

  constructor(
    private http: HttpClient,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    if (isPlatformBrowser(this.platformId)) {
      this.restoreStoredSession();
    }
  }

  private hasRoleMenuMapping(rol: string): boolean {
    return Object.keys(this.roleMenusMap()).some(
      key => this.normalizeRole(key) === this.normalizeRole(rol)
    );
  }

  private restoreStoredSession(): void {
    const token = sessionStorage.getItem('token');

    if (!token) {
      return;
    }

    if (this.isTokenExpired(token)) {
      this.logout();
      return;
    }

    this.currentToken = token;

    this.currentUser.set(
      sessionStorage.getItem('personName')
      ?? sessionStorage.getItem('username')
    );

    const roles = this.readStoredJson<string[]>('userRoles', []);
    const roleMenusMap = this.readStoredJson<{ [rol: string]: string[] }>('roleMenusMap', {});
    const menus = this.readStoredJson<string[]>('userMenus', []);
    const savedRole = sessionStorage.getItem('activeRole');

    this.currentRoles.set(Array.isArray(roles) ? roles : []);
    this.roleMenusMap.set(
      roleMenusMap && typeof roleMenusMap === 'object' && !Array.isArray(roleMenusMap)
        ? roleMenusMap
        : {}
    );

    const validRoles = this.currentRoles();
    const activeRole = validRoles.find(
      role => savedRole && this.normalizeRole(role) === this.normalizeRole(savedRole)
    ) ?? validRoles[0] ?? null;

    if (activeRole) {
      this.setRole(activeRole);

      if (!this.hasRoleMenuMapping(activeRole) && this.currentMenus().length === 0) {
        this.currentMenus.set(Array.isArray(menus) ? menus : []);
      }
    } else {
      this.currentRole.set(null);
      this.currentMenus.set(Array.isArray(menus) ? menus : []);
    }

    this.currentDate.set(sessionStorage.getItem('currentDate') ?? '');

    if (validRoles.some(role => !this.hasRoleMenuMapping(role))) {
      this.loadRoleMenusIfNeeded().subscribe({
        error: error => console.error('Error al restaurar los menús asignados:', error)
      });
    }
  }

  private readStoredJson<T>(key: string, fallback: T): T {
    try {
      const value = sessionStorage.getItem(key);
      return value ? JSON.parse(value) as T : fallback;
    } catch {
      return fallback;
    }
  }

  private isTokenExpired(token: string): boolean {
    try {
      const payload = token.split('.')[1];
      if (!payload) {
        return true;
      }

      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
      const decoded = JSON.parse(atob(base64));

      if (typeof decoded.exp !== 'number') {
        return true;
      }

      return Date.now() >= decoded.exp * 1000;
    } catch {
      return true;
    }
  }

  login(credentials: {
    login: string;
    passwd: string;
  }): Observable<any> {

    return this.http.post<any>(this.apiUrl, credentials).pipe(
      tap(response => {
        const token = response?.jwt ?? response?.token;

        if (!token) {
          throw new Error('El servidor no devolvió un token JWT');
        }

        const username = response?.username ?? response?.login ?? credentials.login;
        const personName = response?.user ?? response?.nombreCompleto ?? response?.name ?? username;
        const rolesServidor = response?.roles ?? response?.rol ?? [];
        const roleMenusServidor = response?.roleMenus ?? response?.menusPorRol ?? {};
        const menusServidor = response?.menus ?? [];
        const fechaServidor = response?.currentDate ?? response?.fecha ?? '';

        if (isPlatformBrowser(this.platformId)) {
          this.clearStoredSession();
        }

        this.currentToken = token;
        this.currentUser.set(personName);
        this.currentProfilePhoto.set(null);

        const rolesArray = (Array.isArray(rolesServidor) ? rolesServidor : [rolesServidor]).filter(
          (rol): rol is string => typeof rol === 'string' && rol.trim().length > 0
        );

        const roleMenusMap =
          roleMenusServidor && typeof roleMenusServidor === 'object' && !Array.isArray(roleMenusServidor)
            ? roleMenusServidor
            : {};

        const menusArray = (Array.isArray(menusServidor) ? menusServidor : [menusServidor]).filter(
          (menu): menu is string => typeof menu === 'string'
        );

        this.currentRoles.set(rolesArray);
        this.roleMenusMap.set(roleMenusMap);

        if (isPlatformBrowser(this.platformId)) {
          sessionStorage.setItem('token', token);
          sessionStorage.setItem('username', username);
          sessionStorage.setItem('personName', personName);
          sessionStorage.setItem('userRoles', JSON.stringify(rolesArray));
          sessionStorage.setItem('roleMenusMap', JSON.stringify(roleMenusMap));
        }

        if (rolesArray.length > 0) {
          this.setRole(rolesArray[0]);

          if (
            !this.hasRoleMenuMapping(rolesArray[0]) &&
            this.currentMenus().length === 0 &&
            menusArray.length > 0
          ) {
            this.currentMenus.set(menusArray);

            if (isPlatformBrowser(this.platformId)) {
              sessionStorage.setItem('userMenus', JSON.stringify(menusArray));
            }
          }
        } else {
          this.currentRole.set(null);
          this.currentMenus.set(menusArray);

          if (isPlatformBrowser(this.platformId)) {
            sessionStorage.removeItem('activeRole');
            sessionStorage.setItem('userMenus', JSON.stringify(menusArray));
          }
        }

        const fechaTexto = String(fechaServidor ?? '').trim();
        this.currentDate.set(fechaTexto);

        if (isPlatformBrowser(this.platformId)) {
          if (fechaTexto) {
            sessionStorage.setItem('currentDate', fechaTexto);
          } else {
            sessionStorage.removeItem('currentDate');
          }
        }
      }),
      switchMap(response =>
        this.loadRoleMenusIfNeeded().pipe(
          map(() => response)
        )
      )
    );
  }

  private loadRoleMenusIfNeeded(): Observable<void> {
    const rolesUsuario = this.currentRoles();
    const roleMenus = this.roleMenusMap();
    const rolesConMapa = new Set(
      Object.keys(roleMenus).map(role => this.normalizeRole(role))
    );
    const menusRequest = this.http.get<MenuRecord[]>(`${environment.apiUrl}/menus`);

    if (rolesUsuario.length === 0) {
      return menusRequest.pipe(
        map(menus => {
          this.currentMenus.set(this.filterActiveMenuNames(this.currentMenus(), menus));
          if (isPlatformBrowser(this.platformId)) {
            sessionStorage.setItem('userMenus', JSON.stringify(this.currentMenus()));
          }
        })
      );
    }

    const needsRoleAssignments = rolesUsuario.some(
      role => !rolesConMapa.has(this.normalizeRole(role))
    );

    if (!needsRoleAssignments) {
      return menusRequest.pipe(
        map(menus => this.filterStoredRoleMenus(menus))
      );
    }

    return forkJoin({
      roles: this.http.get<RoleRecord[]>(`${environment.apiUrl}/roles`),
      menus: menusRequest,
      asignaciones: this.http.get<RoleMenuRecord[]>(`${environment.apiUrl}/rolme`)
    }).pipe(
      map(({ roles, menus, asignaciones }) => {
        const loadedRoleMenus: Record<string, string[]> = {};

        rolesUsuario.forEach(roleName => {
          loadedRoleMenus[roleName] = [];
          const role = roles.find(item =>
            item.nombre && this.normalizeRole(item.nombre) === this.normalizeRole(roleName)
          );
          const roleId = Number(role?.codr);

          if (!Number.isInteger(roleId) || roleId <= 0) return;

          const assignedMenuNames = asignaciones
            .filter(assignment => this.getAssignedRoleId(assignment) === roleId)
            .map(assignment => {
              const menuId = this.getAssignedMenuId(assignment);
              return menus.find(menu =>
                Number(menu.codm) === menuId && Number(menu.estado) === 1
              )?.nombre;
            })
            .filter((name): name is string =>
              typeof name === 'string' && name.trim().length > 0
            );

          loadedRoleMenus[roleName] = [...new Set(assignedMenuNames)];
        });

        const updatedRoleMenus = {
          ...this.roleMenusMap(),
          ...loadedRoleMenus
        };
        this.roleMenusMap.set(updatedRoleMenus);
        this.filterStoredRoleMenus(menus);
      })
    );
  }

  private filterStoredRoleMenus(menus: MenuRecord[]): void {
    const updatedRoleMenus = Object.fromEntries(
      Object.entries(this.roleMenusMap()).map(([role, assignedMenus]) => [
        role,
        this.filterActiveMenuNames(assignedMenus, menus)
      ])
    );
    this.roleMenusMap.set(updatedRoleMenus);

    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.setItem('roleMenusMap', JSON.stringify(updatedRoleMenus));
    }

    const activeRole = this.currentRole();
    if (activeRole) {
      this.setRole(activeRole);
    }
  }

  private filterActiveMenuNames(names: string[], menus: MenuRecord[]): string[] {
    const activeNames = new Set(
      menus
        .filter((menu): menu is MenuRecord & { nombre: string } =>
          Number(menu.estado) === 1 && typeof menu.nombre === 'string'
        )
        .map(menu => this.normalizeMenuName(menu.nombre))
    );

    return Array.isArray(names)
      ? names.filter((name): name is string =>
        typeof name === 'string' && activeNames.has(this.normalizeMenuName(name))
      )
      : [];
  }

  private normalizeMenuName(name: string): string {
    return name.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
  }

  private getAssignedRoleId(assignment: RoleMenuRecord): number | null {
    const codr = Number(
      assignment.codr ??
      assignment.id?.codr ??
      assignment.rolmeId?.codr ??
      assignment.roles?.codr ??
      assignment.role?.codr
    );
    return Number.isInteger(codr) && codr > 0 ? codr : null;
  }

  private getAssignedMenuId(assignment: RoleMenuRecord): number | null {
    const codm = Number(
      assignment.codm ??
      assignment.id?.codm ??
      assignment.rolmeId?.codm ??
      assignment.menus?.codm ??
      assignment.menu?.codm
    );
    return Number.isInteger(codm) && codm > 0 ? codm : null;
  }

  register(credentials: {
    login: string;
    passwd: string;
    estado: number;
    codper: number;
  }): Observable<any> {
    return this.http.post<any>(this.registerUrl, credentials);
  }

  setRole(rol: string): void {
    const validRole = this.currentRoles().find(
      role => this.normalizeRole(role) === this.normalizeRole(rol)
    );

    if (!validRole) {
      return;
    }

    this.currentRole.set(validRole);

    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.setItem('activeRole', validRole);
    }

    const map = this.roleMenusMap();
    const roleKey = Object.keys(map).find(
      key => this.normalizeRole(key) === this.normalizeRole(validRole)
    );

    const menus = (roleKey ? map[roleKey] : undefined) ?? this.defaultMenusByRole[this.normalizeRole(validRole)];
    const menusValidos = Array.isArray(menus) ? menus : [];

    this.currentMenus.set(menusValidos);

    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.setItem('userMenus', JSON.stringify(menusValidos));
    }
  }

  updateRoleMenus(rol: string, menus: string[]): void {
    const map = this.roleMenusMap();
    const existingKey = Object.keys(map).find(
      key => this.normalizeRole(key) === this.normalizeRole(rol)
    );
    const roleKey = existingKey ?? rol;
    const updatedMap = { ...map, [roleKey]: [...menus] };

    this.roleMenusMap.set(updatedMap);

    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.setItem('roleMenusMap', JSON.stringify(updatedMap));
    }

    const activeRole = this.currentRole();
    if (!activeRole || this.normalizeRole(activeRole) !== this.normalizeRole(rol)) return;

    this.currentMenus.set([...menus]);

    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.setItem('userMenus', JSON.stringify(menus));
    }
  }

  private normalizeRole(rol: string): string {
    return rol
      .trim()
      .replace(/^ROLE[_\s-]*/i, '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('es');
  }

  logout(): void {
    this.currentToken = null;
    this.currentUser.set(null);
    this.currentProfilePhoto.set(null);
    this.currentRoles.set([]);
    this.currentRole.set(null);
    this.roleMenusMap.set({});
    this.currentMenus.set([]);
    this.currentDate.set('');

    if (isPlatformBrowser(this.platformId)) {
      this.clearStoredSession();
    }
  }

  private clearStoredSession(): void {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('username');
    sessionStorage.removeItem('personName');
    sessionStorage.removeItem('userRoles');
    sessionStorage.removeItem('activeRole');
    sessionStorage.removeItem('roleMenusMap');
    sessionStorage.removeItem('userMenus');
    sessionStorage.removeItem('currentDate');
    sessionStorage.removeItem('activeLoansCount');
  }

  isLoggedIn(): boolean {
    if (!this.currentToken) {
      return false;
    }

    if (this.isTokenExpired(this.currentToken)) {
      this.logout();
      return false;
    }

    return true;
  }

  getUserName(): string | null {
    return this.currentUser();
  }

  setProfilePhoto(photo: string | null): void {
    this.currentProfilePhoto.set(photo);
  }

  getUserRoles(): string[] {
    return this.currentRoles();
  }

  getToken(): string | null {
    return this.isLoggedIn() ? this.currentToken : null;
  }

  private parseCurrentDate(): Date | null {
    const raw = this.currentDate().trim();
    const value = raw.replace(/^\(|\)$/g, '').trim();

    if (!value) {
      return new Date();
    }

    const isoDate = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const localDate = value.match(/^(\d{2})-(\d{2})-(\d{4})$/);

    const [, year, month, day] = isoDate ?? [
      '',
      localDate?.[3] ?? '',
      localDate?.[2] ?? '',
      localDate?.[1] ?? ''
    ];

    if (isoDate || localDate) {
      const date = new Date(Number(year), Number(month) - 1, Number(day));
      return (
        date.getFullYear() === Number(year) &&
        date.getMonth() === Number(month) - 1 &&
        date.getDate() === Number(day)
      ) ? date : null;
    }

    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  // [MODIFICADO] Devuelve únicamente la fecha formateada en español, sin préstamos ni sufijos
  getFormattedDate(): string {
    const value = this.currentDate().trim();
    const date = this.parseCurrentDate();

    if (!date) {
      return value || new Date().toLocaleDateString('es-ES');
    }

    const parts = new Intl.DateTimeFormat('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).formatToParts(date);

    const part = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find(item => item.type === type)?.value ?? '';

    return `${part('weekday')}, ${part('day')} de ${part('month')} de ${part('year')}`;
  }

  getDateTimeValue(): string | null {
    const date = this.parseCurrentDate();
    if (!date) {
      return null;
    }

    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }
}