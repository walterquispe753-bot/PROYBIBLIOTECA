import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SuccessNotificationService } from '../../core/services/success-notification.service';
import { AuthService } from '../auth/auth.service';

// Opciones disponibles para limitar la lista por estado.
type EstadoFiltro = 'activos' | 'bajas' | 'todos';
// Estructura flexible de un ejemplar; las claves representan campos del registro.
type Registro = { [campo: string]: string | number | null | undefined };

type AccionConfirmacion =
  | { tipo: 'baja' | 'habilitar'; registro: Registro }
  | { tipo: 'guardar' | 'modificar'; payload: Registro; idOriginal?: number };

interface TextoApi {
  codt: number;
  titulo: string;
  coda?: number;
  code?: number;
  codtipo?: number;
  estado?: number;
}

interface AreaApi {
  coda: number;
  nombre: string;
}

interface EditorialApi {
  code: number;
  nombre: string;
}

interface TipoApi {
  codtipo: number;
  nombre: string;
}

interface TipoTexApi {
  id?: {
    codt?: number;
    coditipo?: number;
    codtipo?: number;
  };
}

interface TextoCatalogo {
  codt: string;
  titulo: string;
  area: string;
  editorial: string;
  tipo: string;
  estado: number;
}

@Component({
  selector: 'app-gestion-ejemplares',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-ejemplares.component.html',
  styleUrl: './gestion-ejemplares.component.css'
})
export class GestionEjemplaresComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly successNotification = inject(SuccessNotificationService);
  private readonly authService = inject(AuthService);

  private readonly apiUrl = `${environment.apiUrl}/ejemplares`;
  private readonly textosApiUrl = `${environment.apiUrl}/textos`;
  private readonly areasApiUrl = `${environment.apiUrl}/areas`;
  private readonly editorialesApiUrl = `${environment.apiUrl}/editoriales`;
  private readonly tiposApiUrl = `${environment.apiUrl}/tipos`;
  private readonly tipoTexApiUrl = `${environment.apiUrl}/tipotex`;

  // Registros de ejemplares obtenidos desde GET /ejemplares.
  registros: Registro[] = [];
  textosRegistrados: TextoApi[] = [];
  areasRegistradas: AreaApi[] = [];
  editorialesRegistradas: EditorialApi[] = [];
  tiposRegistrados: TipoApi[] = [];
  tipoTexRegistrados: TipoTexApi[] = [];

  // Texto que se usa para buscar textos del catálogo.
  busqueda = '';
  filtroTextos: EstadoFiltro = 'activos';
  filtroEjemplares: Exclude<EstadoFiltro, 'todos'> = 'activos';
  filtroEditorial = '';
  filtroArea = '';
  filtroTipo = '';
  textoSeleccionado: string | null = null;
  paginaTextos = 1;
  paginaEjemplares = 1;
  // Cantidad máxima de filas mostradas por página según guía (B-11).
  readonly porPagina = 10;
  // Controla si el formulario de alta o edición está visible.
  modalAbierto = false;
  guardando = false;
  procesandoEstado = false;
  errorFormulario = '';
  errorGeneral = '';
  // Acción pendiente de confirmación (B-5).
  confirmacion: AccionConfirmacion | null = null;
  // Ejemplar que se está modificando; null indica un alta nueva.
  editando: Registro | null = null;
  codinvAnterior: number | null = null;
  // Valores editables del formulario y sus valores iniciales.
  formulario: Registro = {
    codinv: '',
    codt: '',
    disponible: 1,
    per_resp: '',
    perResp: '',
    per_anula: '',
    perAnula: '',
    titulo: '',
    area: '',
    editorial: '',
    tipo: ''
  };
  // Nombre del campo usado como identificador único del ejemplar.
  readonly clavePrimaria = 'codinv';

  ngOnInit(): void {
    this.refrescarTodo();
  }

  /** Carga ejemplares y catálogos relacionados desde el backend. */
  refrescarTodo(): void {
    this.cargarEjemplares();
    this.cargarTextos();
    this.cargarAreas();
    this.cargarEditoriales();
    this.cargarTipos();
    this.cargarTipoTex();
  }

  cargarEjemplares(): void {
    this.errorGeneral = '';
    this.http.get<Registro[]>(this.apiUrl).subscribe({
      next: (data) => {
        this.registros = data ?? [];
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al cargar ejemplares:', err);
        this.errorGeneral = this.obtenerMensajeError(err, 'No se pudieron cargar los ejemplares.');
      }
    });
  }

  cargarTextos(): void {
    this.http.get<TextoApi[]>(this.textosApiUrl).subscribe({
      next: (data) => {
        this.textosRegistrados = data ?? [];
      },
      error: (err) => {
        console.error('Error al cargar textos:', err);
      }
    });
  }

  cargarAreas(): void {
    this.http.get<AreaApi[]>(this.areasApiUrl).subscribe({
      next: (data) => {
        this.areasRegistradas = data ?? [];
      },
      error: (err) => {
        console.error('Error al cargar áreas:', err);
      }
    });
  }

  cargarEditoriales(): void {
    this.http.get<EditorialApi[]>(this.editorialesApiUrl).subscribe({
      next: (data) => {
        this.editorialesRegistradas = data ?? [];
      },
      error: (err) => {
        console.error('Error al cargar editoriales:', err);
      }
    });
  }

  cargarTipos(): void {
    this.http.get<TipoApi[]>(this.tiposApiUrl).subscribe({
      next: (data) => {
        this.tiposRegistrados = data ?? [];
      },
      error: (err) => {
        console.error('Error al cargar tipos:', err);
      }
    });
  }

  cargarTipoTex(): void {
    this.http.get<TipoTexApi[]>(this.tipoTexApiUrl).subscribe({
      next: (data) => {
        this.tipoTexRegistrados = data ?? [];
      },
      error: (err) => {
        console.error('Error al cargar vínculos tipo-texto:', err);
      }
    });
  }

  private resolverNombreArea(coda: unknown, fallback?: unknown): string {
    if (coda !== undefined && coda !== null && String(coda).trim() !== '') {
      const encontrada = this.areasRegistradas.find(a => Number(a.coda) === Number(coda));
      if (encontrada) return encontrada.nombre;
    }
    return String(fallback ?? '');
  }

  private resolverNombreEditorial(code: unknown, fallback?: unknown): string {
    if (code !== undefined && code !== null && String(code).trim() !== '') {
      const encontrada = this.editorialesRegistradas.find(e => Number(e.code) === Number(code));
      if (encontrada) return encontrada.nombre;
    }
    return String(fallback ?? '');
  }

  private resolverNombreTipo(codt: number, codtipoDirecto?: unknown, fallback?: unknown): string {
    const vinculo = this.tipoTexRegistrados.find(v => v.id && Number(v.id.codt) === codt);
    const codigoTipo = vinculo?.id?.coditipo ?? vinculo?.id?.codtipo ?? codtipoDirecto;

    if (codigoTipo !== undefined && codigoTipo !== null && String(codigoTipo).trim() !== '') {
      const tipo = this.tiposRegistrados.find(t => Number(t.codtipo) === Number(codigoTipo));
      if (tipo) return tipo.nombre;
    }

    return String(fallback ?? '');
  }

  /** Construye el catálogo de textos combinando GET /textos y los ejemplares cargados. */
  get textosCatalogo(): TextoCatalogo[] {
    const textos = new Map<string, TextoCatalogo>();

    for (const texto of this.textosRegistrados) {
      const codtNum = Number(texto.codt);
      const codt = String(texto.codt);
      textos.set(codt, {
        codt,
        titulo: texto.titulo || `Texto ${codt}`,
        area: this.resolverNombreArea(texto.coda),
        editorial: this.resolverNombreEditorial(texto.code),
        tipo: this.resolverNombreTipo(codtNum, texto.codtipo),
        estado: Number(texto.estado ?? 1)
      });
    }

    for (const registro of this.registros) {
      const codtNum = Number(registro['codt'] ?? 0);
      const codt = String(registro['codt'] ?? '');
      if (!codt) continue;

      if (!textos.has(codt)) {
        textos.set(codt, {
          codt,
          titulo: String(registro['titulo'] ?? `Texto ${codt}`),
          area: this.resolverNombreArea(registro['coda'], registro['area']),
          editorial: this.resolverNombreEditorial(registro['code'], registro['editorial']),
          tipo: this.resolverNombreTipo(codtNum, registro['codtipo'], registro['tipo']),
          estado: Number(registro['estadoTexto'] ?? 1)
        });
      }
    }

    const termino = this.busqueda.trim().toLocaleLowerCase('es');
    return [...textos.values()].filter(texto => {
      const coincide = `${texto.titulo} ${texto.codt}`.toLocaleLowerCase('es').includes(termino);
      const coincideEditorial = !this.filtroEditorial || texto.editorial === this.filtroEditorial;
      const coincideArea = !this.filtroArea || texto.area === this.filtroArea;
      const coincideTipo = !this.filtroTipo || texto.tipo === this.filtroTipo;
      const coincideEstado = this.filtroTextos === 'todos' ||
        (this.filtroTextos === 'activos' ? texto.estado === 1 : texto.estado === 0);
      return coincide && coincideEditorial && coincideArea && coincideTipo && coincideEstado;
    });
  }

  get editorialesDisponibles(): string[] { return this.valoresUnicos('editorial'); }
  get areasDisponibles(): string[] { return this.valoresUnicos('area'); }
  get tiposDisponibles(): string[] { return this.valoresUnicos('tipo'); }

  get totalPaginasTextos(): number {
    return Math.max(1, Math.ceil(this.textosCatalogo.length / this.porPagina));
  }

  get textosPagina(): TextoCatalogo[] {
    const inicio = (this.paginaTextos - 1) * this.porPagina;
    return this.textosCatalogo.slice(inicio, inicio + this.porPagina);
  }

  get ejemplaresDelTexto(): Registro[] {
    if (this.textoSeleccionado === null) return [];
    return this.registros.filter(registro =>
      String(registro['codt'] ?? '') === this.textoSeleccionado &&
      Number(registro['estado'] ?? 1) === (this.filtroEjemplares === 'activos' ? 1 : 0)
    );
  }

  get totalPaginasEjemplares(): number {
    return Math.max(1, Math.ceil(this.ejemplaresDelTexto.length / this.porPagina));
  }

  get ejemplaresPagina(): Registro[] {
    const inicio = (this.paginaEjemplares - 1) * this.porPagina;
    return this.ejemplaresDelTexto.slice(inicio, inicio + this.porPagina);
  }

  aplicarFiltro(): void {
    this.paginaTextos = 1;
  }

  seleccionarTexto(texto: TextoCatalogo): void {
    this.textoSeleccionado = texto.codt;
    this.paginaEjemplares = 1;
  }

  private valoresUnicos(campo: 'editorial' | 'area' | 'tipo'): string[] {
    return [...new Set(this.textosCatalogo.map(texto => texto[campo]).filter(Boolean))].sort();
  }

  esDisponible(registro: Registro): boolean {
    return Number(registro['disponible']) === 1;
  }

  /** Obtiene el login del usuario conectado desde la sesión guardada por AuthService. */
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

  /** Prepara un formulario vacío y abre el modal para registrar un ejemplar (B-11.1). */
  nueva(codt?: string): void {
    this.editando = null;
    this.codinvAnterior = null;
    this.errorFormulario = '';
    const objetivoCodt = codt ?? this.textoSeleccionado ?? '';
    const texto = this.textosCatalogo.find(item => item.codt === objetivoCodt);
    const usuarioActual = this.obtenerUsuarioConectado();
    this.formulario = {
      codinv: '',
      codt: objetivoCodt,
      disponible: 1,
      per_resp: usuarioActual,
      perResp: usuarioActual,
      per_anula: '',
      perAnula: '',
      titulo: texto?.titulo ?? '',
      area: texto?.area ?? '',
      editorial: texto?.editorial ?? '',
      tipo: texto?.tipo ?? '',
      estadoTexto: texto?.estado ?? 1
    };
    this.modalAbierto = true;
  }

  /** Copia los datos del ejemplar seleccionado al formulario de edición (B-11.2). */
  editar(registro: Registro): void {
    this.editando = registro;
    this.codinvAnterior = Number(registro[this.clavePrimaria]) || null;
    this.errorFormulario = '';
    const perRespActual = String(
      registro['perResp'] ?? registro['per_resp'] ?? this.obtenerUsuarioConectado()
    );
    const perAnulaActual = String(
      registro['perAnula'] ?? registro['per_anula'] ?? ''
    );
    this.formulario = {
      ...registro,
      per_resp: perRespActual,
      perResp: perRespActual,
      per_anula: perAnulaActual,
      perAnula: perAnulaActual
    };
    this.modalAbierto = true;
  }

  /** Cierra el formulario y descarta la selección de edición. */
  cerrar(): void {
    if (this.guardando || this.procesandoEstado) return;
    this.modalAbierto = false;
    this.editando = null;
    this.codinvAnterior = null;
    this.confirmacion = null;
    this.errorFormulario = '';
  }

  /** Valida el formulario y solicita confirmación (B-5) antes de guardar o modificar. */
  guardar(): void {
    if (this.guardando) return;
    this.errorFormulario = '';

    const codinvRaw = String(this.formulario[this.clavePrimaria] ?? '').trim();
    const idOriginal = this.editando
      ? Number(this.codinvAnterior ?? this.editando[this.clavePrimaria])
      : undefined;
    const codinv = codinvRaw
      ? Number(codinvRaw)
      : (this.editando && idOriginal ? idOriginal : 0);
    const codt = Number(this.formulario['codt']);

    if (!this.editando && (!Number.isInteger(codinv) || codinv <= 0)) {
      this.errorFormulario = 'Ingresa un código de inventario (codinv) válido.';
      return;
    }

    if (!Number.isInteger(codt) || codt <= 0) {
      this.errorFormulario = 'Selecciona o indica un texto válido (codt).';
      return;
    }

    const usuarioConectado = this.obtenerUsuarioConectado();
    const perRespValor = String(
      this.formulario['perResp'] ?? this.formulario['per_resp'] ?? ''
    ).trim() || usuarioConectado;

    if (!perRespValor) {
      this.errorFormulario = 'No se encontró el usuario conectado (per_resp). Inicia sesión nuevamente.';
      return;
    }

    const perAnulaRaw = this.editando
      ? String(this.formulario['perAnula'] ?? this.formulario['per_anula'] ?? '').trim()
      : '';
    const perAnulaValor = perAnulaRaw ? perAnulaRaw.slice(0, 15) : null;
    const perRespNormalizado = perRespValor.slice(0, 15);

    const payload: Registro = {
      ...this.formulario,
      codinv,
      codt,
      disponible: Number(this.formulario['disponible'] ?? 1),
      estado: this.editando ? Number(this.editando['estado'] ?? 1) : 1,
      per_resp: perRespNormalizado,
      perResp: perRespNormalizado,
      per_anula: perAnulaValor,
      perAnula: perAnulaValor
    };

    this.confirmacion = this.editando
      ? { tipo: 'modificar', payload, idOriginal }
      : { tipo: 'guardar', payload };
  }

  /** Registra la baja o habilitación que el usuario quiere confirmar (B-11.3 / B-11.4). */
  pedirCambio(tipo: 'baja' | 'habilitar', registro: Registro): void {
    this.confirmacion = { tipo, registro };
  }

  /** Ejecuta la operación confirmada contra /ejemplares. */
  async confirmarCambio(): Promise<void> {
    if (!this.confirmacion || this.procesandoEstado || this.guardando) return;
    const accion: AccionConfirmacion = this.confirmacion;
    this.errorGeneral = '';
    this.errorFormulario = '';

    if (accion.tipo === 'guardar') {
      this.guardando = true;
      try {
        await firstValueFrom(this.http.post<Registro>(this.apiUrl, accion.payload));
        this.registros = await firstValueFrom(this.http.get<Registro[]>(this.apiUrl)) ?? [];
        this.textoSeleccionado = String(accion.payload['codt']);
        this.paginaTextos = 1;
        this.paginaEjemplares = 1;
        this.guardando = false;
        this.confirmacion = null;
        this.successNotification.show();
        this.cerrar();
      } catch (err) {
        console.error('Error al registrar ejemplar:', err);
        this.errorFormulario = this.obtenerMensajeError(
          err as HttpErrorResponse,
          'No se pudo registrar el ejemplar.'
        );
        this.guardando = false;
        this.confirmacion = null;
      }
      return;
    }

    if (accion.tipo === 'modificar') {
      this.guardando = true;
      try {
        const idRef = Number(accion.idOriginal ?? accion.payload[this.clavePrimaria]);
        await firstValueFrom(
          this.http.put<Registro>(`${this.apiUrl}/${idRef}`, accion.payload)
        );
        this.registros = await firstValueFrom(this.http.get<Registro[]>(this.apiUrl)) ?? [];
        this.textoSeleccionado = String(accion.payload['codt']);
        this.paginaTextos = 1;
        this.paginaEjemplares = 1;
        this.guardando = false;
        this.confirmacion = null;
        this.successNotification.show();
        this.cerrar();
      } catch (err) {
        console.error('Error al actualizar ejemplar:', err);
        this.errorFormulario = this.obtenerMensajeError(
          err as HttpErrorResponse,
          'No se pudo actualizar el ejemplar.'
        );
        this.guardando = false;
        this.confirmacion = null;
      }
      return;
    }

    if (!('registro' in accion)) {
      return;
    }

    const registroObjetivo: Registro = accion.registro;
    const tipoEstado: 'baja' | 'habilitar' = accion.tipo;
    const id = Number(registroObjetivo[this.clavePrimaria]);
    const usuarioConectado = this.obtenerUsuarioConectado();
    const perRespActual =
      String(registroObjetivo['perResp'] ?? registroObjetivo['per_resp'] ?? '').trim() || usuarioConectado;
    const perRespNormalizado = perRespActual ? perRespActual.slice(0, 15) : null;
    this.procesandoEstado = true;

    try {
      if (tipoEstado === 'baja') {
        const perAnulaActual =
          usuarioConectado ||
          String(registroObjetivo['perAnula'] ?? registroObjetivo['per_anula'] ?? '').trim() ||
          perRespActual ||
          null;
        const perAnulaNormalizado = perAnulaActual ? String(perAnulaActual).slice(0, 15) : null;

        const bajaPayload: Registro = {
          ...registroObjetivo,
          codinv: id,
          estado: 0,
          disponible: 0,
          per_resp: perRespNormalizado,
          perResp: perRespNormalizado,
          per_anula: perAnulaNormalizado,
          perAnula: perAnulaNormalizado
        };
        try {
          await firstValueFrom(this.http.put<Registro>(`${this.apiUrl}/${id}`, bajaPayload));
        } catch {
          await firstValueFrom(this.http.delete<void>(`${this.apiUrl}/${id}`));
        }
      } else {
        const habilitarPayload: Registro = {
          ...registroObjetivo,
          codinv: id,
          estado: 1,
          disponible: 1,
          per_resp: perRespNormalizado,
          perResp: perRespNormalizado
        };
        await firstValueFrom(this.http.put<Registro>(`${this.apiUrl}/${id}`, habilitarPayload));
      }

      this.registros = await firstValueFrom(this.http.get<Registro[]>(this.apiUrl)) ?? [];
      this.paginaEjemplares = 1;
      if (tipoEstado === 'habilitar') {
        this.textosRegistrados = await firstValueFrom(
          this.http.get<TextoApi[]>(this.textosApiUrl)
        ) ?? [];
        this.filtroTextos = 'activos';
        this.filtroEjemplares = 'activos';
        this.paginaTextos = 1;
      }
      this.procesandoEstado = false;
      this.successNotification.show();
      this.confirmacion = null;
    } catch (err) {
      console.error('Error al cambiar estado del ejemplar:', err);
      this.errorGeneral = this.obtenerMensajeError(
        err as HttpErrorResponse,
        tipoEstado === 'baja' ? 'No se pudo dar de baja el ejemplar.' : 'No se pudo habilitar el ejemplar.'
      );
      this.procesandoEstado = false;
      this.confirmacion = null;
    }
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
}