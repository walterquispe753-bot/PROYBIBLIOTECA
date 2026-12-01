import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, forkJoin } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PersonaService } from '../../core/services/persona.service';
import { SuccessNotificationService } from '../../core/services/success-notification.service';

type RegistroApi = { [campo: string]: unknown };
type FiltroEstado = 'activos' | 'bajas' | 'todos';

interface EjemplarApi extends RegistroApi {
  codinv: number;
  codt: number;
  titulo?: string;
}

interface DetalleDevolucion {
  codinv: number;
  titulo: string;
}

interface Devolucion {
  coddev: number;
  codip: number;
  fecha: string;
  ci: number | null;
  login: string;
  estudiante: string;
  estado: number;
  detalles: DetalleDevolucion[];
  registroApi: RegistroApi;
}

@Component({
  selector: 'app-anulacion-devoluciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './anulacion-devoluciones.component.html',
  styleUrl: './anulacion-devoluciones.component.css'
})
export class AnulacionDevolucionesComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly personaService = inject(PersonaService);
  private readonly successNotification = inject(SuccessNotificationService);

  private readonly devolucionesApiUrl = `${environment.apiUrl}/mdevol`;
  private readonly detallesDevolucionApiUrl = `${environment.apiUrl}/ddevol`;
  private readonly prestamosApiUrl = `${environment.apiUrl}/mprestamo`;
  private readonly detallesPrestamoApiUrl = `${environment.apiUrl}/dprestamo`;
  private readonly ejemplaresApiUrl = `${environment.apiUrl}/ejemplares`;
  private readonly textosApiUrl = `${environment.apiUrl}/textos`;

  devoluciones: Devolucion[] = [];
  cargando = false;
  anulando = false;
  errorGeneral = '';
  errorAnulacion = '';
  devolucionPendiente: Devolucion | null = null;

  fechaInicioFiltro = '';
  fechaFinFiltro = '';
  estudianteFiltro = '';
  filtroEstado: FiltroEstado = 'activos';
  pagina = 1;
  readonly porPagina = 10;
  devolucionSeleccionada: number | null = null;

  private readonly prestamosApi = new Map<number, RegistroApi>();
  private readonly detallesPrestamoApi = new Map<string, RegistroApi>();
  private readonly ejemplaresApi = new Map<number, EjemplarApi>();
  private nombresEstudiantesPorCi = new Map<number, string>();

  ngOnInit(): void {
    this.cargarDatos();
    this.cargarNombresEstudiantes();
  }

  get devolucionesFiltradas(): Devolucion[] {
    const estudiante = this.normalizar(this.estudianteFiltro.trim());
    return this.devoluciones.filter(devolucion => {
      const coincideFechaInicio = !this.fechaInicioFiltro ||
        devolucion.fecha.slice(0, 10) >= this.fechaInicioFiltro;
      const coincideFechaFin = !this.fechaFinFiltro ||
        devolucion.fecha.slice(0, 10) <= this.fechaFinFiltro;
      const coincideEstudiante = !estudiante ||
        this.normalizar(devolucion.estudiante).includes(estudiante) ||
        this.normalizar(devolucion.login).includes(estudiante) ||
        String(devolucion.ci ?? '').includes(estudiante);
      const coincideEstado = this.filtroEstado === 'todos' ||
        (this.filtroEstado === 'activos' ? devolucion.estado === 1 : devolucion.estado === 0);

      return coincideFechaInicio && coincideFechaFin && coincideEstudiante && coincideEstado;
    });
  }

  get devolucionesPagina(): Devolucion[] {
    const inicio = (this.pagina - 1) * this.porPagina;
    return this.devolucionesFiltradas.slice(inicio, inicio + this.porPagina);
  }

  get totalPaginas(): number {
    return Math.max(1, Math.ceil(this.devolucionesFiltradas.length / this.porPagina));
  }

  get paginas(): number[] {
    return Array.from({ length: this.totalPaginas }, (_, indice) => indice + 1);
  }

  get detalleSeleccionado(): DetalleDevolucion[] {
    return this.devoluciones.find(devolucion => devolucion.coddev === this.devolucionSeleccionada)
      ?.detalles ?? [];
  }

  get primerElemento(): number {
    return this.devolucionesFiltradas.length ? (this.pagina - 1) * this.porPagina + 1 : 0;
  }

  get ultimoElemento(): number {
    return Math.min(this.pagina * this.porPagina, this.devolucionesFiltradas.length);
  }

  actualizarFiltros(): void {
    this.pagina = 1;
    if (!this.devolucionesFiltradas.some(
      devolucion => devolucion.coddev === this.devolucionSeleccionada
    )) {
      this.devolucionSeleccionada = null;
    }
  }

  seleccionarDevolucion(devolucion: Devolucion): void {
    this.devolucionSeleccionada = devolucion.coddev;
    this.errorAnulacion = '';
  }

  cambiarPagina(pagina: number): void {
    this.pagina = Math.min(Math.max(pagina, 1), this.totalPaginas);
    if (!this.devolucionesPagina.some(
      devolucion => devolucion.coddev === this.devolucionSeleccionada
    )) {
      this.devolucionSeleccionada = null;
    }
  }

  solicitarAnulacion(devolucion: Devolucion): void {
    if (devolucion.estado === 0) return;
    this.errorAnulacion = '';
    this.devolucionPendiente = devolucion;
  }

  cancelarAnulacion(): void {
    if (this.anulando) return;
    this.devolucionPendiente = null;
    this.errorAnulacion = '';
  }

  async confirmarAnulacion(): Promise<void> {
    if (this.anulando || !this.devolucionPendiente) return;

    const devolucion = this.devolucionPendiente;
    const detallesPrestamo = devolucion.detalles.map(detalle => ({
      detalle,
      registro: this.detallesPrestamoApi.get(this.claveDetalle(devolucion.codip, detalle.codinv))
    }));
    const ejemplares = devolucion.detalles.map(detalle => ({
      detalle,
      registro: this.ejemplaresApi.get(detalle.codinv)
    }));

    if (detallesPrestamo.some(item => !item.registro)) {
      this.errorAnulacion = 'No se encontraron todos los ejemplares asociados al préstamo.';
      return;
    }
    if (ejemplares.some(item => !item.registro)) {
      this.errorAnulacion = 'No se encontraron todos los ejemplares en el inventario.';
      return;
    }
    const prestamo = this.prestamosApi.get(devolucion.codip);
    if (!prestamo) {
      this.errorAnulacion = 'No se encontró el préstamo asociado a esta devolución.';
      return;
    }

    this.anulando = true;
    this.errorAnulacion = '';
    let cambiosAplicados = false;

    try {
      for (const { detalle, registro } of detallesPrestamo) {
        const codip = devolucion.codip;
        const registroDetalle = registro!;
        await firstValueFrom(
          this.http.put<RegistroApi>(
            `${this.detallesPrestamoApiUrl}/${codip}/${detalle.codinv}`,
            {
              ...registroDetalle,
              id: { codip, codinv: detalle.codinv },
              codip,
              codinv: detalle.codinv,
              estado: 1
            }
          )
        );
        cambiosAplicados = true;
      }

      const prestamoActualizado = {
        ...prestamo,
        codip: devolucion.codip,
        estado: 1
      };
      await firstValueFrom(
        this.http.put<RegistroApi>(
          `${this.prestamosApiUrl}/${devolucion.codip}`,
          prestamoActualizado
        )
      );
      this.prestamosApi.set(devolucion.codip, prestamoActualizado);
      cambiosAplicados = true;

      for (const { detalle, registro } of ejemplares) {
        await firstValueFrom(
          this.http.put<EjemplarApi>(
            `${this.ejemplaresApiUrl}/${detalle.codinv}`,
            { ...registro!, disponible: 0 }
          )
        );
      }

      const cabeceraActualizada = {
        ...devolucion.registroApi,
        coddev: devolucion.coddev,
        estado: 0
      };
      await firstValueFrom(
        this.http.put<RegistroApi>(
          `${this.devolucionesApiUrl}/${devolucion.coddev}`,
          cabeceraActualizada
        )
      );

      this.devoluciones = this.devoluciones.map(item =>
        item.coddev === devolucion.coddev
          ? { ...item, estado: 0, registroApi: cabeceraActualizada }
          : item
      );
      this.devolucionPendiente = null;
      this.successNotification.show();
    } catch (error) {
      console.error('Error al anular la devolución:', error);
      const mensaje = this.obtenerMensajeError(
        error as HttpErrorResponse,
        'No se pudo anular la devolución.'
      );
      this.errorAnulacion = cambiosAplicados
        ? `${mensaje} La anulación pudo quedar parcialmente aplicada; verifica los estados antes de intentarlo nuevamente.`
        : mensaje;
      this.cargarDatos();
    } finally {
      this.anulando = false;
    }
  }

  private cargarDatos(): void {
    this.cargando = true;
    this.errorGeneral = '';

    forkJoin({
      devoluciones: this.http.get<RegistroApi[]>(this.devolucionesApiUrl),
      detallesDevolucion: this.http.get<RegistroApi[]>(this.detallesDevolucionApiUrl),
      prestamos: this.http.get<RegistroApi[]>(this.prestamosApiUrl),
      detallesPrestamo: this.http.get<RegistroApi[]>(this.detallesPrestamoApiUrl),
      ejemplares: this.http.get<EjemplarApi[]>(this.ejemplaresApiUrl),
      textos: this.http.get<Array<{ codt: number; titulo: string }>>(this.textosApiUrl)
    }).subscribe({
      next: ({ devoluciones, detallesDevolucion, prestamos, detallesPrestamo, ejemplares, textos }) => {
        this.prestamosApi.clear();
        for (const prestamo of prestamos ?? []) {
          this.prestamosApi.set(Number(prestamo['codip']), prestamo);
        }

        this.detallesPrestamoApi.clear();
        for (const detalle of detallesPrestamo ?? []) {
          const id = this.leerId(detalle['id']);
          const codip = Number(detalle['codip'] ?? id['codip'] ?? 0);
          const codinv = Number(detalle['codinv'] ?? id['codinv'] ?? 0);
          this.detallesPrestamoApi.set(this.claveDetalle(codip, codinv), detalle);
        }

        this.ejemplaresApi.clear();
        const tituloPorTexto = new Map<number, string>(
          (textos ?? []).map(texto => [Number(texto.codt), texto.titulo])
        );
        for (const ejemplar of ejemplares ?? []) {
          const codinv = Number(ejemplar.codinv);
          const registro = {
            ...ejemplar,
            titulo: String(ejemplar.titulo ?? tituloPorTexto.get(Number(ejemplar.codt)) ?? `Ejemplar ${codinv}`)
          };
          this.ejemplaresApi.set(codinv, registro);
        }

        this.devoluciones = (devoluciones ?? []).map(cabecera =>
          this.mapearDevolucion(cabecera, detallesDevolucion ?? [])
        );
        this.cargando = false;
        this.actualizarFiltros();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al cargar las devoluciones:', error);
        this.errorGeneral = this.obtenerMensajeError(
          error,
          'No se pudieron cargar las devoluciones.'
        );
        this.cargando = false;
      }
    });
  }

  private mapearDevolucion(
    cabecera: RegistroApi,
    registrosDetalle: RegistroApi[]
  ): Devolucion {
    const id = this.leerId(cabecera['id']);
    const coddev = Number(cabecera['coddev'] ?? cabecera['codidev'] ?? id['coddev'] ?? id['codidev'] ?? 0);
    const codip = Number(cabecera['codip'] ?? 0);
    const prestamo = this.prestamosApi.get(codip) ?? {};
    const ciValor = Number(cabecera['ci'] ?? prestamo['ci'] ?? 0);
    const ci = Number.isInteger(ciValor) && ciValor > 0 ? ciValor : null;
    const login = String(cabecera['login'] ?? prestamo['login'] ?? '');
    const detalles = registrosDetalle
      .filter(registro => {
        const detalleId = this.leerId(registro['id']);
        return Number(registro['coddev'] ?? registro['codidev'] ?? detalleId['coddev'] ?? detalleId['codidev'] ?? 0) === coddev;
      })
      .map(registro => {
        const detalleId = this.leerId(registro['id']);
        const codinv = Number(registro['codinv'] ?? detalleId['codinv'] ?? 0);
        return {
          codinv,
          titulo: this.ejemplaresApi.get(codinv)?.titulo ?? String(registro['titulo'] ?? `Ejemplar ${codinv}`)
        };
      });

    const nombreApi = String(cabecera['estudiante'] ?? prestamo['estudiante'] ?? '').trim();
    return {
      coddev,
      codip,
      fecha: String(cabecera['fecha'] ?? ''),
      ci,
      login,
      estudiante: (ci && this.nombresEstudiantesPorCi.get(ci)) ||
        nombreApi || login || (ci ? `CI ${ci}` : ''),
      estado: Number(cabecera['estado'] ?? 1),
      detalles,
      registroApi: cabecera
    };
  }

  private cargarNombresEstudiantes(): void {
    forkJoin({
      personas: this.personaService.getPersonas(),
      datos: this.personaService.getDatos()
    }).subscribe({
      next: ({ personas, datos }) => {
        const ciPorPersona = new Map<number, number>();
        for (const dato of datos ?? []) {
          const persona = dato.personas && typeof dato.personas === 'object'
            ? dato.personas as Record<string, unknown>
            : {};
          const codper = Number(persona['codper'] ?? dato['codper'] ?? 0);
          const ci = Number(dato['ci'] ?? 0);
          if (codper > 0 && ci > 0) ciPorPersona.set(codper, ci);
        }

        const nombresPorCi = new Map<number, string>();
        for (const persona of personas ?? []) {
          const registro = persona as Record<string, unknown>;
          const ci = ciPorPersona.get(Number(registro['codper'] ?? 0));
          if (!ci) continue;
          const nombre = [registro['nombre'], registro['ap'], registro['am']]
            .map(valor => String(valor ?? '').trim())
            .filter(Boolean)
            .join(' ');
          if (nombre) nombresPorCi.set(ci, nombre);
        }

        this.nombresEstudiantesPorCi = nombresPorCi;
        this.devoluciones = this.devoluciones.map(devolucion => ({
          ...devolucion,
          estudiante: (devolucion.ci && nombresPorCi.get(devolucion.ci)) ||
            devolucion.estudiante || devolucion.login
        }));
      },
      error: error => {
        console.error('Error al cargar los nombres de estudiantes:', error);
      }
    });
  }

  private leerId(valor: unknown): Record<string, unknown> {
    return valor && typeof valor === 'object' ? valor as Record<string, unknown> : {};
  }

  private claveDetalle(codip: number, codinv: number): string {
    return `${codip}:${codinv}`;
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
