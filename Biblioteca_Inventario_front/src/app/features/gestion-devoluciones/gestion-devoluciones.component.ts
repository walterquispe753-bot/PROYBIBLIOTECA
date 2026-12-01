import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, forkJoin } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PersonaService } from '../../core/services/persona.service';
import { SuccessNotificationService } from '../../core/services/success-notification.service';

type RegistroApi = { [campo: string]: unknown };
type FiltroEstado = 'devueltos' | 'prestados';

interface DetallePrestamo {
  codip: number;
  codinv: number;
  titulo: string;
  estado: number;
  registroApi: RegistroApi;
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
  registroApi: RegistroApi;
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
}

@Component({
  selector: 'app-gestion-devoluciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-devoluciones.component.html',
  styleUrl: './gestion-devoluciones.component.css'
})
export class GestionDevolucionesComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly personaService = inject(PersonaService);
  private readonly successNotification = inject(SuccessNotificationService);

  private readonly prestamosApiUrl = `${environment.apiUrl}/mprestamo`;
  private readonly detallesPrestamoApiUrl = `${environment.apiUrl}/dprestamo`;
  private readonly devolucionesApiUrl = `${environment.apiUrl}/mdevol`;
  private readonly detallesDevolucionApiUrl = `${environment.apiUrl}/ddevol`;
  private readonly ejemplaresApiUrl = `${environment.apiUrl}/ejemplares`;
  private readonly textosApiUrl = `${environment.apiUrl}/textos`;
  private readonly datosApiUrl = `${environment.apiUrl}/datos`;

  prestamos: Prestamo[] = [];
  devolucionesCabecera: RegistroApi[] = [];
  devolucionesDetalle: RegistroApi[] = [];
  cargando = false;
  guardando = false;
  errorGeneral = '';
  errorDevolucion = '';
  confirmacionAbierta = false;

  fechaInicioFiltro = '';
  fechaFinFiltro = '';
  estudianteFiltro = '';
  numeroPrestamoFiltro = '';
  filtroEstado: FiltroEstado = 'prestados';
  pagina = 1;
  readonly porPagina = 10;

  prestamoSeleccionado: number | null = null;
  ejemplaresMarcados = new Set<number>();
  private nombresEstudiantesPorCi = new Map<number, string>();
  private ejemplaresPorCodigo = new Map<number, EjemplarApi>();

  ngOnInit(): void {
    this.cargarPrestamos();
    this.cargarHistorialDevoluciones();
    this.cargarNombresEstudiantes();
  }

  get prestamosFiltrados(): Prestamo[] {
    const estudiante = this.normalizar(this.estudianteFiltro.trim());
    const numero = this.numeroPrestamoFiltro.trim();

    return this.prestamos.filter(prestamo => {
      const coincideFechaInicio = !this.fechaInicioFiltro ||
        prestamo.fechaInicio.slice(0, 10) >= this.fechaInicioFiltro;
      const coincideFechaFin = !this.fechaFinFiltro ||
        prestamo.fechaFin.slice(0, 10) <= this.fechaFinFiltro;
      const coincideEstudiante = !estudiante ||
        this.normalizar(prestamo.estudiante).includes(estudiante) ||
        this.normalizar(prestamo.login).includes(estudiante) ||
        String(prestamo.ci ?? '').includes(estudiante);
      const coincideNumero = !numero ||
        String(prestamo.codip).includes(numero) ||
        prestamo.detalles.some(detalle => String(detalle.codinv).includes(numero));
      const coincideEstado = this.filtroEstado === 'devueltos'
        ? prestamo.estado === 0
        : prestamo.estado === 1;

      return coincideFechaInicio && coincideFechaFin && coincideEstudiante &&
        coincideNumero && coincideEstado;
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

  get ejemplaresSeleccionados(): DetallePrestamo[] {
    return this.detalleSeleccionado.filter(detalle =>
      detalle.estado !== 0 && this.ejemplaresMarcados.has(detalle.codinv)
    );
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
      this.ejemplaresMarcados.clear();
    }
  }

  seleccionarPrestamo(prestamo: Prestamo): void {
    if (this.prestamoSeleccionado !== prestamo.codip) {
      this.ejemplaresMarcados.clear();
    }
    this.prestamoSeleccionado = prestamo.codip;
    this.errorDevolucion = '';
  }

  cambiarPagina(pagina: number): void {
    this.pagina = Math.min(Math.max(pagina, 1), this.totalPaginas);
    if (!this.prestamosPagina.some(prestamo => prestamo.codip === this.prestamoSeleccionado)) {
      this.prestamoSeleccionado = null;
      this.ejemplaresMarcados.clear();
    }
  }

  cambiarEstadoDetalle(detalle: DetallePrestamo, event: Event): void {
    if (detalle.estado === 0) return;
    const input = event.target as HTMLInputElement;
    const seleccionados = new Set(this.ejemplaresMarcados);
    if (input.checked) {
      seleccionados.add(detalle.codinv);
    } else {
      seleccionados.delete(detalle.codinv);
    }
    this.ejemplaresMarcados = seleccionados;
    this.errorDevolucion = '';
  }

  solicitarConfirmacion(): void {
    this.errorDevolucion = '';
    if (!this.prestamoSeleccionado || !this.ejemplaresSeleccionados.length) {
      this.errorDevolucion = 'Marca al menos un ejemplar prestado para registrar la devolución.';
      return;
    }
    this.confirmacionAbierta = true;
  }

  cancelarConfirmacion(): void {
    if (this.guardando) return;
    this.confirmacionAbierta = false;
    this.errorDevolucion = '';
  }

  async confirmarDevolucion(): Promise<void> {
    if (this.guardando) return;

    const codip = this.prestamoSeleccionado;
    const ejemplares = this.ejemplaresSeleccionados;
    if (codip === null || !ejemplares.length) {
      this.errorDevolucion = 'Marca al menos un ejemplar prestado para registrar la devolución.';
      return;
    }

    const prestamoActual = this.prestamos.find(item => item.codip === codip);
    if (!prestamoActual) {
      this.errorDevolucion = 'No se encontró el préstamo seleccionado.';
      return;
    }

    const codigosDevueltos = new Set(ejemplares.map(detalle => detalle.codinv));
    const todosLosEjemplaresDevueltos = prestamoActual.detalles.every(detalle =>
      detalle.estado === 0 || codigosDevueltos.has(detalle.codinv)
    );

    this.guardando = true;
    this.errorDevolucion = '';
    let cabeceraCreada = false;

    try {
      const devoluciones = await firstValueFrom(
        this.http.get<RegistroApi[]>(this.devolucionesApiUrl)
      );
      const siguienteCodigo = (devoluciones ?? []).reduce((maximo, registro) => {
        const id = registro['id'] && typeof registro['id'] === 'object'
          ? registro['id'] as Record<string, unknown>
          : {};
        return Math.max(
          maximo,
          Number(registro['coddev'] ?? registro['codidev'] ?? id['coddev'] ?? id['codidev'] ?? 0)
        );
      }, 0) + 1;

      const payloadCabecera = {
        coddev: siguienteCodigo,
        codip,
        fecha: new Date().toISOString().slice(0, 10),
        estado: 1,
        ci: prestamoActual.ci,
        login: prestamoActual.login
      };
      const creada = await firstValueFrom(
        this.http.post<RegistroApi>(this.devolucionesApiUrl, payloadCabecera)
      );
      cabeceraCreada = true;
      const coddev = Number(creada?.['coddev'] ?? creada?.['codidev'] ?? siguienteCodigo);

      for (const detalle of ejemplares) {
        await firstValueFrom(
          this.http.post<RegistroApi>(this.detallesDevolucionApiUrl, {
            id: { coddev, codinv: detalle.codinv },
            coddev,
            codinv: detalle.codinv
          })
        );

        await firstValueFrom(
          this.http.put<RegistroApi>(
            `${this.detallesPrestamoApiUrl}/${codip}/${detalle.codinv}`,
            {
              ...detalle.registroApi,
              id: { codip, codinv: detalle.codinv },
              codip,
              codinv: detalle.codinv,
              estado: 0
            }
          )
        );

        const ejemplarActual = this.ejemplaresPorCodigo.get(detalle.codinv);
        if (ejemplarActual) {
          await firstValueFrom(
            this.http.put<EjemplarApi>(
              `${this.ejemplaresApiUrl}/${detalle.codinv}`,
              { ...ejemplarActual, disponible: 1 }
            )
          ).catch(() => undefined);
        }
      }

      if (todosLosEjemplaresDevueltos) {
        await firstValueFrom(
          this.http.put<RegistroApi>(
            `${this.prestamosApiUrl}/${codip}`,
            { ...prestamoActual.registroApi, codip, estado: 0 }
          )
        );
      }

      this.prestamos = this.prestamos.map(prestamoItem =>
        prestamoItem.codip !== codip
          ? prestamoItem
          : {
              ...prestamoItem,
              estado: todosLosEjemplaresDevueltos ? 0 : prestamoItem.estado,
              registroApi: todosLosEjemplaresDevueltos
                ? { ...prestamoItem.registroApi, codip, estado: 0 }
                : prestamoItem.registroApi,
              detalles: prestamoItem.detalles.map(detalle =>
                codigosDevueltos.has(detalle.codinv)
                  ? { ...detalle, estado: 0, registroApi: { ...detalle.registroApi, estado: 0 } }
                  : detalle
              )
            }
      );
      this.ejemplaresMarcados.clear();
      this.confirmacionAbierta = false;
      this.actualizarFiltros();
      this.cargarHistorialDevoluciones();
      this.successNotification.show();
    } catch (error) {
      console.error('Error al registrar la devolución:', error);
      const mensaje = this.obtenerMensajeError(
        error as HttpErrorResponse,
        'No se pudo completar la devolución.'
      );
      this.errorDevolucion = cabeceraCreada
        ? `${mensaje} La devolución pudo quedar parcialmente registrada; verifica los datos antes de volver a intentarlo.`
        : mensaje;
    } finally {
      this.guardando = false;
    }
  }

  /** Consulta GET /mdevol y GET /ddevol para mantener el historial sincronizado. */
  cargarHistorialDevoluciones(): void {
    forkJoin({
      cabeceras: this.http.get<RegistroApi[]>(this.devolucionesApiUrl),
      detalles: this.http.get<RegistroApi[]>(this.detallesDevolucionApiUrl)
    }).subscribe({
      next: ({ cabeceras, detalles }) => {
        this.devolucionesCabecera = cabeceras ?? [];
        this.devolucionesDetalle = detalles ?? [];
      },
      error: error => {
        console.error('Error al cargar historial de devoluciones:', error);
      }
    });
  }

  /** Actualiza una cabecera de devolución mediante PUT /mdevol/{coddev}. */
  actualizarCabeceraDevolucion(coddev: number, payload: RegistroApi) {
    return this.http.put<RegistroApi>(`${this.devolucionesApiUrl}/${coddev}`, payload);
  }

  /** Elimina una cabecera de devolución mediante DELETE /mdevol/{coddev}. */
  eliminarCabeceraDevolucion(coddev: number) {
    return this.http.delete<void>(`${this.devolucionesApiUrl}/${coddev}`);
  }

  /** Actualiza un detalle de devolución mediante PUT /ddevol/{coddev}/{codinv}. */
  actualizarDetalleDevolucion(coddev: number, codinv: number, payload: RegistroApi) {
    return this.http.put<RegistroApi>(`${this.detallesDevolucionApiUrl}/${coddev}/${codinv}`, payload);
  }

  /** Elimina un detalle de devolución mediante DELETE /ddevol/{coddev}/{codinv}. */
  eliminarDetalleDevolucion(coddev: number, codinv: number) {
    return this.http.delete<void>(`${this.detallesDevolucionApiUrl}/${coddev}/${codinv}`);
  }

  private cargarPrestamos(): void {
    this.cargando = true;
    this.errorGeneral = '';

    forkJoin({
      cabeceras: this.http.get<RegistroApi[]>(this.prestamosApiUrl),
      detalles: this.http.get<RegistroApi[]>(this.detallesPrestamoApiUrl),
      ejemplares: this.http.get<EjemplarApi[]>(this.ejemplaresApiUrl),
      textos: this.http.get<TextoApi[]>(this.textosApiUrl)
    }).subscribe({
      next: ({ cabeceras, detalles, ejemplares, textos }) => {
        const titulos = new Map<number, string>();
        const ejemplaresMap = new Map<number, EjemplarApi>();
        const titulosTexto = new Map<number, string>(
          (textos ?? []).map(texto => [Number(texto.codt), texto.titulo])
        );
        for (const ejemplar of ejemplares ?? []) {
          const codinv = Number(ejemplar.codinv);
          ejemplaresMap.set(codinv, ejemplar);
          titulos.set(
            codinv,
            String(ejemplar.titulo ?? titulosTexto.get(Number(ejemplar.codt)) ?? `Ejemplar ${codinv}`)
          );
        }
        this.ejemplaresPorCodigo = ejemplaresMap;

        this.prestamos = (cabeceras ?? []).map(cabecera =>
          this.mapearPrestamo(cabecera, detalles ?? [], titulos)
        );
        this.cargando = false;
        this.actualizarFiltros();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al cargar préstamos para devoluciones:', error);
        this.errorGeneral = this.obtenerMensajeError(
          error,
          'No se pudieron cargar los préstamos y sus ejemplares.'
        );
        this.cargando = false;
      }
    });
  }

  private mapearPrestamo(
    cabecera: RegistroApi,
    registrosDetalle: RegistroApi[],
    titulos: Map<number, string>
  ): Prestamo {
    const codip = Number(cabecera['codip'] ?? 0);
    const ciValor = Number(cabecera['ci'] ?? 0);
    const ci = Number.isInteger(ciValor) && ciValor > 0 ? ciValor : null;
    const detalles = registrosDetalle
      .filter(registro => {
        const id = registro['id'] && typeof registro['id'] === 'object'
          ? registro['id'] as Record<string, unknown>
          : {};
        return Number(registro['codip'] ?? id['codip'] ?? 0) === codip;
      })
      .map(registro => {
        const id = registro['id'] && typeof registro['id'] === 'object'
          ? registro['id'] as Record<string, unknown>
          : {};
        const codinv = Number(registro['codinv'] ?? id['codinv'] ?? 0);
        return {
          codip,
          codinv,
          titulo: titulos.get(codinv) ?? String(registro['titulo'] ?? `Ejemplar ${codinv}`),
          estado: Number(registro['estado'] ?? 1),
          registroApi: registro
        };
      });

    const tipoPrestamo = cabecera['tipopres'] ?? cabecera['tipo'] ?? '';
    return {
      codip,
      fecha: String(cabecera['fecha'] ?? ''),
      estudiante: (ci && this.nombresEstudiantesPorCi.get(ci)) ||
        String(cabecera['estudiante'] ?? cabecera['login'] ?? (ci ? `CI ${ci}` : '')),
      ci,
      login: String(cabecera['login'] ?? ''),
      fechaInicio: String(cabecera['fini'] ?? cabecera['fechaInicio'] ?? cabecera['fecha'] ?? ''),
      fechaFin: String(cabecera['ffin'] ?? cabecera['fechaFin'] ?? cabecera['fini'] ?? ''),
      tipo: Number(tipoPrestamo) === 1
        ? 'En Sala'
        : Number(tipoPrestamo) === 2
          ? 'Domicilio'
          : String(tipoPrestamo),
      estado: Number(cabecera['estado'] ?? 1),
      detalles,
      registroApi: cabecera
    };
  }

  private cargarNombresEstudiantes(): void {
    forkJoin({
      personas: this.personaService.getPersonas(),
      datos: this.http.get<RegistroApi[]>(this.datosApiUrl)
    }).subscribe({
      next: ({ personas, datos }) => {
        const ciPorPersona = new Map<number, number>();
        for (const dato of datos ?? []) {
          const relacion = dato['personas'] && typeof dato['personas'] === 'object'
            ? dato['personas'] as Record<string, unknown>
            : {};
          const codper = Number(relacion['codper'] ?? dato['codper'] ?? 0);
          const ci = Number(dato['ci'] ?? 0);
          if (codper > 0 && ci > 0) ciPorPersona.set(codper, ci);
        }

        const nombresPorCi = new Map<number, string>();
        for (const persona of personas) {
          const registro = persona as Record<string, unknown>;
          const codper = Number(registro['codper'] ?? 0);
          const ci = ciPorPersona.get(codper);
          if (!ci) continue;
          const nombre = [registro['nombre'], registro['ap'], registro['am']]
            .map(valor => String(valor ?? '').trim())
            .filter(Boolean)
            .join(' ');
          if (nombre) nombresPorCi.set(ci, nombre);
        }

        this.nombresEstudiantesPorCi = nombresPorCi;
        this.prestamos = this.prestamos.map(prestamo => ({
          ...prestamo,
          estudiante: (prestamo.ci && nombresPorCi.get(prestamo.ci)) ||
            prestamo.estudiante || prestamo.login
        }));
      },
      error: error => {
        console.error('Error al cargar nombres de estudiantes:', error);
      }
    });
  }

  private normalizar(valor: string): string {
    return valor.normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('es');
  }

  private obtenerMensajeError(error: HttpErrorResponse, mensajeAlternativo: string): string {
    if (error.status === 0) return 'No se pudo conectar con el servidor.';

    const respuesta = error.error;
    if (typeof respuesta === 'string' && respuesta.trim()) {
      try {
        const parseado = JSON.parse(respuesta);
        const mensaje = parseado?.message ?? parseado?.mensaje ?? parseado?.detail ?? parseado?.error;
        if (typeof mensaje === 'string' && mensaje.trim()) return mensaje.trim();
      } catch {
        return respuesta.trim();
      }
      return respuesta.trim();
    }

    if (respuesta && typeof respuesta === 'object') {
      const mensaje = respuesta.message ?? respuesta.mensaje ?? respuesta.detail ?? respuesta.error;
      if (typeof mensaje === 'string' && mensaje.trim()) return mensaje.trim();
    }
    if (error.status === 401) return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
    if (error.status === 403) return 'No tienes permisos para realizar esta operación.';
    return mensajeAlternativo;
  }
}