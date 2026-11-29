import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from '../../features/auth/auth.service';
import { environment } from '../../../environments/environment';

/** Campos del menú administrados por el API. */
export interface Menu {
  codm?: number;
  nombre?: string;
  estado?: number;
}

@Injectable({ providedIn: 'root' })
export class MenusService {
  private readonly apiUrl = `${environment.apiUrl}/menus`;

  constructor(
    private readonly http: HttpClient,
    private readonly authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken()
      ?? sessionStorage.getItem('token')
      ?? localStorage.getItem('token')
      ?? '';

    return new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : ''
    });
  }

  /** GET /menus */
  getMenus(): Observable<Menu[]> {
    return this.http.get<Menu[]>(this.apiUrl, { headers: this.getHeaders() });
  }

  /** POST /menus */
  createMenu(menu: Pick<Menu, 'nombre' | 'estado'>): Observable<Menu> {
    return this.http.post<Menu>(this.apiUrl, menu, { headers: this.getHeaders() });
  }

  /** PUT /menus/{codm} */
  updateMenu(codm: number, menu: Pick<Menu, 'nombre' | 'estado'>): Observable<Menu> {
    return this.http.put<Menu>(`${this.apiUrl}/${codm}`, menu, { headers: this.getHeaders() });
  }

  /** PATCH /menus/{codm} */
  patchMenu(codm: number, cambios: Partial<Menu>): Observable<Menu> {
    return this.http.patch<Menu>(`${this.apiUrl}/${codm}`, cambios, { headers: this.getHeaders() });
  }

  /** DELETE /menus/{codm} */
  deleteMenu(codm: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${codm}`, { headers: this.getHeaders() });
  }
}
