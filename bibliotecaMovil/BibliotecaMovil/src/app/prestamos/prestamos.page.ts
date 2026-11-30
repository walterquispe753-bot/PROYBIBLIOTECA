import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonToolbar,
  ViewWillEnter,
} from '@ionic/angular';
import { catchError, finalize, forkJoin, map, of, TimeoutError, timeout } from 'rxjs';

import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth.service';

type RegistroApi = { [campo: string]: unknown };

export interface DetallePrestamo {
  codip: number;
  codinv: number;
  titulo: string;
  estado: 'prestado' | 'devuelto';
}

export interface PrestamoItem {
  codip: number;
  fecha: string;
  estudiante: string;
  codper: number | null;
  ci: number | null;
  login: string;
  fechaInicio: string;
  fechaFin: string;
  tipo: string;
  estado: number;
  detalles: DetallePrestamo[];
}

interface PersonaInfo {
  codper: number;
  ci: number | null;
  nombreCompleto: string;
  login: string;
}

interface UsuarioActual {
  login: string;
  codper: number | null;
  ci: number | null;
}

@Component({
  selector: 'app-prestamos',
  templateUrl: './prestamos.page.html',
  styleUrls: ['./prestamos.page.scss'],
  standalone: true,
  imports: [CommonModule, IonButton, IonButtons, IonContent, IonHeader, IonToolbar],
})
export class PrestamosPage implements ViewWillEnter {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  private readonly prestamosApiUrl = `${environment.apiUrl}/mprestamo`;
  private readonly detallesApiUrl = `${environment.apiUrl}/dprestamo`;
  private readonly personasApiUrl = `${environment.apiUrl}/personas`;
  private readonly usuariosApiUrl = `${environment.apiUrl}/usuarios`;
  private readonly datosApiUrl = `${environment.apiUrl}/datos`;
  private readonly ejemplaresApiUrl = `${environment.apiUrl}/ejemplares`;
  private readonly textosApiUrl = `${environment.apiUrl}/textos`;

  protected readonly prestamos = signal<PrestamoItem[]>([]);
  protected readonly cargando = signal(false);
  protected readonly errorMensaje = signal('');
  protected readonly advertenciaMensaje = signal('');
  protected readonly menuAbierto = signal(false);

  private personasPorLogin = new Map<string, PersonaInfo>();
  private personasPorCi = new Map<number, PersonaInfo>();
  private personasPorCodper = new Map<number, PersonaInfo>();
  private titulosPorCodinv = new Map<number, string>();
  private readonly catalogosNoDisponibles = new Set<string>();
  private usuarioActual: UsuarioActual = { login: '', codper: null, ci: null };

  ionViewWillEnter(): void {
    this.cargarPrestamos();
  }

  cargarPrestamos(): void {
    this.cargando.set(true);
    this.errorMensaje.set('');
    this.advertenciaMensaje.set('');
    this.catalogosNoDisponibles.clear();

    const token = this.obtenerToken();
    if (!token) {
      this.errorMensaje.set('No hay una sesión activa. Inicia sesión nuevamente.');
      this.cargando.set(false);
      return;
    }

    const headers = this.getAuthHeaders(token);

    forkJoin({
      cabeceras: this.http.get<unknown>(this.prestamosApiUrl, { headers }),
      detalles: this.cargarCatalogo(this.detallesApiUrl, 'dprestamo', headers),
      personas: this.cargarCatalogo(this.personasApiUrl, 'personas', headers),
      usuarios: this.cargarCatalogo(this.usuariosApiUrl, 'usuarios', headers),
      datos: this.cargarCatalogo(this.datosApiUrl, 'datos', headers),
      ejemplares: this.cargarCatalogo(this.ejemplaresApiUrl, 'ejemplares', headers),
      textos: this.cargarCatalogo(this.textosApiUrl, 'textos', headers),
    })
      .pipe(
        timeout({ first: 15_000 }),
        map(({ cabeceras, detalles, personas, usuarios, datos, ejemplares, textos }) => {
          const listaCabeceras = this.normalizarLista(cabeceras, 'mprestamo');
          this.construirCatalogos(personas, usuarios, datos, ejemplares, textos);
          const todosLosPrestamos = listaCabeceras.map((item) => this.mapearPrestamo(item, detalles));

          if (this.catalogosNoDisponibles.size) {
            this.advertenciaMensaje.set(
              `No se pudieron cargar datos complementarios: ${Array.from(this.catalogosNoDisponibles).join(', ')}.`,
            );
          }

          // [MODIFICADO] Filtra solo préstamos activos (estado === 1) del usuario actual
          const prestamosActivosDelUsuario = todosLosPrestamos.filter((prestamo) =>
            this.perteneceAUsuarioActual(prestamo),
          );

          if (todosLosPrestamos.length > 0 && prestamosActivosDelUsuario.length === 0) {
            const tieneIdentidad =
              Boolean(this.usuarioActual.login) ||
              this.usuarioActual.ci !== null ||
              this.usuarioActual.codper !== null;
            this.errorMensaje.set(
              tieneIdentidad
                ? 'No tienes préstamos activos registrados en este momento.'
                : 'No se pudo identificar la cuenta para relacionarla con los préstamos.',
            );
          }

          return prestamosActivosDelUsuario;
        }),
        finalize(() => {
          this.cargando.set(false);
        }),
      )
      .subscribe({
        next: (prestamos) => {
          this.prestamos.set(prestamos);
        },
        error: (err: unknown) => {
          console.error('Error al cargar préstamos:', err);
          this.errorMensaje.set(this.obtenerMensajeError(err, 'No se pudieron cargar los préstamos.'));
        },
      });
  }

  cerrarSesion(): void {
    this.menuAbierto.set(false);
    this.authService.logout();
    this.prestamos.set([]);
    this.errorMensaje.set('');

    this.router
      .navigateByUrl('/login')
      .then((navigated) => {
        if (!navigated) {
          this.errorMensaje.set('No se pudo volver a la pantalla de inicio de sesión.');
        }
      })
      .catch((error: unknown) => {
        console.error('No se pudo cerrar sesión:', error);
        this.errorMensaje.set('No se pudo volver a la pantalla de inicio de sesión.');
      });
  }

  private obtenerRegistro(value: unknown): RegistroApi | undefined {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
      ? (value as RegistroApi)
      : undefined;
  }

  private cargarCatalogo(url: string, recurso: string, headers: HttpHeaders) {
    return this.http.get<unknown>(url, { headers }).pipe(
      timeout({ first: 8_000 }),
      map((value) => this.normalizarLista(value, recurso)),
      catchError((error: unknown) => {
        this.catalogosNoDisponibles.add(recurso);
        console.warn(`No se pudo cargar el catálogo ${recurso}:`, error);
        return of<RegistroApi[]>([]);
      }),
    );
  }

  private normalizarLista(value: unknown, recurso: string): RegistroApi[] {
    let records = value;
    if (records !== null && typeof records === 'object' && !Array.isArray(records)) {
      const wrapper = records as Record<string, unknown>;
      records = wrapper['content'] ?? wrapper['data'] ?? wrapper['items'] ?? wrapper['results'];
    }

    if (!Array.isArray(records)) {
      throw new Error(`La respuesta de /${recurso} no contiene una lista.`);
    }

    const normalized = records.filter(
      (record): record is RegistroApi =>
        record !== null && typeof record === 'object' && !Array.isArray(record),
    );
    if (normalized.length !== records.length) {
      throw new Error(`La respuesta de /${recurso} contiene registros inválidos.`);
    }
    return normalized;
  }

  private getAuthHeaders(token: string): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  private obtenerToken(): string {
    if (typeof sessionStorage !== 'undefined') {
      const sToken = sessionStorage.getItem('token');
      if (sToken) return sToken;
    }
    if (typeof localStorage !== 'undefined') {
      const lToken = localStorage.getItem('token');
      if (lToken) return lToken;
    }
    return '';
  }

  private obtenerLoginSesion(): string {
    if (typeof sessionStorage !== 'undefined') {
      const sUser = sessionStorage.getItem('username')?.trim();
      if (sUser) return sUser;
    }
    if (typeof localStorage !== 'undefined') {
      const lUser = localStorage.getItem('username')?.trim();
      if (lUser) return lUser;
    }

    const token = this.obtenerToken();
    if (token && token.split('.').length === 3) {
      try {
        const payloadBase64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        const decoded = JSON.parse(atob(payloadBase64));
        const claim = decoded?.login ?? decoded?.username ?? decoded?.sub ?? '';
        if (typeof claim === 'string' && claim.trim()) {
          return claim.trim();
        }
      } catch {
        // Ignora errores al decodificar el payload
      }
    }

    return '';
  }

  private construirCatalogos(
    personas: RegistroApi[],
    usuarios: RegistroApi[],
    datos: RegistroApi[],
    ejemplares: RegistroApi[],
    textos: RegistroApi[],
  ): void {
    this.personasPorLogin.clear();
    this.personasPorCi.clear();
    this.personasPorCodper.clear();
    this.titulosPorCodinv.clear();

    const ciPorCodper = new Map<number, number>();
    for (const dato of datos) {
      const ci = Number(dato['ci'] ?? 0);
      if (!Number.isInteger(ci) || ci <= 0) continue;

      const personasObj = this.obtenerRegistro(dato['personas'] ?? dato['persona']) ?? {};
      const codper = Number(personasObj['codper'] ?? dato['codper'] ?? 0);
      if (Number.isInteger(codper) && codper > 0) {
        ciPorCodper.set(codper, ci);
      }
    }

    const loginPorCodper = new Map<number, string>();
    const codperPorLogin = new Map<string, number>();
    for (const usuario of usuarios) {
      const login = String(usuario['login'] ?? usuario['username'] ?? usuario['user'] ?? '').trim();
      const personasObj = this.obtenerRegistro(usuario['personas'] ?? usuario['persona']) ?? {};
      const codper = Number(personasObj['codper'] ?? usuario['codper'] ?? 0);

      if (login) {
        const loginKey = login.toLowerCase();
        if (Number.isInteger(codper) && codper > 0) {
          if (!loginPorCodper.has(codper)) loginPorCodper.set(codper, login);
          if (!codperPorLogin.has(loginKey)) codperPorLogin.set(loginKey, codper);
        }
      }
    }

    for (const persona of personas) {
      const codper = Number(persona['codper'] ?? 0);
      if (!Number.isInteger(codper) || codper <= 0) continue;

      const nombreCompleto = [persona['nombre'], persona['ap'], persona['am']]
        .map((v) => String(v ?? '').trim())
        .filter(Boolean)
        .join(' ');

      const info: PersonaInfo = {
        codper,
        ci: ciPorCodper.get(codper) ?? null,
        nombreCompleto: nombreCompleto || `Persona ${codper}`,
        login: loginPorCodper.get(codper) ?? '',
      };

      this.personasPorCodper.set(codper, info);
      if (info.ci !== null) {
        this.personasPorCi.set(info.ci, info);
      }
      if (info.login) {
        this.personasPorLogin.set(info.login.toLowerCase(), info);
      }
    }

    const loginSesion = this.obtenerLoginSesion();
    const loginKey = loginSesion.toLowerCase();
    const codperSesion = loginKey ? (codperPorLogin.get(loginKey) ?? null) : null;
    const personaSesion =
      (loginKey ? this.personasPorLogin.get(loginKey) : undefined) ??
      (codperSesion !== null ? this.personasPorCodper.get(codperSesion) : undefined);

    this.usuarioActual = {
      login: loginSesion,
      codper: personaSesion?.codper ?? codperSesion,
      ci:
        personaSesion?.ci ??
        (codperSesion !== null ? (ciPorCodper.get(codperSesion) ?? null) : null),
    };

    const titulosPorCodt = new Map<number, string>();
    for (const texto of textos) {
      const codt = Number(texto['codt'] ?? 0);
      const titulo = String(texto['titulo'] ?? '').trim();
      if (Number.isInteger(codt) && codt > 0 && titulo) {
        titulosPorCodt.set(codt, titulo);
      }
    }

    for (const ejemplar of ejemplares) {
      const codinv = Number(ejemplar['codinv'] ?? 0);
      if (!Number.isInteger(codinv) || codinv <= 0) continue;

      const codt = Number(ejemplar['codt'] ?? 0);
      const titulo = String(ejemplar['titulo'] ?? titulosPorCodt.get(codt) ?? `Ejemplar ${codinv}`);
      this.titulosPorCodinv.set(codinv, titulo);
    }
  }

  private perteneceAUsuarioActual(prestamo: PrestamoItem): boolean {
    // [AGREGADO] Solo muestra préstamos activos (estado === 1)
    if (Number(prestamo.estado) !== 1) {
      return false;
    }

    const loginActual = this.usuarioActual.login.trim().toLowerCase();
    const ciActual = this.usuarioActual.ci;
    const codperActual = this.usuarioActual.codper;

    if (!loginActual && ciActual === null && codperActual === null) {
      return false;
    }

    const coincideLogin = Boolean(loginActual) && prestamo.login.trim().toLowerCase() === loginActual;
    const coincideCi =
      ciActual !== null && prestamo.ci !== null && Number(prestamo.ci) === Number(ciActual);
    const coincideCodper =
      codperActual !== null && prestamo.codper !== null && prestamo.codper === codperActual;

    return coincideLogin || coincideCi || coincideCodper;
  }

  private mapearPrestamo(item: RegistroApi, todosLosDetalles: RegistroApi[]): PrestamoItem {
    const codip = Number(item['codip'] ?? 0);
    const fecha = String(item['fecha'] ?? '');
    const fechaInicio = String(item['fini'] ?? item['fechaInicio'] ?? item['fecha_inicio'] ?? fecha);
    const fechaFin = String(item['ffin'] ?? item['fechaFin'] ?? item['fecha_fin'] ?? fechaInicio);

    const idApi = this.obtenerRegistro(item['id']);
    const usuarioApi = this.obtenerRegistro(
      item['usuarios'] ?? item['usuario'] ?? item['user'] ?? item['usuarioPrestamo'],
    );
    const datoApi = this.obtenerRegistro(item['datos'] ?? item['dato']);
    const personaApi = this.obtenerRegistro(
      item['personas'] ??
        item['persona'] ??
        usuarioApi?.['personas'] ??
        usuarioApi?.['persona'] ??
        datoApi?.['personas'] ??
        datoApi?.['persona'],
    );
    const ciNum = Number(
      item['ci'] ??
        idApi?.['ci'] ??
        usuarioApi?.['ci'] ??
        datoApi?.['ci'] ??
        personaApi?.['ci'] ??
        0,
    );
    const ci = Number.isInteger(ciNum) && ciNum > 0 ? ciNum : null;
    const codperNum = Number(
      item['codper'] ??
        idApi?.['codper'] ??
        usuarioApi?.['codper'] ??
        datoApi?.['codper'] ??
        personaApi?.['codper'] ??
        0,
    );
    const codperApi = Number.isInteger(codperNum) && codperNum > 0 ? codperNum : null;
    const loginApi = String(
      item['login'] ??
        item['username'] ??
        idApi?.['login'] ??
        usuarioApi?.['login'] ??
        usuarioApi?.['username'] ??
        '',
    ).trim();
    const estudianteApi = String(
      item['estudiante'] ?? item['nombreEstudiante'] ?? personaApi?.['nombreCompleto'] ?? '',
    ).trim();

    const personaMatch = this.buscarPersona(loginApi, ci);
    const codper = codperApi ?? personaMatch?.codper ?? null;
    const login = loginApi || personaMatch?.login || '';
    const estudiante =
      personaMatch?.nombreCompleto || estudianteApi || login || (ci !== null ? `CI ${ci}` : 'Sin asignar');

    const tipopresValor = item['tipopres'] ?? item['tipo'] ?? '';
    const tipo =
      Number(tipopresValor) === 1
        ? 'sala'
        : Number(tipopresValor) === 2
          ? 'domicilio'
          : String(tipopresValor);

    const estado = Number(item['estado'] ?? 1);

    const detallesCoincidentes = todosLosDetalles.filter((det) => {
      const idObj = (det['id'] && typeof det['id'] === 'object' ? det['id'] : {}) as Record<
        string,
        unknown
      >;
      const detCodip = Number(det['codip'] ?? idObj['codip'] ?? 0);
      return detCodip === codip;
    });

    const fuenteDetalles = detallesCoincidentes.length
      ? detallesCoincidentes
      : Array.isArray(item['detalles'])
        ? item['detalles']
        : [];

    const detalles: DetallePrestamo[] = fuenteDetalles.map((det) => {
      const registroDet = (det && typeof det === 'object' ? det : {}) as Record<string, unknown>;
      const idObj = (
        registroDet['id'] && typeof registroDet['id'] === 'object' ? registroDet['id'] : {}
      ) as Record<string, unknown>;

      const detCodip = Number(registroDet['codip'] ?? idObj['codip'] ?? codip);
      const codinv = Number(registroDet['codinv'] ?? idObj['codinv'] ?? 0);
      const rawEstadoDet = registroDet['estado'];
      const estadoDet: 'prestado' | 'devuelto' =
        rawEstadoDet === 'devuelto' || Number(rawEstadoDet) === 0 ? 'devuelto' : 'prestado';

      return {
        codip: detCodip,
        codinv,
        titulo: String(
          registroDet['titulo'] ?? this.titulosPorCodinv.get(codinv) ?? `Ejemplar ${codinv}`,
        ),
        estado: estadoDet,
      };
    });

    return {
      codip,
      fecha,
      estudiante,
      codper,
      ci,
      login,
      fechaInicio,
      fechaFin,
      tipo,
      estado,
      detalles,
    };
  }

  private buscarPersona(login: string, ci: number | null): PersonaInfo | undefined {
    if (login) {
      const porLogin = this.personasPorLogin.get(login.toLowerCase());
      if (porLogin) return porLogin;
    }
    if (ci !== null) {
      return this.personasPorCi.get(ci) ?? this.personasPorCodper.get(ci);
    }
    return undefined;
  }

  private obtenerMensajeError(error: unknown, mensajeAlternativo: string): string {
    if (error instanceof TimeoutError) {
      return 'El servidor tardó demasiado en responder. Intenta cargar los préstamos nuevamente.';
    }
    if (!(error instanceof HttpErrorResponse)) {
      return error instanceof Error ? error.message : mensajeAlternativo;
    }
    if (error.status === 0) return 'No se pudo conectar con el servidor.';

    const respuesta = error.error;
    if (typeof respuesta === 'string' && respuesta.trim()) {
      try {
        const parsed = JSON.parse(respuesta);
        const msg = parsed?.message ?? parsed?.mensaje ?? parsed?.detail ?? parsed?.error;
        if (typeof msg === 'string' && msg.trim()) return msg.trim();
      } catch {
        return respuesta.trim();
      }
      return respuesta.trim();
    }

    if (respuesta && typeof respuesta === 'object') {
      const msg = respuesta.message ?? respuesta.mensaje ?? respuesta.detail ?? respuesta.error;
      if (typeof msg === 'string' && msg.trim()) return msg.trim();
    }

    if (error.status === 401) return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
    if (error.status === 403) return 'No tienes permisos para ver los préstamos.';

    return mensajeAlternativo;
  }
}