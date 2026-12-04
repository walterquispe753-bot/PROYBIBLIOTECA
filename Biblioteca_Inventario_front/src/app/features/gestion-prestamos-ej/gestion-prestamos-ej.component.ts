import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, forkJoin } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PersonaService } from '../../core/services/persona.service';
import { SuccessNotificationService } from '../../core/services/success-notification.service';
import { AuthService } from '../auth/auth.service';

type FiltroEstadoPrestamo = 'activos' | 'bajas' | 'todos';

type RegistroApi = { [campo: string]: unknown };

interface DetallePrestamo {
  codip: number;
  codinv: number;
  titulo: string;
  estado: 'prestado' | 'devuelto';
}

interface Prestamo {
  codip: number;
  fecha: string;
  estudiante: string;
  ci: number | null;
  login: string;
  fechaInicio: string;
  fechaFin: string;
  tipo: string;
  estado: number;
  detalles: DetallePrestamo[];
}

interface DetalleNuevoPrestamo {
  id: number;
  codinv: number | null;
}

interface PersonaConAcceso {
  codper: number;
  ci: number | null;
  nombreCompleto: string;
  login: string;
}

interface EjemplarApi {
  codinv: number;
  codt: number;
  disponible?: number;
  estado?: number;
  titulo?: string;
}

interface TextoApi {
  codt: number;
  titulo: string;
  estado?: number;
}

interface EjemplarDisponible {
  codinv: number;
  titulo: string;
}

@Component({
  selector: 'app-gestion-prestamos-ej',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-prestamos-ej.component.html',
  styleUrl: './gestion-prestamos-ej.component.css'
})
export class GestionPrestamosEjComponent implements OnInit {
  private readonly personaService = inject(PersonaService);
  private readonly http = inject(HttpClient);
  private readonly successNotification = inject(SuccessNotificationService);
  private readonly authService = inject(AuthService);

  private readonly prestamosApiUrl = `${environment.apiUrl}/mprestamo`;
  private readonly detallesApiUrl = `${environment.apiUrl}/dprestamo`;
  private readonly datosApiUrl = `${environment.apiUrl}/datos`;
  private readonly ejemplaresApiUrl = `${environment.apiUrl}/ejemplares`;
  private readonly textosApiUrl = `${environment.apiUrl}/textos`;

  prestamos: Prestamo[] = [];
  detallesRegistrados: RegistroApi[] = [];
  datosRegistrados: RegistroApi[] = [];
  personasConAcceso: PersonaConAcceso[] = [];
  ejemplaresDisponibles: EjemplarDisponible[] = [];
  private catalogoEjemplares: EjemplarDisponible[] = [];
  cargandoPrestamos = false;
  cargandoPersonas = false;
  cargandoEjemplares = false;
  guardandoPrestamo = false;
  mensajeExito = '';
  errorGeneral = '';
  errorPersonas = '';
  errorEjemplares = '';
  fechaInicioFiltro = '';
  fechaFinFiltro = '';
  estudianteFiltro = '';
  filtroEstado: FiltroEstadoPrestamo = 'activos';
  pagina = 1;
  readonly porPagina = 15;
  prestamoSeleccionado: number | null = null;
  prestamoPendienteEliminar: Prestamo | null = null;
  eliminandoPrestamo = false;
  errorEliminarPrestamo = '';
  nuevoPrestamoAbierto = false;
  errorAlta = '';
  nuevoPrestamo = {
    fecha: '',
    fechaInicio: '',
    fechaFin: '',
    tipo: '' as '' | 'sala' | 'domicilio' | number,
    estudiante: null as number | null
  };
  detallesNuevos: DetalleNuevoPrestamo[] = [{ id: 1, codinv: null }];
  private siguienteDetalleId = 2;

  ngOnInit(): void {
    this.cargarPrestamos();
    this.cargarPersonasConAcceso();
    this.cargarEjemplaresDisponibles();
  }

  get prestamosFiltrados(): Prestamo[] {
    const estudiante = this.normalizar(this.estudianteFiltro.trim());

    return this.prestamos.filter(prestamo => {
      const coincideFechaInicio =
        !this.fechaInicioFiltro || prestamo.fechaInicio >= this.fechaInicioFiltro;
      const coincideFechaFin =
        !this.fechaFinFiltro || prestamo.fechaFin <= this.fechaFinFiltro;
      const coincideEstudiante =
        !estudiante ||
        this.normalizar(prestamo.estudiante).includes(estudiante) ||
        this.normalizar(prestamo.login).includes(estudiante) ||
        String(prestamo.ci ?? '').includes(estudiante);
      const coincideEstado =
        this.filtroEstado === 'todos' ||
        (this.filtroEstado === 'activos'
          ? prestamo.estado === 1
          : prestamo.estado === 0);

      return coincideFechaInicio && coincideFechaFin && coincideEstudiante && coincideEstado;
    });
  }

  get prestamosPagina(): Prestamo[] {
    const inicio = (this.pagina - 1) * this.porPagina;
    return this.prestamosFiltrados.slice(inicio, inicio + this.porPagina);
  }

  get totalPaginas(): number {
    return Math.max(1, Math.ceil(this.prestamosFiltrados.length / this.porPagina));
  }

  get paginas(): number[] {
    return Array.from({ length: this.totalPaginas }, (_, indice) => indice + 1);
  }

  get detalleSeleccionado(): DetallePrestamo[] {
    return this.prestamos.find(prestamo => prestamo.codip === this.prestamoSeleccionado)
      ?.detalles ?? [];
  }

  get primerElemento(): number {
    return this.prestamosFiltrados.length ? (this.pagina - 1) * this.porPagina + 1 : 0;
  }

  get ultimoElemento(): number {
    return Math.min(this.pagina * this.porPagina, this.prestamosFiltrados.length);
  }

  actualizarFiltros(): void {
    this.pagina = 1;
    if (!this.prestamosFiltrados.some(prestamo => prestamo.codip === this.prestamoSeleccionado)) {
      this.prestamoSeleccionado = null;
    }
  }

  seleccionarPrestamo(prestamo: Prestamo): void {
    this.prestamoSeleccionado = prestamo.codip;
  }

  cambiarPagina(pagina: number): void {
    this.pagina = Math.min(Math.max(pagina, 1), this.totalPaginas);
  }

  abrirNuevoPrestamo(): void {
    this.errorAlta = '';
    this.mensajeExito = '';
    const hoy = new Date().toISOString().slice(0, 10);
    this.nuevoPrestamo = {
      fecha: hoy,
      fechaInicio: hoy,
      fechaFin: hoy,
      tipo: '',
      estudiante: null
    };
    this.detallesNuevos = [{ id: this.siguienteDetalleId++, codinv: null }];
    this.refrescarListaEjemplaresDisponibles();
    this.nuevoPrestamoAbierto = true;
  }

  cerrarNuevoPrestamo(): void {
    if (this.guardandoPrestamo) return;
    this.nuevoPrestamoAbierto = false;
    this.errorAlta = '';
  }

  agregarDetalleNuevo(): void {
    this.detallesNuevos = [
      ...this.detallesNuevos,
      { id: this.siguienteDetalleId++, codinv: null }
    ];
  }

  quitarDetalleNuevo(id: number): void {
    this.detallesNuevos = this.detallesNuevos.filter(detalle => detalle.id !== id);
    if (!this.detallesNuevos.length) {
      this.agregarDetalleNuevo();
    }
  }

  ejemplaresDisponiblesPara(detalleId: number): EjemplarDisponible[] {
    const seleccionadosEnOtrasFilas = new Set(
      this.detallesNuevos
        .filter(detalle => detalle.id !== detalleId && detalle.codinv !== null)
        .map(detalle => detalle.codinv)
    );

    return this.ejemplaresDisponibles.filter(
      ejemplar => !seleccionadosEnOtrasFilas.has(ejemplar.codinv)
    );
  }

  /** GET /mprestamo y GET /dprestamo: carga préstamos y sus detalles relacionados. */
  cargarPrestamos(): void {
    this.cargandoPrestamos = true;
    this.errorGeneral = '';

    forkJoin({
      cabeceras: this.http.get<RegistroApi[]>(this.prestamosApiUrl),
      detalles: this.http.get<RegistroApi[]>(this.detallesApiUrl)
    }).subscribe({
      next: ({ cabeceras, detalles }) => {
        this.detallesRegistrados = detalles ?? [];
        this.prestamos = (cabeceras ?? []).map(item =>
          this.mapearPrestamo(item, this.detallesRegistrados)
        );
        this.refrescarListaEjemplaresDisponibles();
        this.cargandoPrestamos = false;
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al cargar préstamos o detalles:', err);
        this.errorGeneral = this.obtenerMensajeError(
          err,
          'No se pudieron cargar los préstamos.'
        );
        this.cargandoPrestamos = false;
      }
    });
  }

  /** GET /mprestamo/{codip}: consulta un préstamo específico por código. */
  obtenerPrestamoPorCodigo(codip: number) {
    return this.http.get<RegistroApi>(`${this.prestamosApiUrl}/${codip}`);
  }

  /** GET /dprestamo/{codip}/{codinv}: consulta un detalle específico por clave compuesta. */
  obtenerDetallePorCodigo(codip: number, codinv: number) {
    return this.http.get<RegistroApi>(`${this.detallesApiUrl}/${codip}/${codinv}`);
  }

  /** Endpoints auxiliares de /datos. */
  crearDatos(datos: Record<string, unknown>) {
    return this.http.post<RegistroApi>(this.datosApiUrl, datos);
  }

  actualizarDatosCompleto(ci: number, datos: Record<string, unknown>) {
    return this.http.put<RegistroApi>(`${this.datosApiUrl}/${ci}`, datos);
  }

  actualizarDatosParcial(ci: number, datos: Record<string, unknown>) {
    return this.http.patch<RegistroApi>(`${this.datosApiUrl}/${ci}`, datos);
  }

  eliminarDatos(ci: number) {
    return this.http.delete<void>(`${this.datosApiUrl}/${ci}`);
  }

  /** POST /mprestamo y POST /dprestamo: registra el préstamo y cada ejemplar en detalle. */
  async guardarNuevoPrestamo(): Promise<void> {
    if (this.guardandoPrestamo) return;
    this.errorAlta = '';
    this.mensajeExito = '';

    const codinvSeleccionados = this.detallesNuevos
      .map(d => Number(d.codinv))
      .filter(codinv => Number.isInteger(codinv) && codinv > 0);

    if (!this.nuevoPrestamo.estudiante) {
      this.errorAlta = 'Selecciona el estudiante o persona con usuario.';
      return;
    }

    if (!this.nuevoPrestamo.tipo) {
      this.errorAlta = 'Selecciona el tipo de préstamo.';
      return;
    }

    if (!codinvSeleccionados.length) {
      this.errorAlta = 'Selecciona al menos un ejemplar disponible.';
      return;
    }

    const ejemplaresPrestados = this.obtenerCodinvPrestadosActivos();
    const algunoYaPrestado = codinvSeleccionados.some(codinv => ejemplaresPrestados.has(codinv));
    if (algunoYaPrestado) {
      this.errorAlta =
        'Uno de los ejemplares seleccionados ya se encuentra prestado y aún no ha sido devuelto.';
      return;
    }

    const valorSeleccionado = Number(this.nuevoPrestamo.estudiante);
    const personaElegida = this.personasConAcceso.find(
      p => p.codper === valorSeleccionado || p.ci === valorSeleccionado
    );

    const ciValor: number | null = personaElegida?.ci ?? null;

    if (ciValor === null) {
      this.errorAlta =
        'La persona seleccionada no tiene un CI válido registrado en la tabla de datos.';
      return;
    }

    const usuarioConectado = this.obtenerUsuarioConectado();
    const hoy = new Date().toISOString().slice(0, 10);
    const fecha = this.nuevoPrestamo.fecha || hoy;
    const fini = this.nuevoPrestamo.fechaInicio || fecha;
    const ffin = this.nuevoPrestamo.fechaFin || fini;

    const tipopres =
      this.nuevoPrestamo.tipo === 'sala'
        ? 1
        : this.nuevoPrestamo.tipo === 'domicilio'
          ? 2
          : Number(this.nuevoPrestamo.tipo) || 1;

    const loginValor = (
      personaElegida?.login ||
      usuarioConectado ||
      ''
    ).slice(0, 15);

    const siguienteCodip =
      this.prestamos.reduce(
        (max, item) => Math.max(max, Number(item.codip) || 0),
        0
      ) + 1;

    const payloadCabecera = {
      codip: siguienteCodip,
      fecha,
      fini,
      ffin,
      tipopres,
      estado: 1,
      ci: ciValor,
      login: loginValor
    };

    this.guardandoPrestamo = true;
    try {
      const creado = await firstValueFrom(
        this.http.post<RegistroApi>(this.prestamosApiUrl, payloadCabecera)
      );

      const mensajeBackend =
        typeof creado?.['mensaje'] === 'string' && creado['mensaje'].trim()
          ? creado['mensaje'].trim()
          : 'PRESTAMO EXITOSO';

      const nuevoCodip = Number(creado?.['codip'] ?? siguienteCodip);
      if (Number.isInteger(nuevoCodip) && nuevoCodip > 0) {
        for (const codinv of codinvSeleccionados) {
          const payloadDetalle = {
            id: { codip: nuevoCodip, codinv },
            codip: nuevoCodip,
            codinv,
            estado: 1
          };
          await firstValueFrom(
            this.http.post<RegistroApi>(this.detallesApiUrl, payloadDetalle)
          );
        }
        this.prestamoSeleccionado = nuevoCodip;
      }

      const [cabecerasActualizadas, detallesActualizados] = await Promise.all([
        firstValueFrom(this.http.get<RegistroApi[]>(this.prestamosApiUrl)),
        firstValueFrom(this.http.get<RegistroApi[]>(this.detallesApiUrl))
      ]);

      this.detallesRegistrados = detallesActualizados ?? [];
      this.prestamos = (cabecerasActualizadas ?? []).map(item =>
        this.mapearPrestamo(item, this.detallesRegistrados)
      );
      this.cargarEjemplaresDisponibles();

      this.mensajeExito = mensajeBackend;
      this.guardandoPrestamo = false;
      (this.successNotification.show as (msg?: string) => void)(mensajeBackend);
      this.cerrarNuevoPrestamo();
    } catch (err) {
      console.error('Error al registrar préstamo:', err);
      this.errorAlta = this.obtenerMensajeError(
        err as HttpErrorResponse,
        'No se pudo registrar el préstamo.'
      );
      this.guardandoPrestamo = false;
    }
  }

  /** PUT /mprestamo/{codip}: actualiza la cabecera de un préstamo existente. */
  async actualizarPrestamo(codip: number, datos: Record<string, unknown>): Promise<void> {
    this.errorGeneral = '';
    try {
      await firstValueFrom(
        this.http.put<RegistroApi>(`${this.prestamosApiUrl}/${codip}`, datos)
      );
      await this.refrescarPrestamosYDetalles();
      this.successNotification.show();
    } catch (err) {
      console.error('Error al actualizar préstamo:', err);
      this.errorGeneral = this.obtenerMensajeError(
        err as HttpErrorResponse,
        'No se pudo actualizar el préstamo.'
      );
    }
  }

  /** PUT /dprestamo/{codip}/{codinv}: actualiza un detalle específico del préstamo. */
  async actualizarDetallePrestamo(
    codip: number,
    codinv: number,
    datos: Record<string, unknown>
  ): Promise<void> {
    this.errorGeneral = '';
    try {
      const payload = {
        id: { codip, codinv },
        codip,
        codinv,
        ...datos
      };
      await firstValueFrom(
        this.http.put<RegistroApi>(`${this.detallesApiUrl}/${codip}/${codinv}`, payload)
      );
      await this.refrescarPrestamosYDetalles();
      this.successNotification.show();
    } catch (err) {
      console.error('Error al actualizar detalle de préstamo:', err);
      this.errorGeneral = this.obtenerMensajeError(
        err as HttpErrorResponse,
        'No se pudo actualizar el detalle del préstamo.'
      );
    }
  }

  /** DELETE /dprestamo/{codip}/{codinv}: elimina un detalle específico del préstamo. */
  async eliminarDetallePrestamo(codip: number, codinv: number): Promise<void> {
    this.errorGeneral = '';
    try {
      await firstValueFrom(
        this.http.delete<void>(`${this.detallesApiUrl}/${codip}/${codinv}`)
      );
      await this.refrescarPrestamosYDetalles();
      this.successNotification.show();
    } catch (err) {
      console.error('Error al eliminar detalle de préstamo:', err);
      this.errorGeneral = this.obtenerMensajeError(
        err as HttpErrorResponse,
        'No se pudo eliminar el detalle del préstamo.'
      );
    }
  }

  pedirEliminarPrestamo(prestamo: Prestamo): void {
    if (prestamo.estado === 0) return;
    this.errorEliminarPrestamo = '';
    this.prestamoPendienteEliminar = prestamo;
  }

  cancelarEliminarPrestamo(): void {
    if (this.eliminandoPrestamo) return;
    this.prestamoPendienteEliminar = null;
    this.errorEliminarPrestamo = '';
  }

  /** Actualiza el estado del préstamo a 0 sin eliminarlo físicamente. */
  async eliminarPrestamo(codip: number): Promise<void> {
    if (this.eliminandoPrestamo) return;
    this.errorEliminarPrestamo = '';
    this.eliminandoPrestamo = true;

    try {
      const prestamoActual = await firstValueFrom(this.obtenerPrestamoPorCodigo(codip));
      await firstValueFrom(
        this.http.put<RegistroApi>(`${this.prestamosApiUrl}/${codip}`, {
          ...prestamoActual,
          estado: 0
        })
      );

      this.prestamos = this.prestamos.map(prestamo =>
        prestamo.codip === codip ? { ...prestamo, estado: 0 } : prestamo
      );
      if (this.prestamoSeleccionado === codip) {
        this.prestamoSeleccionado = null;
      }
      this.refrescarListaEjemplaresDisponibles();
      this.successNotification.show();
      this.prestamoPendienteEliminar = null;
    } catch (err) {
      console.error('Error al dar de baja el préstamo:', err);
      this.errorEliminarPrestamo = this.obtenerMensajeError(
        err as HttpErrorResponse,
        'No se pudo dar de baja el préstamo.'
      );
    } finally {
      this.eliminandoPrestamo = false;
    }
  }

  private async refrescarPrestamosYDetalles(): Promise<void> {
    const [cabeceras, detalles] = await Promise.all([
      firstValueFrom(this.http.get<RegistroApi[]>(this.prestamosApiUrl)),
      firstValueFrom(this.http.get<RegistroApi[]>(this.detallesApiUrl))
    ]);
    this.detallesRegistrados = detalles ?? [];
    this.prestamos = (cabeceras ?? []).map(item =>
      this.mapearPrestamo(item, this.detallesRegistrados)
    );
    this.refrescarListaEjemplaresDisponibles();
  }

  private obtenerCodinvPrestadosActivos(): Set<number> {
    const prestados = new Set<number>();
    for (const prestamo of this.prestamos) {
      if (prestamo.estado !== 1) continue;
      for (const det of prestamo.detalles) {
        if (det.estado === 'prestado' && Number.isInteger(det.codinv) && det.codinv > 0) {
          prestados.add(det.codinv);
        }
      }
    }
    return prestados;
  }

  private refrescarListaEjemplaresDisponibles(): void {
    const prestadosActivos = this.obtenerCodinvPrestadosActivos();
    this.ejemplaresDisponibles = this.catalogoEjemplares.filter(
      ejemplar => !prestadosActivos.has(ejemplar.codinv)
    );
    this.detallesNuevos = this.detallesNuevos.map(detalle =>
      detalle.codinv !== null && prestadosActivos.has(Number(detalle.codinv))
        ? { ...detalle, codinv: null }
        : detalle
    );
  }

  private mapearPrestamo(item: RegistroApi, todosLosDetalles: RegistroApi[]): Prestamo {
    const codip = Number(item['codip'] ?? 0);
    const fecha = String(item['fecha'] ?? '');
    const fechaInicio = String(item['fini'] ?? item['fechaInicio'] ?? item['fecha_inicio'] ?? fecha);
    const fechaFin = String(item['ffin'] ?? item['fechaFin'] ?? item['fecha_fin'] ?? fechaInicio);
    const ciNum = Number(item['ci'] ?? 0);
    const ci = Number.isInteger(ciNum) && ciNum > 0 ? ciNum : null;
    const estudianteApi = String(item['estudiante'] ?? item['nombreEstudiante'] ?? '').trim();
    const personaMatch = this.buscarPersona(
      String(item['login'] ?? '').trim() || estudianteApi,
      ci
    );
    const login = String(item['login'] ?? '').trim() || personaMatch?.login || '';

    const estudiante =
      personaMatch?.nombreCompleto ||
      estudianteApi ||
      login ||
      (ci !== null ? `CI ${ci}` : '');

    const tipopresValor = item['tipopres'] ?? item['tipo'] ?? '';
    const tipo =
      Number(tipopresValor) === 1
        ? 'sala'
        : Number(tipopresValor) === 2
          ? 'domicilio'
          : String(tipopresValor);

    const estado = Number(item['estado'] ?? 1);

    const detallesCoincidentes = todosLosDetalles.filter(det => {
      const idObj = (det['id'] && typeof det['id'] === 'object' ? det['id'] : {}) as Record<string, unknown>;
      const detCodip = Number(det['codip'] ?? idObj['codip'] ?? 0);
      return detCodip === codip;
    });

    const fuenteDetalles = detallesCoincidentes.length
      ? detallesCoincidentes
      : (Array.isArray(item['detalles']) ? item['detalles'] : []);

    const detalles: DetallePrestamo[] = fuenteDetalles.map(det => {
      const registroDet = (det && typeof det === 'object' ? det : {}) as Record<string, unknown>;
      const idObj = (registroDet['id'] && typeof registroDet['id'] === 'object'
        ? registroDet['id']
        : {}) as Record<string, unknown>;
      const detCodip = Number(registroDet['codip'] ?? idObj['codip'] ?? codip);
      const codinv = Number(registroDet['codinv'] ?? idObj['codinv'] ?? 0);
      const disponible = this.catalogoEjemplares.find(e => e.codinv === codinv);
      const rawEstadoDet = registroDet['estado'];
      const estadoDet: 'prestado' | 'devuelto' =
        rawEstadoDet === 'devuelto' || Number(rawEstadoDet) === 0
          ? 'devuelto'
          : 'prestado';

      return {
        codip: detCodip,
        codinv,
        titulo: String(registroDet['titulo'] ?? disponible?.titulo ?? `Ejemplar ${codinv}`),
        estado: estadoDet
      };
    });

    return {
      codip,
      fecha,
      estudiante,
      ci,
      login,
      fechaInicio,
      fechaFin,
      tipo,
      estado,
      detalles
    };
  }

  private obtenerUsuarioConectado(): string {
    try {
      const storedUsername = sessionStorage.getItem('username')?.trim();
      if (storedUsername) {
        return storedUsername.slice(0, 15);
      }

      const token = this.authService.getToken() ?? sessionStorage.getItem('token');
      if (token && token.split('.').length === 3) {
        const payloadBase64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        const decoded = JSON.parse(atob(payloadBase64));
        const claim = decoded?.login ?? decoded?.username ?? decoded?.sub ?? '';
        if (typeof claim === 'string' && claim.trim()) {
          return claim.trim().slice(0, 15);
        }
      }
    } catch {
      // Si no está en navegador o falla la lectura, retorna vacío
    }

    const visibleUser = this.authService.getUserName()?.trim();
    return visibleUser ? visibleUser.slice(0, 15) : '';
  }

  private obtenerMensajeError(error: HttpErrorResponse, mensajeAlternativo: string): string {
    if (!error) return mensajeAlternativo;
    if (error.status === 0) return 'No se pudo conectar con el servidor.';

    const respuesta = error.error;

    if (typeof respuesta === 'string' && respuesta.trim()) {
      try {
        const parsed = JSON.parse(respuesta);
        const candidatoString =
          parsed?.message ??
          parsed?.mensaje ??
          parsed?.detail ??
          parsed?.error;
        if (typeof candidatoString === 'string' && candidatoString.trim()) {
          return candidatoString.trim();
        }
      } catch {
        return respuesta.trim();
      }
      return respuesta.trim();
    }

    if (respuesta && typeof respuesta === 'object') {
      const candidato =
        respuesta.message ??
        respuesta.mensaje ??
        respuesta.detail ??
        respuesta.error;

      if (typeof candidato === 'string' && candidato.trim()) {
        return candidato.trim();
      }
    }

    if (error.status === 401) return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
    if (error.status === 403) return 'No tienes permisos para realizar esta operación.';

    return mensajeAlternativo;
  }

  private cargarEjemplaresDisponibles(): void {
    this.cargandoEjemplares = true;
    this.errorEjemplares = '';

    forkJoin({
      ejemplares: this.http.get<EjemplarApi[]>(this.ejemplaresApiUrl),
      textos: this.http.get<TextoApi[]>(this.textosApiUrl)
    }).subscribe({
      next: ({ ejemplares, textos }) => {
        const textosPorCodigo = new Map(
          textos.map(texto => [Number(texto.codt), texto])
        );

        this.catalogoEjemplares = ejemplares
          .filter(ejemplar =>
            Number(ejemplar.disponible) === 1 &&
            Number(ejemplar.estado ?? 1) === 1
          )
          .map(ejemplar => {
            const texto = textosPorCodigo.get(Number(ejemplar.codt));
            return {
              codinv: Number(ejemplar.codinv),
              titulo: String(ejemplar.titulo ?? texto?.titulo ?? `Texto ${ejemplar.codt}`),
              textoActivo: Number(texto?.estado ?? 1) === 1
            };
          })
          .filter(ejemplar =>
            Number.isInteger(ejemplar.codinv) &&
            ejemplar.codinv > 0 &&
            ejemplar.textoActivo
          )
          .map(({ codinv, titulo }) => ({ codinv, titulo }))
          .sort((a, b) =>
            a.titulo.localeCompare(b.titulo, 'es') || a.codinv - b.codinv
          );

        this.refrescarListaEjemplaresDisponibles();
        this.cargandoEjemplares = false;
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al cargar ejemplares disponibles:', error);
        this.errorEjemplares = this.obtenerMensajeError(
          error,
          'No se pudieron cargar los ejemplares disponibles.'
        );
        this.cargandoEjemplares = false;
      }
    });
  }

  private cargarPersonasConAcceso(): void {
    this.cargandoPersonas = true;
    this.errorPersonas = '';

    forkJoin({
      personas: this.personaService.getPersonas(),
      usuarios: this.personaService.getUsuarios(),
      datos: this.http.get<RegistroApi[]>(this.datosApiUrl)
    }).subscribe({
      next: ({ personas, usuarios, datos }) => {
        this.datosRegistrados = datos ?? [];

        const datosPorCodper = new Map<number, number>();
        for (const dato of this.datosRegistrados) {
          const ci = Number(dato['ci'] ?? 0);
          if (!Number.isInteger(ci) || ci <= 0) continue;

          const personasObj = (dato['personas'] && typeof dato['personas'] === 'object'
            ? dato['personas']
            : {}) as Record<string, unknown>;

          const codperDato = Number(personasObj['codper'] ?? dato['codper'] ?? 0);
          if (Number.isInteger(codperDato) && codperDato > 0) {
            datosPorCodper.set(codperDato, ci);
          }
        }

        const personasPorCodigo = new Map<number, { ci: number | null; nombreCompleto: string }>();
        for (const persona of personas) {
          const personaRec = persona as unknown as Record<string, unknown>;
          const codper = Number(personaRec['codper'] ?? 0);
          if (!Number.isInteger(codper) || codper <= 0) continue;

          const ci = datosPorCodper.get(codper) ?? null;

          const nombreCompleto = [
            personaRec['nombre'],
            personaRec['ap'],
            personaRec['am']
          ].map(valor => String(valor ?? '').trim()).filter(Boolean).join(' ');

          personasPorCodigo.set(codper, {
            ci,
            nombreCompleto: nombreCompleto || `Persona ${codper}`
          });
        }

        const cuentasPorPersona = new Map<number, string>();
        for (const usuario of usuarios) {
          const login = String(usuario.login ?? '').trim();
          const codper = Number(usuario.personas?.codper);
          if (!login || !Number.isInteger(codper) || codper <= 0 || !personasPorCodigo.has(codper)) {
            continue;
          }
          if (!cuentasPorPersona.has(codper)) {
            cuentasPorPersona.set(codper, login);
          }
        }

        this.personasConAcceso = [...cuentasPorPersona.entries()]
          .map(([codper, login]) => {
            const infoPersona = personasPorCodigo.get(codper);
            return {
              codper,
              ci: infoPersona?.ci ?? null,
              nombreCompleto: infoPersona?.nombreCompleto ?? `Persona ${codper}`,
              login
            };
          })
          .sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto, 'es'));
        this.prestamos = this.prestamos.map(prestamo => {
          const personaMatch = this.buscarPersona(prestamo.login || prestamo.estudiante, prestamo.ci);
          return personaMatch
            ? {
                ...prestamo,
                estudiante: personaMatch.nombreCompleto,
                login: prestamo.login || personaMatch.login
              }
            : prestamo;
        });
        this.cargandoPersonas = false;
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al cargar las personas con usuario o datos:', error);
        this.errorPersonas = this.obtenerMensajeError(
          error,
          'No se pudieron cargar las personas con usuario.'
        );
        this.cargandoPersonas = false;
      }
    });
  }

  private buscarPersona(login: string, ci: number | null): PersonaConAcceso | undefined {
    const loginNormalizado = login.trim().toLocaleLowerCase('es');
    return this.personasConAcceso.find(persona =>
      (loginNormalizado && persona.login.toLocaleLowerCase('es') === loginNormalizado) ||
      (ci !== null && (persona.ci === ci || persona.codper === ci))
    );
  }

  private normalizar(valor: string): string {
    return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
  }
}