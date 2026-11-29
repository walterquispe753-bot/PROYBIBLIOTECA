import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from '../../features/auth/auth.service';
import { environment } from '../../../environments/environment';

/** Identificador compuesto de una asignación menú-proceso. */
export interface MeproId {
  codm: number;
  codp: number;
}

/** Relación retornada por el endpoint /mepro. */
export interface Mepro {
  id?: Partial<MeproId>;
  meproId?: Partial<MeproId>;
  codm?: number;
  codp?: number;
  menu?: { codm?: number };
  menus?: { codm?: number };
  proceso?: { codp?: number };
  procesos?: { codp?: number };
}

/** Proceso disponible para asociar a un menú. */
export interface Proceso {
  codp?: number;
  nombre?: string;
  descripcion?: string;
}

@Injectable({ providedIn: 'root' })
export class MenuProcesosService {
  private readonly procesosUrl = `${environment.apiUrl}/procesos`;
  private readonly meproUrl = `${environment.apiUrl}/mepro`;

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

  /** GET /procesos */
  getProcesos(): Observable<Proceso[]> {
    return this.http.get<Proceso[]>(this.procesosUrl, { headers: this.getHeaders() });
  }

  /** GET /mepro */
  getMepros(): Observable<Mepro[]> {
    return this.http.get<Mepro[]>(this.meproUrl, { headers: this.getHeaders() });
  }

  /** POST /mepro */
  createMepro(id: MeproId): Observable<Mepro> {
    return this.http.post<Mepro>(this.meproUrl, { id }, { headers: this.getHeaders() });
  }

  /** PUT /mepro/{codm}/{codp} */
  updateMepro(codm: number, codp: number, relacion: Mepro): Observable<Mepro> {
    return this.http.put<Mepro>(
      `${this.meproUrl}/${codm}/${codp}`,
      relacion,
      { headers: this.getHeaders() }
    );
  }

  /** PATCH /mepro/{codm}/{codp} */
  patchMepro(codm: number, codp: number, cambios: Partial<Mepro>): Observable<Mepro> {
    return this.http.patch<Mepro>(
      `${this.meproUrl}/${codm}/${codp}`,
      cambios,
      { headers: this.getHeaders() }
    );
  }

  /** DELETE /mepro/{codm}/{codp} */
  deleteMepro(codm: number, codp: number): Observable<void> {
    return this.http.delete<void>(
      `${this.meproUrl}/${codm}/${codp}`,
      { headers: this.getHeaders() }
    );
  }
}
