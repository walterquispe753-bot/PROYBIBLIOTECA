import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { AuthService } from '../../features/auth/auth.service';
import { environment } from '../../../environments/environment';

/** Datos principales de una persona usados por las operaciones del API. */
export interface Persona {
  /** Identificador único de la persona. */
  codper: number;
  /** Nombre de pila. */
  nombre: string;
  /** Primer apellido. */
  ap: string;
  /** Segundo apellido. */
  am: string;
  /** Género registrado. */
  genero: string;
  /** Estado de actividad de la persona. */
  estado: number;
  /** Tipo de persona dentro del sistema. */
  tipoper: string;
  /** Ruta o contenido de la fotografía; puede no existir. */
  foto: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class PersonaService {
  /** Endpoint para consultar y modificar personas. */
  private apiUrl = `${environment.apiUrl}/personas`;
  /** Endpoint para consultar y crear datos complementarios. */
  private datosUrl = `${environment.apiUrl}/datos`;

  /** Recibe el cliente HTTP y el servicio que proporciona la sesión actual. */
  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  /** Construye encabezados JSON con el token de autenticación disponible. */
  private getHeaders(): HttpHeaders {
    // Prioriza el token del servicio y luego busca los almacenamientos del navegador.
    const token = this.authService.getToken() ?? sessionStorage.getItem('token') ?? localStorage.getItem('token') ?? '';
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    });
  }

  // Cabecera especial para Multipart (SIN Content-Type para que el navegador maneje el boundary)
  /** Crea encabezados de autenticación para solicitudes multipart/form-data. */
  private getAuthHeaders(): HttpHeaders {
    // No establece Content-Type para permitir que el navegador añada el boundary.
    const token = this.authService.getToken() ?? sessionStorage.getItem('token') ?? localStorage.getItem('token') ?? '';
    return new HttpHeaders({
      'Authorization': token ? `Bearer ${token}` : ''
    });
  }

  /** Obtiene la lista de personas desde el API. */
  getPersonas(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl, { headers: this.getHeaders() });
  }

  /** Obtiene los datos complementarios de personas desde el API. */
  getDatos(): Observable<any[]> {
    return this.http.get<any[]>(this.datosUrl, { headers: this.getHeaders() });
  }

  /** Obtiene los teléfonos registrados. */
  getTelefonos(): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/telefonos`, { headers: this.getHeaders() });
  }

  /** Descarga una fotografía protegida y devuelve su contenido binario. */
  /** @param url Dirección de la fotografía que se descargará. */
  getFoto(url: string): Observable<Blob> {
    return this.http.get(url, { headers: this.getAuthHeaders(), responseType: 'blob' });
  }

  /** Busca y obtiene la fotografía asociada a una cuenta de usuario. */
  /** @param login Identificador de inicio de sesión que se normalizará. */
  getUserPhoto(login: string): Observable<string | null> {
    // Forma normalizada para comparar identificadores sin distinguir mayúsculas.
    const normalizedLogin = login.toLocaleLowerCase();
    return this.getUsuarios().pipe(
      // Localiza el código de persona asociado a la cuenta.
      map(users => users.find(user => String(user.login ?? '').toLocaleLowerCase() === normalizedLogin)?.personas?.codper),
      // Si existe un código, busca la foto de la persona correspondiente.
      switchMap(codper => codper == null
        ? of(null)
        : this.getPersonas().pipe(
          map(personas => personas.find(persona => Number(persona.codper) === Number(codper))?.foto ?? null)
        )),
      // Convierte la ruta registrada en una URL utilizable por el navegador.
      map(photo => this.getPhotoUrl(photo)),
      // Descarga las fotos protegidas y crea una URL temporal para mostrarlas.
      switchMap(photoUrl => {
        if (!photoUrl || !photoUrl.includes('/uploads/')) return of(photoUrl);
        return this.getFoto(photoUrl).pipe(map(blob => URL.createObjectURL(blob)));
      })
    );
  }

  /** Normaliza una ruta de foto y la convierte en una URL absoluta del API. */
  /** @param photo Ruta almacenada, URL completa o valor vacío. */
  getPhotoUrl(photo: string | null | undefined): string | null {
    // Limpia espacios y unifica separadores de ruta.
    const value = photo?.trim().replace(/\\/g, '/');
    if (!value) return null;
    if (/^(https?:|data:|blob:)/i.test(value)) return value;

    const relativePath = value.replace(/^\/+/, '');

    let uploadsPath: string;
    if (relativePath.startsWith('uploads/')) {
      uploadsPath = relativePath;
    } else if (relativePath.startsWith('personas/')) {
      uploadsPath = `uploads/${relativePath}`;
    } else {
      uploadsPath = `uploads/personas/${relativePath}`;
    }

    // Codifica cada segmento por separado para conservar las barras.
    const encodedPath = uploadsPath.split('/').map(encodeURIComponent).join('/');
    return `${environment.apiUrl}/${encodedPath}`;
  }

  /** Obtiene las cuentas de usuario para resolver su persona asociada. */
  getUsuarios(): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/usuarios`, { headers: this.getHeaders() });
  }

  // MODIFICADO: Ahora acepta opcionalmente un archivo (foto) y usa FormData
  /** Crea una persona y adjunta opcionalmente su fotografía. */
  /** @param persona Datos de la persona que se serializarán como JSON. */
  /** @param file Fotografía opcional que se enviará junto con los datos. */
  crearPersona(persona: any, file?: File): Observable<any> {
    // Contenedor multipart requerido por el endpoint para datos y archivo.
    const formData = new FormData();
    formData.append('persona', new Blob([JSON.stringify(persona)], { type: 'application/json' }));

    if (file) {
      formData.append('foto', file, file.name);
    }

    return this.http.post<any>(this.apiUrl, formData, { headers: this.getAuthHeaders() });
  }

  /** Crea datos complementarios asociados a una persona. */
  /** @param datos Contenido que se enviará al endpoint de datos. */
  crearDatos(datos: any): Observable<any> {
    return this.http.post<any>(this.datosUrl, datos, { headers: this.getHeaders() });
  }

  /** Registra varios teléfonos y los reúne en una sola respuesta observable. */
  /** @param codper Código de la persona propietaria de los teléfonos. */
  /** @param telefonos Números que se crearán; una lista vacía no genera solicitudes. */
  crearTelefonos(codper: number, telefonos: string[]): Observable<any[]> {
    if (telefonos.length === 0) return of([]);

    // Ejecuta una solicitud de creación por cada número recibido.
    return forkJoin(telefonos.map(numero => this.http.post<any>(
      `${environment.apiUrl}/telefonos`,
      { numero, personas: { codper } },
      { headers: this.getHeaders() }
    )));
  }

  // MODIFICADO: Soporta actualización completa con foto opcional
  /** Actualiza una persona mediante multipart, incluyendo una foto opcional. */
  /** @param codper Identificador de la persona que se actualizará. */
  /** @param cambios Campos actualizados de la persona. */
  /** @param file Fotografía nueva opcional. */
  actualizarPersona(codper: number, cambios: any, file?: File): Observable<any> {
    // Cuerpo multipart con los cambios serializados y el archivo si se indicó.
    const formData = new FormData();
    formData.append('persona', new Blob([JSON.stringify(cambios)], { type: 'application/json' }));

    if (file) {
      formData.append('foto', file, file.name);
    }

    return this.http.put<any>(`${this.apiUrl}/${codper}`, formData, { headers: this.getAuthHeaders() });
  }

  // MODIFICADO: Soporta actualización parcial enviando el DTO y la foto opcional
  /** Actualiza parcialmente persona, teléfonos y, opcionalmente, fotografía. */
  /** @param codper Identificador de la persona que se actualizará. */
  /** @param persona Campos de persona que forman parte de la actualización. */
  /** @param telefonos Números de teléfono que se asociarán con la persona. */
  /** @param file Fotografía nueva opcional. */
  actualizarParcial(codper: number, persona: any, telefonos: string[], file?: File): Observable<any> {
    // Contenedor multipart para el DTO combinado y el posible archivo.
    const formData = new FormData();

    // DTO que agrupa los datos personales y la lista de teléfonos.
    const dto = {
      persona: persona,
      telefonos: telefonos
    };

    formData.append('dto', new Blob([JSON.stringify(dto)], { type: 'application/json' }));

    if (file) {
      formData.append('foto', file, file.name);
    }

    return this.http.patch<any>(`${this.apiUrl}/${codper}`, formData, { headers: this.getAuthHeaders() });
  }

  /** Aplica cambios parciales a una cuenta identificada por su login. */
  /** @param login Cuenta de usuario cuya información se modificará. */
  /** @param cambios Campos de usuario que se enviarán al API. */
  actualizarUsuarioParcial(login: string, cambios: any): Observable<any> {
    return this.http.patch<any>(`${environment.apiUrl}/usuarios/${encodeURIComponent(login)}`, cambios, { headers: this.getHeaders() });
  }

  /** Elimina del API la persona indicada por su código. */
  /** @param codper Identificador de la persona que se eliminará. */
  eliminarPersona(codper: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${codper}`, { headers: this.getHeaders() });
  }
}