import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../../features/auth/auth.service';
import { environment } from '../../../environments/environment';

/** Campos disponibles de un rol; son opcionales para permitir respuestas parciales. */
export interface Rol {
  /** Código identificador del rol. */
  codr?: number;
  /** Nombre descriptivo del rol. */
  nombre?: string;
  /** Estado actual del rol. */
  estado?: number;
}

/** Datos que identifican una relación entre un rol y un menú. */
export interface RolMenu {
  codr?: number;
  codm?: number;
  id?: Partial<{ codr: number; codm: number }>;
  rolmeId?: Partial<{ codr: number; codm: number }>;
  role?: { codr?: number };
  roles?: { codr?: number };
  menu?: { codm?: number };
  menus?: { codm?: number };
  [key: string]: unknown;
}

/** Datos que identifican una asignación de rol a un usuario. */
export interface RolUsuario {
  codr?: number;
  login?: string;
  id?: Partial<{ codr: number; login: string }>;
  rolusuId?: Partial<{ codr: number; login: string }>;
  role?: { codr?: number };
  roles?: { codr?: number };
  user?: { login?: string };
  usuario?: { login?: string };
  usuarios?: { login?: string };
  [key: string]: unknown;
}

@Injectable({
  providedIn: 'root'
})
export class RolesService {
  /** Endpoint para consultar los roles registrados. */
  private apiUrl = `${environment.apiUrl}/roles`;
  private rolMenuUrl = `${environment.apiUrl}/rolme`;
  private rolUsuarioUrl = `${environment.apiUrl}/rolusu`;

  /** Recibe el cliente HTTP y el servicio que proporciona la sesión actual. */
  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  /** Genera encabezados JSON con el token de autenticación disponible. */
  private getHeaders(): HttpHeaders {
    // Prioriza el token del servicio y recurre al almacenamiento si hace falta.
    const token = this.authService.getToken() ?? sessionStorage.getItem('token') ?? localStorage.getItem('token') ?? '';
    return new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : ''
    });
  }

  /** Solicita al API la lista de roles. */
  getRoles(): Observable<Rol[]> {
    return this.http.get<Rol[]>(this.apiUrl, {
      headers: this.getHeaders()
    });
  }

  /** Crea un rol mediante POST /roles. */
  createRol(rol: Pick<Rol, 'nombre' | 'estado'>): Observable<Rol> {
    return this.http.post<Rol>(this.apiUrl, rol, { headers: this.getHeaders() });
  }

  /** Reemplaza un rol mediante PUT /roles/{codr}. */
  updateRol(codr: number, rol: Pick<Rol, 'nombre' | 'estado'>): Observable<Rol> {
    return this.http.put<Rol>(`${this.apiUrl}/${codr}`, rol, { headers: this.getHeaders() });
  }

  /** Actualiza parcialmente un rol mediante PATCH /roles/{codr}. */
  patchRol(codr: number, cambios: Partial<Rol>): Observable<Rol> {
    return this.http.patch<Rol>(`${this.apiUrl}/${codr}`, cambios, { headers: this.getHeaders() });
  }

  /** Elimina un rol mediante DELETE /roles/{codr}. */
  deleteRol(codr: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${codr}`, { headers: this.getHeaders() });
  }

  /** Lista relaciones rol-menú mediante GET /rolme. */
  getRolMenus(): Observable<RolMenu[]> {
    return this.http.get<RolMenu[]>(this.rolMenuUrl, { headers: this.getHeaders() });
  }

  /** Crea una relación rol-menú mediante POST /rolme. */
  createRolMenu(relacion: RolMenu): Observable<RolMenu> {
    return this.http.post<RolMenu>(this.rolMenuUrl, relacion, { headers: this.getHeaders() });
  }

  /** Reemplaza una relación rol-menú mediante PUT /rolme/{codr}/{codm}. */
  updateRolMenu(codr: number, codm: number, relacion: RolMenu): Observable<RolMenu> {
    return this.http.put<RolMenu>(
      `${this.rolMenuUrl}/${codr}/${codm}`,
      relacion,
      { headers: this.getHeaders() }
    );
  }

  /** Actualiza parcialmente una relación rol-menú mediante PATCH /rolme/{codr}/{codm}. */
  patchRolMenu(codr: number, codm: number, cambios: Partial<RolMenu>): Observable<RolMenu> {
    return this.http.patch<RolMenu>(
      `${this.rolMenuUrl}/${codr}/${codm}`,
      cambios,
      { headers: this.getHeaders() }
    );
  }

  /** Elimina una relación rol-menú mediante DELETE /rolme/{codr}/{codm}. */
  deleteRolMenu(codr: number, codm: number): Observable<void> {
    return this.http.delete<void>(
      `${this.rolMenuUrl}/${codr}/${codm}`,
      { headers: this.getHeaders() }
    );
  }

  /** Lista asignaciones rol-usuario mediante GET /rolusu. */
  getRolUsuarios(): Observable<RolUsuario[]> {
    return this.http.get<RolUsuario[]>(this.rolUsuarioUrl, { headers: this.getHeaders() });
  }

  /** Crea una asignación rol-usuario mediante POST /rolusu. */
  createRolUsuario(asignacion: RolUsuario): Observable<RolUsuario> {
    return this.http.post<RolUsuario>(
      this.rolUsuarioUrl,
      asignacion,
      { headers: this.getHeaders() }
    );
  }

  /** Reemplaza una asignación mediante PUT /rolusu/{codr}/{login}. */
  updateRolUsuario(codr: number, login: string, asignacion: RolUsuario): Observable<RolUsuario> {
    return this.http.put<RolUsuario>(
      `${this.rolUsuarioUrl}/${codr}/${encodeURIComponent(login)}`,
      asignacion,
      { headers: this.getHeaders() }
    );
  }

  /** Actualiza parcialmente una asignación mediante PATCH /rolusu/{codr}/{login}. */
  patchRolUsuario(
    codr: number,
    login: string,
    cambios: Partial<RolUsuario>
  ): Observable<RolUsuario> {
    return this.http.patch<RolUsuario>(
      `${this.rolUsuarioUrl}/${codr}/${encodeURIComponent(login)}`,
      cambios,
      { headers: this.getHeaders() }
    );
  }

  /** Elimina una asignación mediante DELETE /rolusu/{codr}/{login}. */
  deleteRolUsuario(codr: number, login: string): Observable<void> {
    return this.http.delete<void>(
      `${this.rolUsuarioUrl}/${codr}/${encodeURIComponent(login)}`,
      { headers: this.getHeaders() }
    );
  }
}
