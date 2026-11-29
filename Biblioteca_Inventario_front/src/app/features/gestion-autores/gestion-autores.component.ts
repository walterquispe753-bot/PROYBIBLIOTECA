import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, OnInit, Inject, PLATFORM_ID, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { SuccessNotificationService } from '../../core/services/success-notification.service';

type EstadoFiltro = 'activos' | 'bajas' | 'todos';
type Registro = { [campo: string]: string | number };

interface AutorBackend {
  // Código principal del autor o área.
  coda: number;
  // Nombre del registro.
  nombre: string;
  // Apellido paterno del autor.
  ap: string | null;
  // Apellido materno del autor.
  am: string | null;
  // Género del autor.
  genero: string | null;
  // Estado numérico del registro: activo o dado de baja.
  estado: number;
}

@Component({
  selector: 'app-gestion-autores',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-autores.component.html',
  styleUrl: './gestion-autores.component.css'
})
export class GestionAutoresComponent implements OnInit {
  private readonly successNotification = inject(SuccessNotificationService);

  // Dirección del recurso de la API para esta pantalla.
  private apiUrl = `${environment.apiUrl}/autores`;

  // Autores recibidos y adaptados para la pantalla.
  registros: Registro[] = [];
  // Texto escrito antes de aplicar la búsqueda.
  textoBusqueda = '';
  // Texto de búsqueda actualmente aplicado.
  busqueda = '';
  // Aviso sobre problemas al preparar la impresión.
  printError = '';
  // Estado seleccionado para filtrar autores.
  filtro: EstadoFiltro = 'activos';
  // Página actual de resultados.
  pagina = 1;
  // Número de autores mostrados por página.
  readonly porPagina = 15;

  // Indica si el formulario de autor está abierto.
  modalAbierto = false;

  // Operación de autor pendiente, con los datos y registro original cuando corresponde.
  confirmacion: {
    tipo: 'baja' | 'habilitar' | 'guardar';
    registro: Registro;
    original?: Registro;
  } | null = null;

  // Registro de autor que se está editando, o null al crear.
  editando: Registro | null = null;

  // Valores actuales del formulario del autor.
  formulario: Registro = {
    nombre: '',
    ap: '',
    am: '',
    genero: ''
  };

  // Campo que identifica de forma única al autor.
  readonly clavePrimaria = 'coda';

  // Mensaje de validación del formulario.
  formError = '';
  // Indica si se están cargando registros.
  loading = false;
  // Indica si hay una operación de escritura en curso.
  saving = false;
  // Mensaje de error general mostrado al usuario.
  errorMessage = '';
  // Mensaje de confirmación de una operación exitosa.
  successMessage = '';

  /** Inyecta el cliente HTTP y la plataforma para consultar autores y controlar la impresión en navegador. */
  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  /** Carga los autores al iniciar el componente. */
  ngOnInit(): void {
    this.cargarAutores();
  }

  // CARGAR AUTORES DESDE POSTGRESQL

  /** Obtiene autores del servidor, adapta sus campos y actualiza la lista y el estado de carga. */
  private cargarAutores(): void {

    this.loading = true;
    this.errorMessage = '';

    this.http.get<AutorBackend[]>(this.apiUrl).subscribe({

      next: (response) => {

        this.registros = response.map(autor => ({
          coda: autor.coda,
          nombre: autor.nombre,
          ap: autor.ap ?? '',
          am: autor.am ?? '',
          genero: autor.genero ?? '',
          estado: autor.estado
        }));

        this.pagina = Math.min(
          this.pagina,
          this.totalPaginas
        );

        this.loading = false;
      },

      error: (error: HttpErrorResponse) => {

        console.error('Error al cargar autores:', error);

        this.errorMessage =
          this.obtenerMensajeError(
            error,
            'No se pudieron cargar los autores.'
          );

        this.loading = false;
      }
    });
  }

  // FILTROS Y BUSQUEDA

  /** Devuelve autores que coinciden con la búsqueda normalizada y el filtro de estado. */
  /** Filtra los autores por nombre y estado. */
  get filtrados(): Registro[] {

    // Elemento de definición que muestra la etiqueta de un dato.
    const termino = this.normalizar(
      this.busqueda.trim()
    );

    return this.registros.filter(r => {

      // Nombre completo normalizado que se compara con la búsqueda.
      const nombreCompleto = this.normalizar(
        `${r['nombre'] ?? ''} ${r['ap'] ?? ''} ${r['am'] ?? ''}`
      );

      // Indica si el nombre del autor incluye el término buscado.
      const coincide = nombreCompleto.includes(termino);

      // Estado actual del registro, convertido a número para filtrar.
      const estado = Number(r['estado'] ?? 1);

      return coincide && (
        this.filtro === 'todos' ||
        (this.filtro === 'activos'
          ? estado === 1
          : estado === 0)
      );
    });
  }

  // PAGINACION

  /** Calcula el total de páginas de los autores filtrados. */
  /** Calcula el total de páginas de los autores filtrados. */
  get totalPaginas(): number {
    return Math.max(
      1,
      Math.ceil(this.filtrados.length / this.porPagina)
    );
  }

  /** Genera el bloque de hasta cinco páginas alrededor de la página actual. */
  /** Devuelve el bloque de páginas que incluye la página actual. */
  get paginas(): number[] {

    // Primer número de página del bloque actual.
    const primera =
      Math.floor((this.pagina - 1) / 5) * 5 + 1;

    // Cantidad de páginas que se mostrarán en el bloque.
    const cantidad = Math.min(
      5,
      this.totalPaginas - primera + 1
    );

    return Array.from(
      { length: cantidad },
      (_, index) => primera + index
    );
  }

  /** Devuelve los autores que corresponden a la página seleccionada. */
  /** Devuelve los autores de la página actual. */
  get paginaActual(): Registro[] {

    // índice inicial de autores para la página actual.
    const inicio =
      (this.pagina - 1) * this.porPagina;

    return this.filtrados.slice(
      inicio,
      inicio + this.porPagina
    );
  }

  /** Calcula la posición del primer autor de la página actual. */
  /** Calcula la posición del primer autor de la página actual. */
  get primerRegistro(): number {

    return this.filtrados.length
      ? (this.pagina - 1) * this.porPagina + 1
      : 0;
  }

  /** Calcula la posición del último autor de la página actual. */
  /** Calcula la posición del último autor de la página actual. */
  get ultimoRegistro(): number {

    return Math.min(
      this.pagina * this.porPagina,
      this.filtrados.length
    );
  }

  /** Reinicia la paginación para mostrar resultados desde la primera página. */
  aplicarFiltro(): void {
    this.pagina = 1;
  }

  /** Aplica el texto ingresado y reinicia la página; event es el envío del formulario. */
  ejecutarBusqueda(event: Event): void {

    event.preventDefault();

    this.busqueda = this.textoBusqueda.trim();
    this.aplicarFiltro();
  }

  /** Actualiza el filtro de estado y vuelve a la primera página; filtro indica la selección. */
  cambiarFiltro(filtro: EstadoFiltro): void {

    this.filtro = filtro;
    this.aplicarFiltro();
  }

  /** Cambia a la página solicitada dentro del rango válido; pagina es el número deseado. */
  cambiarPagina(pagina: number): void {

    this.pagina = Math.min(
      Math.max(pagina, 1),
      this.totalPaginas
    );
  }

  // NUEVO AUTOR

  /** Inicializa y abre el formulario vacío para registrar un autor. */
  nueva(): void {

    if (this.saving) return;

    this.editando = null;

    this.formulario = {
      nombre: '',
      ap: '',
      am: '',
      genero: ''
    };

    this.formError = '';
    this.errorMessage = '';
    this.modalAbierto = true;
  }

  // EDITAR AUTOR

  /** Carga registro en el formulario para modificar el autor seleccionado. */
  editar(registro: Registro): void {

    if (this.saving) return;

    this.editando = registro;
    this.formulario = { ...registro };

    this.formError = '';
    this.errorMessage = '';
    this.modalAbierto = true;
  }

  /** Cierra el formulario y limpia la selección de edición si no se está guardando. */
  cerrar(): void {

    if (this.saving) return;

    this.modalAbierto = false;
    this.editando = null;
    this.formError = '';
  }

  // VALIDAR FORMULARIO

  /** Valida los campos del formulario y prepara los datos y la confirmación para crear o editar. */
  guardar(): void {

    if (this.saving) return;

    // Nombre ya recortado y validado para guardar.
    const nombre = String(
      this.formulario['nombre'] ?? ''
    ).trim();

    // Apellido paterno recortado del formulario.
    const ap = String(
      this.formulario['ap'] ?? ''
    ).trim();

    // Apellido materno recortado del formulario.
    const am = String(
      this.formulario['am'] ?? ''
    ).trim();

    // Género normalizado para validar y guardar.
    const genero = String(
      this.formulario['genero'] ?? ''
    ).trim().toUpperCase();

    if (!nombre) {
      this.formError = 'Ingresa el nombre del autor.';
      return;
    }

    if (!ap && !am) {
      this.formError = 'Ingresa al menos un apellido: paterno o materno.';
      return;
    }

    if (nombre.length > 60) {
      this.formError =
        'El nombre no puede superar 60 caracteres.';
      return;
    }

    if (ap.length > 40 || am.length > 40) {
      this.formError =
        'Los apellidos no pueden superar 40 caracteres.';
      return;
    }

    if (!genero) {
      this.formError = 'Agregue el sexo del autor.';
      return;
    }

    if (genero !== 'M' && genero !== 'F') {
      this.formError =
        'Selecciona un género válido.';
      return;
    }

    // Registro validado que se usará en la operación.
    const data: Registro = {
      ...this.formulario,
      nombre,
      ap,
      am,
      genero,
      estado: this.editando
        ? Number(this.editando['estado'])
        : 1
    };

    this.formError = '';
    this.errorMessage = '';

    if (this.editando) {

      this.confirmacion = {
        tipo: 'guardar',
        registro: data,
        original: this.editando
      };

    } else {

      this.confirmacion = {
        tipo: 'guardar',
        registro: data
      };
    }
  }

  // SOLICITAR CAMBIO DE ESTADO

  /** Solicita confirmar el cambio de estado de registro; tipo indica baja o habilitación. */
  pedirCambio(
    tipo: 'baja' | 'habilitar',
    registro: Registro
  ): void {

    if (this.saving) return;

    this.confirmacion = { tipo, registro };
    this.errorMessage = '';
  }

  // CONFIRMAR OPERACIONES

  /** Ejecuta la creación, edición, baja o habilitación solicitada y gestiona la respuesta del servidor. */
  confirmarCambio(): void {

    if (!this.confirmacion || this.saving) return;

    // Datos de la operación pendiente: registro seleccionado, tipo de acción y versión original al editar.
    const { registro, tipo, original } =
      this.confirmacion;

    this.errorMessage = '';
    this.successMessage = '';

    // REGISTRAR O MODIFICAR

    if (tipo === 'guardar') {

      // Objeto con los campos que se enviarán al servidor.
      const datos = {
        nombre: String(registro['nombre'] ?? ''),
        ap: String(registro['ap'] ?? ''),
        am: String(registro['am'] ?? ''),
        genero: String(registro['genero'] ?? '')
      };

      this.saving = true;

      if (original) {

        // Código de autor extraído para construir la solicitud.
        const coda = Number(original[this.clavePrimaria]);

        // PUT /autores/{coda}

        this.http.put<AutorBackend>(
          `${this.apiUrl}/${coda}`,
          datos
        ).subscribe({

          next: () => {

            this.successNotification.show();

            this.saving = false;
            this.confirmacion = null;
            this.cerrar();
            this.cargarAutores();
          },

          error: (error: HttpErrorResponse) => {

            console.error(
              'Error al modificar autor:',
              error
            );

            this.formError =
              this.obtenerMensajeError(
                error,
                'No se pudo modificar el autor.'
              );

            this.saving = false;
            this.confirmacion = null;
          }
        });

      } else {

        // POST /autores

        this.http.post<AutorBackend>(
          this.apiUrl,
          datos
        ).subscribe({

          next: () => {

            this.successMessage =
              'Autor registrado correctamente.';

            this.saving = false;
            this.confirmacion = null;
            this.cerrar();
            this.cargarAutores();
          },

          error: (error: HttpErrorResponse) => {

            console.error(
              'Error al registrar autor:',
              error
            );

            this.formError =
              this.obtenerMensajeError(
                error,
                'No se pudo registrar el autor.'
              );

            this.saving = false;
            this.confirmacion = null;
          }
        });
      }

      return;
    }

    // INHABILITAR O HABILITAR AUTOR

    // Código de autor extraído para construir la solicitud.
    const coda = Number(registro[this.clavePrimaria]);

    if (!Number.isFinite(coda) || coda <= 0) {
      this.errorMessage = 'Código de autor inválido.';
      return;
    }

    this.saving = true;

    // URL que corresponde a la acción de estado solicitada.
    const endpoint = tipo === 'baja'
      ? `${this.apiUrl}/${coda}/eliminar`
      : `${this.apiUrl}/${coda}/habilitar`;

    // PUT /autores/{coda}/eliminar
    // PUT /autores/{coda}/habilitar

    this.http.put<void>(endpoint, {}).subscribe({

      next: () => {

        this.successNotification.show();

        this.saving = false;
        this.confirmacion = null;

        this.cargarAutores();
      },

      error: (error: HttpErrorResponse) => {

        console.error(
          'Error al cambiar estado del autor:',
          error
        );

        this.errorMessage =
          this.obtenerMensajeError(
            error,
            'No se pudo cambiar el estado del autor.'
          );

        this.saving = false;
        this.confirmacion = null;
      }
    });
  }

  // OBTENER MENSAJE DE ERROR

  /** Traduce estados HTTP frecuentes a mensajes claros y usa mensaje del backend como alternativa. */
  private obtenerMensajeError(
    error: HttpErrorResponse,
    mensaje: string
  ): string {

    if (error.status === 401) {
      return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
    }

    if (error.status === 403) {
      return 'No tienes permisos para realizar esta operación.';
    }

    if (error.status === 0) {
      return 'No se pudo conectar con Spring Boot.';
    }

    return typeof error.error?.message === 'string'
      ? error.error.message
      : mensaje;
  }

  // IMPRESION DE FICHA DEL AUTOR

  /** Construye e imprime la ficha de registro solo en navegador, informando si se bloquea la ventana. */
  imprimir(registro: Registro): void {

    this.printError = '';

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    // Ventana emergente donde se construye e imprime la ficha.
    const ventana = window.open(
      '',
      '_blank',
      'width=720,height=520'
    );

    if (!ventana) {

      this.printError =
        'El navegador bloqueó la ventana de impresión. ' +
        'Permite las ventanas emergentes e inténtalo de nuevo.';

      return;
    }

    // Documento de la ventana de impresión que se está construyendo.
    const documento = ventana.document;
    documento.title = 'Ficha del autor';

    // Hoja de estilos de la ficha impresa.
    const estilo = documento.createElement('style');

    estilo.textContent =
      'body{font:16px Arial,sans-serif;margin:40px;color:#222}' +
      'h1{font-size:22px;border-bottom:1px solid #aaa;padding-bottom:12px}' +
      'dl{display:grid;grid-template-columns:180px 1fr;gap:10px}' +
      'dt{font-weight:bold}dd{margin:0}';

    documento.head.append(estilo);

    // Encabezado de la ficha impresa.
    const titulo = documento.createElement('h1');
    titulo.textContent = 'Ficha del autor';

    documento.body.replaceChildren(titulo);

    // Objeto con los campos que se enviarán al servidor.
    const datos = documento.createElement('dl');

    // Etiquetas y valores que se incluirán en la ficha.
    const campos: Array<[string, string]> = [
      [
        'Apellidos y nombres',
        `${registro['ap'] ?? ''} ${registro['am'] ?? ''} ${registro['nombre'] ?? ''}`.trim()
      ],
      [
        'Género',
        registro['genero'] === 'M'
          ? 'Masculino'
          : registro['genero'] === 'F'
            ? 'Femenino'
            : 'No especificado'
      ],
      [
        'Estado',
        Number(registro['estado'] ?? 1) === 0
          ? 'Dado de baja'
          : 'Activo'
      ]
    ];

    // Cada par contiene la etiqueta y el valor que se imprimen en la ficha.
    for (const [etiqueta, valor] of campos) {

      // Elemento de definición que muestra la etiqueta de un dato.
      const termino = documento.createElement('dt');
      termino.textContent = etiqueta;

      // Elemento de definición que muestra el valor correspondiente.
      const descripcion = documento.createElement('dd');
      descripcion.textContent = valor;

      datos.append(termino, descripcion);
    }

    documento.body.append(datos);

    ventana.addEventListener(
      'afterprint',
      () => ventana.close(),
      { once: true }
    );

    ventana.focus();
    ventana.print();
  }

  // NORMALIZAR TEXTO

  /** Quita diacríticos y convierte valor a minúsculas para filtrar y comparar texto. */
  private normalizar(valor: string): string {

    return valor
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('es');
  }
}