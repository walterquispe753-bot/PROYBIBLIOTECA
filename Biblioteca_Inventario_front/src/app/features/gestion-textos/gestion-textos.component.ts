import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SuccessNotificationService } from '../../core/services/success-notification.service';

// Opciones disponibles para limitar la lista por estado.
type EstadoFiltro = 'activos' | 'bajas' | 'todos';
// Estructura flexible de un texto; las claves representan campos del registro.
type Registro = { [campo: string]: string | number };

interface Area {
  coda: number;
  nombre: string;
}

interface Tipo {
  codtipo: number;
  nombre: string;
  estado?: number;
  sw?: number;
}

interface TipoTexId {
  codt: number;
  coditipo?: number;
  codtipo?: number;
}

interface TipoTex {
  id: TipoTexId;
  docum?: string | null;
}

interface EscribenId {
  coda: number;
  codt: number;
}

interface Escriben {
  id: EscribenId;
}

interface Autor {
  coda: number;
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string | null;
  estado: number;
}

interface Editorial {
  code: number;
  nombre: string;
  estado: number;
}

@Component({
  selector: 'app-gestion-textos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-textos.component.html',
  styleUrl: './gestion-textos.component.css'
})
export class GestionTextosComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly successNotification = inject(SuccessNotificationService);
  private readonly apiUrl = `${environment.apiUrl}/textos`;
  private readonly areasApiUrl = `${environment.apiUrl}/areas`;
  private readonly tiposApiUrl = `${environment.apiUrl}/tipos`;
  private readonly tipoTexApiUrl = `${environment.apiUrl}/tipotex`;
  private readonly escribenApiUrl = `${environment.apiUrl}/escriben`;
  private readonly autoresApiUrl = `${environment.apiUrl}/autores`;
  private readonly editorialesApiUrl = `${environment.apiUrl}/editoriales`;

  // Registros de textos obtenidos desde la API.
  registros: Registro[] = [];
  areasRegistradas: Area[] = [];
  tiposRegistrados: Tipo[] = [];
  tipoTexRegistrados: TipoTex[] = [];
  escribenRegistrados: Escriben[] = [];
  autoresRegistrados: Autor[] = [];
  editorialesRegistradas: Editorial[] = [];
  cargandoAutores = false;
  errorCargaAutores = '';
  cargandoEditoriales = false;
  errorCargaEditoriales = '';
  errorGeneral = '';
  errorConfirmacion = '';
  // Texto que se usa para buscar por título.
  busqueda = '';
  // Estado por el que se filtra la tabla.
  filtro: EstadoFiltro = 'activos';
  filtroEditorial = '';
  filtroArea = '';
  filtroTipo = '';
  textoParaImprimir: Registro | null = null;
  autorNuevo = '';
  autorApellidoPaterno = '';
  autorApellidoMaterno = '';
  autorGenero = '';
  autorSeleccionadoId: number | null = null;
  formularioAutorAbierto = false;
  editorialNueva = '';
  formularioEditorialAbierto = false;
  autoresSeleccionados: string[] = [];

  // Estado para tipo seleccionado por radio y archivo PDF digital (SW = 1).
  archivoPdf: File | null = null;
  nombreDocumentoPdf = '';

  guardando = false;
  agregandoAutor = false;
  agregandoEditorial = false;
  errorFormulario = '';
  errorAutor = '';
  mensajeAutor = '';
  errorImpresion = '';
  errorEditorial = '';
  mensajeEditorial = '';
  // Número de página actualmente visible.
  pagina = 1;
  // Cantidad máxima de filas mostradas por página.
  readonly porPagina = 10;
  // Controla si el formulario de alta o edición está visible.
  modalAbierto = false;
  // Acción pendiente de confirmación y texto al que se aplicará.
  confirmacion: { tipo: 'baja' | 'habilitar'; registro: Registro } | null = null;
  // Texto que se está modificando; null indica un alta nueva.
  editando: Registro | null = null;
  // Valores editables del formulario y sus valores iniciales.
  formulario: Registro = { titulo: '', resumen: '', isbn: '', edicion: '', fechapub: '', coda: '', code: '', codtipo: '' };
  // Nombre del campo usado como identificador único del texto.
  readonly clavePrimaria = 'codt';

  ngOnInit(): void {
    this.refrescarTodo();
  }

  /** Carga textos, catálogos y relaciones intermedias (TipoTex y Escriben). */
  refrescarTodo(): void {
    this.cargarTextos();
    this.cargarAreas();
    this.cargarTipos();
    this.cargarTipoTex();
    this.cargarEscriben();
    this.cargarAutores();
    this.cargarEditoriales();
  }

  /** Tipos disponibles para seleccionar en el formulario (activos o todos si no traen campo estado). */
  get tiposDisponiblesFormulario(): Tipo[] {
    const activos = this.tiposRegistrados.filter(tipo => tipo.estado === undefined || tipo.estado === 1);
    const disponibles = activos.length ? activos : this.tiposRegistrados;
    return [...disponibles].sort((a, b) => Number(a.sw ?? 0) - Number(b.sw ?? 0));
  }

  /** Indica si el tipo actualmente elegido en el formulario requiere documento digital (SW === 1). */
  get tipoRequierePdf(): boolean {
    const codtipo = Number(this.formulario['codtipo']);
    if (!Number.isInteger(codtipo) || codtipo <= 0) return false;
    const tipo = this.tiposRegistrados.find(item => Number(item.codtipo) === codtipo);
    return Number(tipo?.sw ?? 0) === 1;
  }

  get documentoDigitalValido(): boolean {
    return !this.tipoRequierePdf || Boolean(this.archivoPdf || this.nombreDocumentoPdf.trim());
  }

  /** Maneja el cambio de tipo desde los radio buttons. */
  onSeleccionarTipo(codtipo: number): void {
    this.formulario['codtipo'] = Number(codtipo);
    this.errorFormulario = '';
    if (!this.tipoRequierePdf) {
      this.limpiarPdf();
    }
  }

  /** Maneja la selección de archivo PDF en el input type="file". */
  onArchivoPdfSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const archivo = input?.files?.[0] ?? null;
    this.errorFormulario = '';

    if (!archivo) {
      return;
    }

    const esPdf = archivo.type === 'application/pdf' || archivo.name.toLowerCase().endsWith('.pdf');
    if (!esPdf) {
      this.errorFormulario = 'Solo se permiten archivos en formato PDF.';
      this.limpiarPdf(input ?? undefined);
      return;
    }

    this.archivoPdf = archivo;
    this.nombreDocumentoPdf = archivo.name;
  }

  limpiarPdf(input?: HTMLInputElement): void {
    this.archivoPdf = null;
    this.nombreDocumentoPdf = '';
    if (input) input.value = '';
  }

  /** Carga las áreas registradas desde GET /areas. */
  cargarAreas(): void {
    this.http.get<Area[]>(this.areasApiUrl).subscribe({
      next: (areas) => {
        this.areasRegistradas = areas ?? [];
      },
      error: (err) => {
        console.error('Error al cargar áreas:', err);
      }
    });
  }

  /** Carga los tipos registrados desde GET /tipos. */
  cargarTipos(): void {
    this.http.get<Tipo[]>(this.tiposApiUrl).subscribe({
      next: (tipos) => {
        this.tiposRegistrados = tipos ?? [];
      },
      error: (err) => {
        console.error('Error al cargar tipos:', err);
      }
    });
  }

  /** Carga los vínculos texto-tipo desde GET /tipotex. */
  cargarTipoTex(): void {
    this.http.get<TipoTex[]>(this.tipoTexApiUrl).subscribe({
      next: (vinculos) => {
        this.tipoTexRegistrados = vinculos ?? [];
      },
      error: (err) => {
        console.error('Error al cargar vínculos tipo-texto:', err);
      }
    });
  }

  /** Carga los vínculos autor-texto desde GET /escriben. */
  cargarEscriben(): void {
    this.http.get<Escriben[]>(this.escribenApiUrl).subscribe({
      next: (vinculos) => {
        this.escribenRegistrados = vinculos ?? [];
      },
      error: (err) => {
        console.error('Error al cargar vínculos autor-texto:', err);
      }
    });
  }

  /** Carga los autores registrados desde GET /autores. */
  cargarAutores(): void {
    this.cargandoAutores = true;
    this.errorCargaAutores = '';
    this.http.get<Autor[]>(this.autoresApiUrl).subscribe({
      next: (autores) => {
        this.autoresRegistrados = autores ?? [];
        this.cargandoAutores = false;
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al cargar autores:', err);
        this.errorCargaAutores = this.obtenerMensajeError(
          err,
          'No se pudieron cargar los autores registrados.'
        );
        this.cargandoAutores = false;
      }
    });
  }

  /** Carga las editoriales registradas desde GET /editoriales. */
  cargarEditoriales(nombreSeleccionar?: string): void {
    this.cargandoEditoriales = true;
    this.errorCargaEditoriales = '';
    this.http.get<Editorial[]>(this.editorialesApiUrl).subscribe({
      next: (editoriales) => {
        this.editorialesRegistradas = editoriales ?? [];
        this.cargandoEditoriales = false;

        if (nombreSeleccionar) {
          const editorial = this.editorialesRegistradas.find(
            item => this.normalizarEditorial(item.nombre) === this.normalizarEditorial(nombreSeleccionar) && item.estado === 1
          );
          if (editorial) {
            this.formulario['code'] = editorial.code;
            this.formularioEditorialAbierto = false;
            this.limpiarFormularioEditorial();
            this.mensajeEditorial = 'Editorial guardada y agregada al texto.';
          } else {
            this.errorEditorial = 'La editorial se registró, pero no se pudo seleccionar. Recarga la lista e inténtalo de nuevo.';
          }
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al cargar editoriales:', err);
        this.errorCargaEditoriales = this.obtenerMensajeError(
          err,
          'No se pudieron cargar las editoriales registradas.'
        );
        this.cargandoEditoriales = false;
      }
    });
  }

  /** Carga todos los textos desde GET /textos con su estado real (1 = Activo, 0 = Baja). */
  cargarTextos(): void {
    this.errorGeneral = '';
    this.http.get<Registro[]>(this.apiUrl).subscribe({
      next: (data) => {
        this.registros = (data ?? []).map(
          (item): Registro => ({
            ...(item as Registro),
            estado: Number((item as Registro)['estado'] ?? 1)
          })
        );
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al cargar textos:', err);
        this.errorGeneral = this.obtenerMensajeError(
          err,
          'No se pudieron cargar los textos.'
        );
      }
    });
  }

  /** Filtra los textos por título, relaciones bibliográficas y estado. */
  get filtrados(): Registro[] {
    const termino = this.busqueda.trim().toLocaleLowerCase('es');
    return this.registros.filter(r => {
      const coincide = String(r['titulo'] ?? '').toLocaleLowerCase('es').includes(termino);
      const coincideEditorial = !this.filtroEditorial || String(r['code'] ?? '') === this.filtroEditorial;
      const coincideArea = !this.filtroArea || String(r['coda'] ?? '') === this.filtroArea;
      const coincideTipo = !this.filtroTipo || this.nombreTipo(r) === this.filtroTipo;
      const estado = Number(r['estado'] ?? 1);
      return coincide && coincideEditorial && coincideArea && coincideTipo &&
        (this.filtro === 'todos' || (this.filtro === 'activos' ? estado === 1 : estado === 0));
    });
  }

  get editorialesDisponibles(): string[] { return this.valoresUnicos('code'); }
  get areasDisponibles(): string[] { return this.valoresUnicos('coda'); }
  get tiposDisponibles(): string[] {
    const registrados = this.tiposRegistrados
      .map(tipo => tipo.nombre.trim())
      .filter(Boolean);
    return registrados.length ? [...new Set(registrados)].sort() : this.valoresUnicos('codtipo');
  }

  private vinculoTipoDeTexto(registro: Registro): TipoTex | undefined {
    const codt = registro[this.clavePrimaria];
    if (codt === undefined || codt === null || codt === '') return undefined;
    return this.tipoTexRegistrados.find(
      item => item.id && Number(item.id.codt) === Number(codt)
    );
  }

  private codigoTipoDeTexto(registro: Registro): number | string | '' {
    const vinculo = this.vinculoTipoDeTexto(registro);
    const codigoRelacionado = vinculo?.id?.coditipo ?? vinculo?.id?.codtipo;
    if (codigoRelacionado !== undefined && codigoRelacionado !== null) {
      return codigoRelacionado;
    }

    const directo = registro['codtipo'] ?? registro['coditipo'] ?? registro['tipo'];
    return directo !== undefined && directo !== null ? directo : '';
  }

  nombreArea(registro: Registro): string {
    const codigo = registro['coda'];
    if (codigo === undefined || codigo === null || codigo === '') return '';

    return this.areasRegistradas.find(
      area => Number(area.coda) === Number(codigo)
    )?.nombre ?? String(codigo);
  }

  nombreAreaPorCodigo(codigo: string): string {
    return this.areasRegistradas.find(
      area => String(area.coda) === codigo
    )?.nombre ?? codigo;
  }

  nombreEditorial(registro: Registro): string {
    const codigo = registro['code'];
    if (codigo === undefined || codigo === null || codigo === '') return '';

    return this.editorialesRegistradas.find(
      editorial => Number(editorial.code) === Number(codigo)
    )?.nombre ?? String(codigo);
  }

  nombreEditorialPorCodigo(codigo: string): string {
    return this.editorialesRegistradas.find(
      editorial => String(editorial.code) === codigo
    )?.nombre ?? codigo;
  }

  nombreTipo(registro: Registro): string {
    const valor = this.codigoTipoDeTexto(registro);
    if (valor === '') return '';

    const tipoPorCodigo = this.tiposRegistrados.find(
      tipo => String(tipo.codtipo) === String(valor)
    );
    if (tipoPorCodigo) return tipoPorCodigo.nombre;

    const nombre = String(valor);
    return this.tiposRegistrados.find(
      tipo => tipo.nombre.toLocaleLowerCase('es') === nombre.toLocaleLowerCase('es')
    )?.nombre ?? nombre;
  }

  private codigosAutoresDeTexto(registro: Registro): number[] {
    const codt = registro[this.clavePrimaria];
    if (codt === undefined || codt === null || codt === '') return [];

    return this.escribenRegistrados
      .filter(item => item.id && Number(item.id.codt) === Number(codt))
      .map(item => Number(item.id.coda))
      .filter(coda => Number.isInteger(coda) && coda > 0);
  }

  autoresDeTexto(registro: Registro): string {
    const codigos = this.codigosAutoresDeTexto(registro);
    if (codigos.length) {
      const nombres = codigos.map(coda => {
        const autor = this.autoresRegistrados.find(item => Number(item.coda) === coda);
        return autor ? this.nombreCompletoAutor(autor) : String(coda);
      });
      return [...new Set(nombres)].join(', ');
    }

    return String(registro['autores'] ?? '')
      .split('|')
      .map(autor => autor.trim())
      .filter(Boolean)
      .join(', ');
  }

  /** Calcula cuántas páginas se necesitan para mostrar los resultados filtrados. */
  get totalPaginas(): number { return Math.max(1, Math.ceil(this.filtrados.length / this.porPagina)); }

  /** Devuelve el segmento de registros correspondiente a la página actual. */
  get paginaActual(): Registro[] {
    const inicio = (this.pagina - 1) * this.porPagina;
    return this.filtrados.slice(inicio, inicio + this.porPagina);
  }

  /** Reinicia la paginación al aplicar una búsqueda o cambiar el filtro. */
  aplicarFiltro(): void { this.pagina = 1; }

  private valoresUnicos(campo: string): string[] {
    return [...new Set(this.registros.map(registro => String(registro[campo] ?? '').trim()).filter(Boolean))].sort();
  }

  /** Prepara un formulario vacío y abre el modal para registrar un texto. */
  nueva(): void {
    this.editando = null;
    this.formulario = { titulo: '', resumen: '', isbn: '', edicion: '', fechapub: '', coda: '', code: '', codtipo: '' };
    this.autoresSeleccionados = [];
    this.limpiarPdf();
    this.limpiarFormularioAutor();
    this.limpiarFormularioEditorial();
    this.formularioAutorAbierto = false;
    this.formularioEditorialAbierto = false;
    this.errorFormulario = '';
    this.modalAbierto = true;
  }

  /** Copia los datos del texto seleccionado al formulario de edición. */
  editar(registro: Registro): void {
    this.editando = registro;
    this.formulario = {
      ...registro,
      codtipo: this.codigoTipoDeTexto(registro)
    };

    const vinculoTipo = this.vinculoTipoDeTexto(registro);
    this.archivoPdf = null;
    this.nombreDocumentoPdf = vinculoTipo?.docum ? String(vinculoTipo.docum) : '';

    const codigosAutores = this.codigosAutoresDeTexto(registro);
    if (codigosAutores.length) {
      this.autoresSeleccionados = [...new Set(
        codigosAutores.map(coda => {
          const autor = this.autoresRegistrados.find(item => Number(item.coda) === coda);
          return autor ? this.nombreCompletoAutor(autor) : '';
        }).filter(Boolean)
      )];
    } else {
      this.autoresSeleccionados = String(registro['autores'] ?? '')
        .split('|')
        .map(autor => autor.trim())
        .filter(Boolean);
    }

    this.limpiarFormularioAutor();
    this.limpiarFormularioEditorial();
    this.formularioAutorAbierto = false;
    this.formularioEditorialAbierto = false;
    this.errorFormulario = '';
    this.modalAbierto = true;
  }

  /** Cierra el formulario y descarta la selección de edición. */
  cerrar(): void {
    if (this.guardando || this.agregandoAutor || this.agregandoEditorial) return;

    this.modalAbierto = false;
    this.editando = null;
    this.autoresSeleccionados = [];
    this.limpiarPdf();
    this.limpiarFormularioAutor();
    this.limpiarFormularioEditorial();
    this.formularioAutorAbierto = false;
    this.formularioEditorialAbierto = false;
    this.errorFormulario = '';
  }

  abrirFormularioAutor(): void {
    this.formularioAutorAbierto = true;
    this.formularioEditorialAbierto = false;
    this.limpiarFormularioEditorial();
    this.limpiarFormularioAutor();
  }

  cancelarNuevoAutor(): void {
    this.formularioAutorAbierto = false;
    this.limpiarFormularioAutor();
  }

  abrirFormularioEditorial(): void {
    this.formularioEditorialAbierto = true;
    this.formularioAutorAbierto = false;
    this.limpiarFormularioAutor();
    this.limpiarFormularioEditorial();
  }

  cancelarNuevaEditorial(): void {
    this.formularioEditorialAbierto = false;
    this.limpiarFormularioEditorial();
  }

  agregarEditorial(): void {
    if (this.agregandoEditorial || this.guardando || this.agregandoAutor) return;

    const nombre = this.editorialNueva.trim();
    this.errorEditorial = '';
    this.mensajeEditorial = '';

    if (!nombre) {
      this.errorEditorial = 'Ingresa el nombre de la editorial.';
      return;
    }

    if (nombre.length > 40) {
      this.errorEditorial = 'El nombre no puede superar 40 caracteres.';
      return;
    }

    const nombreNormalizado = this.normalizarEditorial(nombre);
    const existente = this.editorialesRegistradas.find(
      editorial => this.normalizarEditorial(editorial.nombre) === nombreNormalizado
    );
    if (existente) {
      if (existente.estado === 0) {
        this.errorEditorial = 'La editorial ya está registrada, pero dada de baja. Habilítala en Gestión de Editoriales.';
        return;
      }

      this.formulario['code'] = existente.code;
      this.formularioEditorialAbierto = false;
      this.limpiarFormularioEditorial();
      this.mensajeEditorial = 'La editorial ya estaba registrada y se agregó al texto.';
      return;
    }

    this.agregandoEditorial = true;
    this.http.post<Editorial>(this.editorialesApiUrl, { nombre }).subscribe({
      next: (editorial) => {
        this.agregandoEditorial = false;
        if (editorial && Number.isFinite(editorial.code)) {
          this.editorialesRegistradas = [
            ...this.editorialesRegistradas,
            editorial
          ];
          this.formulario['code'] = editorial.code;
          this.formularioEditorialAbierto = false;
          this.limpiarFormularioEditorial();
          this.mensajeEditorial = 'Editorial guardada y agregada al texto.';
        } else {
          this.cargarEditoriales(nombre);
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al registrar editorial desde Gestión de Textos:', err);
        this.errorEditorial = this.obtenerMensajeError(
          err,
          'No se pudo registrar la editorial en Gestión de Editoriales.'
        );
        this.agregandoEditorial = false;
      }
    });
  }

  agregarAutorExistente(coda: number | null): void {
    this.errorAutor = '';
    this.mensajeAutor = '';
    if (coda === null) return;

    const autor = this.autoresRegistrados.find(registro => registro.coda === Number(coda));
    if (!autor) {
      this.errorAutor = 'No se encontró el autor seleccionado.';
      this.autorSeleccionadoId = null;
      return;
    }

    if (autor.estado === 0) {
      this.errorAutor = 'El autor está dado de baja y no se puede asociar al texto.';
      this.autorSeleccionadoId = null;
      return;
    }

    const nombreCompleto = this.nombreCompletoAutor(autor);
    const nombreNormalizado = this.normalizarAutor(nombreCompleto);
    if (this.autoresSeleccionados.some(nombre => this.normalizarAutor(nombre) === nombreNormalizado)) {
      this.errorAutor = 'Este autor ya está agregado al texto.';
      this.autorSeleccionadoId = null;
      return;
    }

    this.autoresSeleccionados = [...this.autoresSeleccionados, nombreCompleto];
    this.autorSeleccionadoId = null;
    this.mensajeAutor = 'Autor agregado al texto.';
  }

  agregarAutor(): void {
    if (this.agregandoAutor || this.guardando) return;

    const nombre = this.autorNuevo.trim();
    const ap = this.autorApellidoPaterno.trim();
    const am = this.autorApellidoMaterno.trim();
    const genero = this.autorGenero;
    this.errorAutor = '';
    this.mensajeAutor = '';

    if (!nombre) {
      this.errorAutor = 'Ingresa el nombre del autor.';
      return;
    }

    if (!ap && !am) {
      this.errorAutor = 'Ingresa al menos un apellido del autor.';
      return;
    }

    if (genero !== 'M' && genero !== 'F') {
      this.errorAutor = 'Selecciona el género del autor.';
      return;
    }

    const nombreCompleto = `${ap} ${am} ${nombre}`.replace(/\s+/g, ' ').trim();
    const nombreNormalizado = this.normalizarAutor(nombreCompleto);
    if (this.autoresSeleccionados.some(autor => this.normalizarAutor(autor) === nombreNormalizado)) {
      this.errorAutor = 'Este autor ya está agregado al texto.';
      return;
    }

    this.agregandoAutor = true;
    this.http.post(this.autoresApiUrl, { nombre, ap, am, genero }).subscribe({
      next: () => {
        this.autoresSeleccionados = [...this.autoresSeleccionados, nombreCompleto];
        this.formularioAutorAbierto = false;
        this.limpiarFormularioAutor();
        this.mensajeAutor = 'Autor guardado en Gestión de Autores y agregado al texto.';
        this.agregandoAutor = false;
        this.cargarAutores();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al registrar autor desde Gestión de Textos:', err);
        this.errorAutor = this.obtenerMensajeError(
          err,
          'No se pudo registrar el autor en Gestión de Autores.'
        );
        this.agregandoAutor = false;
      }
    });
  }

  quitarAutor(autor: string): void {
    this.autoresSeleccionados = this.autoresSeleccionados.filter(nombre => nombre !== autor);
  }

  private limpiarFormularioAutor(): void {
    this.autorNuevo = '';
    this.autorApellidoPaterno = '';
    this.autorApellidoMaterno = '';
    this.autorGenero = '';
    this.errorAutor = '';
    this.mensajeAutor = '';
  }

  private limpiarFormularioEditorial(): void {
    this.editorialNueva = '';
    this.errorEditorial = '';
    this.mensajeEditorial = '';
  }

  private normalizarEditorial(nombre: string): string {
    return nombre
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLocaleLowerCase('es');
  }

  nombreCompletoAutor(autor: Autor): string {
    return `${autor.ap ?? ''} ${autor.am ?? ''} ${autor.nombre}`
      .replace(/\s+/g, ' ')
      .trim();
  }

  private normalizarAutor(nombre: string): string {
    return nombre
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLocaleLowerCase('es');
  }

  private resolverCodasSeleccionados(): number[] {
    const codas: number[] = [];
    for (const nombreSeleccionado of this.autoresSeleccionados) {
      const objetivo = this.normalizarAutor(nombreSeleccionado);
      const autor = this.autoresRegistrados.find(
        item => this.normalizarAutor(this.nombreCompletoAutor(item)) === objetivo
      );
      if (autor && Number.isInteger(Number(autor.coda)) && Number(autor.coda) > 0) {
        codas.push(Number(autor.coda));
      }
    }
    return [...new Set(codas)];
  }

  get tieneAutorAsignado(): boolean {
    return this.resolverCodasSeleccionados().length > 0;
  }

  /** Guarda un texto nuevo (POST /textos) o actualiza uno existente (PUT /textos/{codt}) y sincroniza TipoTex y Escriben. */
  async guardar(): Promise<void> {
    if (this.guardando || this.agregandoAutor || this.agregandoEditorial) return;

    if (this.formularioAutorAbierto || this.formularioEditorialAbierto) {
      this.errorFormulario = 'Guarda o cancela el formulario de alta antes de guardar el texto.';
      return;
    }

    if (!this.tieneAutorAsignado) {
      this.errorFormulario = 'Asigna al menos un autor al texto antes de guardar.';
      return;
    }

    if (!this.documentoDigitalValido) {
      this.errorFormulario = 'Carga el archivo PDF del texto digital antes de guardar.';
      return;
    }

    this.errorFormulario = '';
    this.guardando = true;

    const siguienteCodt =
      this.registros.reduce(
        (max, item) => Math.max(max, Number(item[this.clavePrimaria]) || 0),
        0
      ) + 1;

    const codtCalculado = this.editando
      ? Number(this.editando[this.clavePrimaria])
      : (Number(this.formulario[this.clavePrimaria]) || siguienteCodt);

    const codtipoSeleccionado = Number(this.formulario['codtipo']);
    const tieneTipoValido = Number.isInteger(codtipoSeleccionado) && codtipoSeleccionado > 0;

    let documValor: string | null = null;
    if (this.tipoRequierePdf) {
      if (this.archivoPdf) {
        const formData = new FormData();
        formData.append('file', this.archivoPdf);

        const subida = await firstValueFrom(
          this.http.post<{ docum?: string; archivo?: string }>(
            `${this.tipoTexApiUrl}/upload`,
            formData
          )
        );
        documValor = (subida?.docum ?? subida?.archivo ?? this.archivoPdf.name).trim() || null;
      } else {
        documValor = this.nombreDocumentoPdf.trim() || null;
      }
    }

    const codasNuevos = this.resolverCodasSeleccionados();

    const data: Registro = {
      ...this.formulario,
      [this.clavePrimaria]: codtCalculado,
      autores: this.autoresSeleccionados.join('|'),
      estado: this.editando ? Number(this.editando['estado'] ?? 1) : 1
    };

    try {
      let codtFinal = codtCalculado;

      if (this.editando) {
        const actualizado = await firstValueFrom(
          this.http.put<Registro>(`${this.apiUrl}/${codtCalculado}`, data)
        );
        codtFinal = Number(actualizado?.[this.clavePrimaria] ?? codtCalculado);

        const vinculoAnterior = this.tipoTexRegistrados.find(
          item => item.id && Number(item.id.codt) === codtFinal
        );
        const coditipoAnterior = vinculoAnterior?.id?.coditipo ?? vinculoAnterior?.id?.codtipo;

        if (tieneTipoValido) {
          if (coditipoAnterior !== undefined && coditipoAnterior !== codtipoSeleccionado) {
            await firstValueFrom(
              this.http.delete<void>(`${this.tipoTexApiUrl}/${codtFinal}/${coditipoAnterior}`)
            );
            const payloadTipoTex: TipoTex = {
              id: { codt: codtFinal, coditipo: codtipoSeleccionado, codtipo: codtipoSeleccionado },
              docum: documValor
            };
            await firstValueFrom(this.http.post<TipoTex>(this.tipoTexApiUrl, payloadTipoTex));
          } else if (coditipoAnterior === codtipoSeleccionado) {
            const payloadTipoTex: TipoTex = {
              id: { codt: codtFinal, coditipo: codtipoSeleccionado, codtipo: codtipoSeleccionado },
              docum: documValor
            };
            await firstValueFrom(
              this.http.put<TipoTex>(`${this.tipoTexApiUrl}/${codtFinal}/${codtipoSeleccionado}`, payloadTipoTex)
            );
          } else {
            const payloadTipoTex: TipoTex = {
              id: { codt: codtFinal, coditipo: codtipoSeleccionado, codtipo: codtipoSeleccionado },
              docum: documValor
            };
            await firstValueFrom(this.http.post<TipoTex>(this.tipoTexApiUrl, payloadTipoTex));
          }
        } else if (coditipoAnterior !== undefined) {
          await firstValueFrom(
            this.http.delete<void>(`${this.tipoTexApiUrl}/${codtFinal}/${coditipoAnterior}`)
          );
        }

        const codasAnteriores = this.escribenRegistrados
          .filter(item => item.id && Number(item.id.codt) === codtFinal)
          .map(item => Number(item.id.coda));

        const codasAEliminar = codasAnteriores.filter(coda => !codasNuevos.includes(coda));
        const codasAAgregar = codasNuevos.filter(coda => !codasAnteriores.includes(coda));

        for (const coda of codasAEliminar) {
          await firstValueFrom(
            this.http.delete<void>(`${this.escribenApiUrl}/${coda}/${codtFinal}`)
          );
        }

        for (const coda of codasAAgregar) {
          const payloadEscriben: Escriben = {
            id: { coda, codt: codtFinal }
          };
          await firstValueFrom(this.http.post<Escriben>(this.escribenApiUrl, payloadEscriben));
        }
      } else {
        const creado = await firstValueFrom(this.http.post<Registro>(this.apiUrl, data));
        codtFinal = Number(creado?.[this.clavePrimaria] ?? codtCalculado);

        if (tieneTipoValido) {
          const payloadTipoTex: TipoTex = {
            id: { codt: codtFinal, coditipo: codtipoSeleccionado, codtipo: codtipoSeleccionado },
            docum: documValor
          };
          await firstValueFrom(this.http.post<TipoTex>(this.tipoTexApiUrl, payloadTipoTex));
        }

        for (const coda of codasNuevos) {
          const payloadEscriben: Escriben = {
            id: { coda, codt: codtFinal }
          };
          await firstValueFrom(this.http.post<Escriben>(this.escribenApiUrl, payloadEscriben));
        }
      }

      this.guardando = false;
      this.successNotification.show();
      this.cerrar();
      await Promise.all([
        firstValueFrom(this.http.get<Registro[]>(this.apiUrl)).then(d => {
          this.registros = (d ?? []).map((item): Registro => ({
            ...(item as Registro),
            estado: Number((item as Registro)['estado'] ?? 1)
          }));
        }),
        firstValueFrom(this.http.get<TipoTex[]>(this.tipoTexApiUrl)).then(v => { this.tipoTexRegistrados = v ?? []; }),
        firstValueFrom(this.http.get<Escriben[]>(this.escribenApiUrl)).then(e => { this.escribenRegistrados = e ?? []; })
      ]);
    } catch (err) {
      console.error('Error al guardar o actualizar texto:', err);
      this.errorFormulario = this.obtenerMensajeError(
        err as HttpErrorResponse,
        this.editando ? 'No se pudo actualizar el texto.' : 'No se pudo registrar el texto.'
      );
      this.guardando = false;
    }
  }

  private obtenerMensajeError(
    error: HttpErrorResponse,
    mensajeAlternativo: string
  ): string {
    if (!error) return mensajeAlternativo;
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor.';
    }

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

    if (error.status === 401) {
      return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
    }

    if (error.status === 403) {
      return 'No tienes permisos para realizar esta operación.';
    }

    return mensajeAlternativo;
  }

  /** Registra la baja o habilitación que el usuario quiere confirmar. */
  pedirCambio(tipo: 'baja' | 'habilitar', registro: Registro): void {
    this.errorConfirmacion = '';
    this.confirmacion = { tipo, registro };
  }

  cerrarConfirmacion(): void {
    this.confirmacion = null;
    this.errorConfirmacion = '';
  }

  /** Aplica la baja lógica (DELETE /textos/{codt} -> estado 0) o habilita el texto (PUT /textos/{codt} -> estado 1). */
  confirmarCambio(): void {
    if (!this.confirmacion) return;
    const { registro, tipo } = this.confirmacion;
    const id = registro[this.clavePrimaria];
    this.errorGeneral = '';
    this.errorConfirmacion = '';

    if (tipo === 'baja') {
      this.http.delete<void>(`${this.apiUrl}/${id}`).subscribe({
        next: () => {
          this.registros = this.registros.map(r => r === registro ? { ...r, estado: 0 } : r);
          this.successNotification.show();
          this.cerrarConfirmacion();
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error al dar de baja el texto:', err);
          this.errorConfirmacion = this.obtenerMensajeError(
            err,
            'No se pudo dar de baja el texto.'
          );
        }
      });
    } else {
      const actualizadoPayload: Registro = { ...registro, estado: 1 };
      this.http.put<Registro>(`${this.apiUrl}/${id}`, actualizadoPayload).subscribe({
        next: (actualizado) => {
          const estadoFinal = Number(actualizado?.['estado'] ?? 1);
          this.registros = this.registros.map(r =>
            r === registro ? { ...(actualizado ?? actualizadoPayload), estado: estadoFinal } : r
          );
          this.successNotification.show();
          this.cerrarConfirmacion();
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error al habilitar el texto:', err);
          this.errorConfirmacion = this.obtenerMensajeError(
            err,
            'No se pudo habilitar el texto.'
          );
        }
      });
    }
  }

  async imprimir(registro: Registro): Promise<void> {
    this.errorImpresion = '';
    const erroresCarga: string[] = [];

    try {
      this.escribenRegistrados =
        await firstValueFrom(this.http.get<Escriben[]>(this.escribenApiUrl)) ?? [];
    } catch (err) {
      console.error('Error al actualizar los vínculos autor-texto antes de imprimir:', err);
      erroresCarga.push(
        `GET /escriben: ${this.obtenerMensajeError(err as HttpErrorResponse, 'no se pudieron cargar los vínculos')}`
      );
    }

    try {
      this.autoresRegistrados =
        await firstValueFrom(this.http.get<Autor[]>(this.autoresApiUrl)) ?? [];
    } catch (err) {
      console.error('Error al actualizar el catálogo de autores antes de imprimir:', err);
      erroresCarga.push(
        `GET /autores: ${this.obtenerMensajeError(err as HttpErrorResponse, 'no se pudo cargar el catálogo')}`
      );
    }

    if (erroresCarga.length) {
      this.errorImpresion = `No se pudieron actualizar los autores para imprimir: ${erroresCarga.join(' | ')}`;
    } else if (!this.autoresDeTexto(registro)) {
      this.errorImpresion = 'Este texto no tiene un autor asociado en la información devuelta por la API.';
    }

    this.textoParaImprimir = registro;
    window.addEventListener('afterprint', () => {
      this.textoParaImprimir = null;
    }, { once: true });
    setTimeout(() => window.print(), 150);
  }
}