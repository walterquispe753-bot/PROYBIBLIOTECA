import { Component, OnInit, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { SuccessNotificationService } from '../../core/services/success-notification.service';

type StatusFilter = 'activos' | 'bajas' | 'todos';
type ConfirmationAction = 'save' | 'delete' | 'enable';

interface MaterialType {
  // Identificador del registro en la interfaz.
  id: number;
  // Nombre del registro.
  nombre: string;
  // Indica si el tipo permite material en formato digital.
  documentoDigital: boolean;
  // Indica si el tipo está habilitado.
  activo: boolean;
}

interface TipoBackend {
  // Identificador del tipo en el servidor.
  codtipo: number;
  // Nombre del registro.
  nombre: string;
  // Estado numérico del registro: activo o dado de baja.
  estado: number;
  // Indicador del servidor para material digital.
  sw: number;
}

@Component({
  selector: 'app-gestion-tipos',
  standalone: true,
  imports: [],
  templateUrl: './gestion-tipos.component.html',
  styleUrl: './gestion-tipos.css'
})
export class GestionTiposComponent implements OnInit {
  private readonly successNotification = inject(SuccessNotificationService);

  // Dirección del recurso de la API para esta pantalla.
  private apiUrl = `${environment.apiUrl}/tipos`;

  // Lista de tipos de material cargados desde el servidor.
  protected types: MaterialType[] = [];
  // Texto escrito antes de aplicar la búsqueda.
  protected searchInput = '';
  // Texto de búsqueda actualmente aplicado.
  protected searchTerm = '';
  // Estado seleccionado para filtrar los registros.
  protected statusFilter: StatusFilter = 'activos';
  // Página actual de resultados.
  protected page = 1;
  // Cantidad de registros mostrados en cada página.
  protected readonly pageSize = 10;

  // Indica si el formulario de edición está abierto.
  protected editorOpen = false;
  // Identificador del tipo que se edita, o null al crear.
  protected editingTypeId: number | null = null;
  // Nombre introducido en el formulario.
  protected draftName = '';
  // Indica si el tipo permite material digital.
  protected draftDigitalDocument = false;
  // Mensaje de validación del formulario.
  protected formError = '';

  // Operación que espera confirmación.
  protected confirmationAction: ConfirmationAction | null = null;
  // Tipo seleccionado para la operación pendiente.
  protected confirmationType: MaterialType | null = null;
  // Nombre y opción digital validados pendientes de guardar.
  protected pendingType:
    Pick<MaterialType, 'nombre' | 'documentoDigital'> | null = null;

  // Indica si se están cargando registros.
  protected loading = false;
  // Indica si hay una operación de escritura en curso.
  protected saving = false;
  // Mensaje de error general mostrado al usuario.
  protected errorMessage = '';
  // Mensaje de confirmación de una operación exitosa.
  protected successMessage = '';

  /** Inyecta HttpClient para consultar y modificar los tipos en el servidor. */
  constructor(private http: HttpClient) {}

  /** Carga los tipos de material al iniciar el componente. */
  ngOnInit(): void {
    this.loadTypes();
  }

  // OBTENER TIPOS DESDE SPRING BOOT

  /** Obtiene los tipos, adapta el formato del servidor y actualiza la paginación y los errores. */
  private loadTypes(): void {

    this.loading = true;
    this.errorMessage = '';

    this.http.get<TipoBackend[]>(this.apiUrl).subscribe({

      next: (response) => {

        this.types = response.map(type => ({
          id: type.codtipo,
          nombre: type.nombre,
          documentoDigital: type.sw === 1,
          activo: type.estado === 1
        }));

        this.page = Math.min(this.page, this.totalPages);
        this.loading = false;
      },

      error: (error: HttpErrorResponse) => {

        console.error('Error al cargar tipos:', error);

        this.errorMessage = this.obtenerMensajeError(
          error,
          'No se pudieron cargar los tipos.'
        );

        this.loading = false;
      }
    });
  }

  // FILTRAR TIPOS

  /** Filtra los tipos por nombre normalizado y estado. */
  protected get filteredTypes(): MaterialType[] {

    // Texto de búsqueda normalizado para comparar sin diferencias de acentos o mayúsculas.
    const query = this.normalize(this.searchTerm.trim());

    return this.types.filter(type => {

      // Indica si el nombre coincide con el texto de búsqueda.
      const matchesName =
        !query || this.normalize(type.nombre).includes(query);

      // Indica si el estado coincide con el filtro seleccionado.
      const matchesStatus =
        this.statusFilter === 'todos' ||
        (this.statusFilter === 'activos'
          ? type.activo
          : !type.activo);

      return matchesName && matchesStatus;
    });
  }

  // PAGINACION

  /** Devuelve los tipos de la página actual. */
  protected get visibleTypes(): MaterialType[] {

    // índice inicial del tramo correspondiente a la página actual.
    const start = (this.page - 1) * this.pageSize;

    return this.filteredTypes.slice(
      start,
      start + this.pageSize
    );
  }

  /** Calcula el total de páginas para los resultados actuales. */
  protected get totalPages(): number {

    return Math.max(
      1,
      Math.ceil(this.filteredTypes.length / this.pageSize)
    );
  }

  /** Genera los números de página disponibles. */
  protected get pageNumbers(): number[] {

    return Array.from(
      { length: this.totalPages },
      (_, index) => index + 1
    );
  }

  /** Calcula la posición del primer registro de la página actual. */
  protected get firstItem(): number {

    return this.filteredTypes.length
      ? (this.page - 1) * this.pageSize + 1
      : 0;
  }

  /** Calcula la posición del último registro de la página actual. */
  protected get lastItem(): number {

    return Math.min(
      this.page * this.pageSize,
      this.filteredTypes.length
    );
  }

  // ABRIR FORMULARIO DE NUEVO TIPO

  /** Prepara el formulario vacío para registrar un tipo. */
  protected openNewType(): void {

    if (this.saving) return;

    this.editingTypeId = null;
    this.draftName = '';
    this.draftDigitalDocument = false;
    this.formError = '';
    this.errorMessage = '';
    this.editorOpen = true;
  }

  // EDITAR TIPO

  /** Carga los datos de type en el formulario para modificarlo. */
  protected editType(type: MaterialType): void {

    if (this.saving) return;

    this.editingTypeId = type.id;
    this.draftName = type.nombre;
    this.draftDigitalDocument = type.documentoDigital;
    this.formError = '';
    this.errorMessage = '';
    this.editorOpen = true;
  }

  // VALIDAR Y SOLICITAR CONFIRMACION

  /** Valida el borrador y prepara la confirmación para guardar; event es el envío del formulario. */
  protected saveType(event: Event): void {

    event.preventDefault();

    if (this.saving) return;

    // Nombre ya recortado y validado para guardar.
    const nombre = this.draftName.trim();

    if (!nombre) {
      this.formError = 'Ingresa el nombre del tipo.';
      return;
    }

    if (nombre.length > 40) {
      this.formError =
        'El nombre no puede superar 40 caracteres.';
      return;
    }

    this.formError = '';

    this.pendingType = {
      nombre,
      documentoDigital: this.draftDigitalDocument
    };

    this.confirmationType = null;
    this.confirmationAction = 'save';
  }

  // BUSCAR POR NOMBRE

  /** Actualiza el texto de búsqueda desde el control; event contiene el valor ingresado. */
  protected onSearchInput(event: Event): void {
    this.searchInput =
      (event.target as HTMLInputElement).value;
  }

  /** Aplica el texto ingresado y reinicia la paginación; event es el evento del formulario. */
  protected applySearch(event: Event): void {

    event.preventDefault();

    this.searchTerm = this.searchInput.trim();
    this.page = 1;
  }

  // FILTROS

  /** Actualiza el filtro de estado y vuelve a la primera página; filter indica la selección. */
  protected setStatusFilter(filter: StatusFilter): void {

    this.statusFilter = filter;
    this.page = 1;
  }

  // CAMBIAR PAGINA

  /** Establece la página solicitada dentro del rango disponible; page es el número deseado. */
  protected setPage(page: number): void {

    this.page = Math.min(
      Math.max(page, 1),
      this.totalPages
    );
  }

  // SOLICITAR BAJA O HABILITACION

  /** Solicita confirmar la baja o habilitación de type; action define la operación. */
  protected requestAction(
    type: MaterialType,
    action: 'delete' | 'enable'
  ): void {

    if (this.saving) return;

    this.confirmationType = type;
    this.confirmationAction = action;
    this.errorMessage = '';
  }

  // CONFIRMAR OPERACIONES

  /** Ejecuta la operación confirmada de creación, edición, baja o habilitación. */
  protected confirmAction(): void {

    if (this.saving) return;

    // Acción confirmada que determina la operación que se ejecutará.
    const action = this.confirmationAction;

    if (!action) return;

    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';

    // REGISTRAR O MODIFICAR

    if (action === 'save') {

      // Datos validados pendientes de guardar.
      const pending = this.pendingType;

      if (!pending) {
        this.saving = false;
        return;
      }

      // Objeto con los campos que se enviarán al servidor.
      const datos = {
        nombre: pending.nombre,
        sw: pending.documentoDigital ? 1 : 0
      };

      if (this.editingTypeId === null) {

        // POST /tipos

        this.http.post<TipoBackend>(
          this.apiUrl,
          datos
        ).subscribe({

          next: () => {

            this.successMessage =
              'Tipo registrado correctamente.';

            this.saving = false;
            this.closeConfirmation();
            this.closeEditor();
            this.loadTypes();
          },

          error: (error: HttpErrorResponse) => {

            console.error(
              'Error al registrar tipo:',
              error
            );

            this.formError = this.obtenerMensajeError(
              error,
              'No se pudo registrar el tipo.'
            );

            this.saving = false;
            this.closeConfirmation();
          }
        });

      } else {

        // PUT /tipos/{coditipo}

        this.http.put<TipoBackend>(
          `${this.apiUrl}/${this.editingTypeId}`,
          datos
        ).subscribe({

          next: () => {

            this.successNotification.show();

            this.saving = false;
            this.closeConfirmation();
            this.closeEditor();
            this.loadTypes();
          },

          error: (error: HttpErrorResponse) => {

            console.error(
              'Error al modificar tipo:',
              error
            );

            this.formError = this.obtenerMensajeError(
              error,
              'No se pudo modificar el tipo.'
            );

            this.saving = false;
            this.closeConfirmation();
          }
        });
      }

      return;
    }

    // VERIFICAR TIPO SELECCIONADO

    const type = this.confirmationType;

    if (!type) {
      this.saving = false;
      return;
    }

    // INHABILITAR TIPO

    if (action === 'delete') {

      // PUT /tipos/{coditipo}/eliminar

      this.http.put<void>(
        `${this.apiUrl}/${type.id}/eliminar`,
        {}
      ).subscribe({

        next: () => {

          this.successNotification.show();

          this.saving = false;
          this.closeConfirmation();
          this.loadTypes();
        },

        error: (error: HttpErrorResponse) => {

          console.error(
            'Error al inhabilitar tipo:',
            error
          );

          this.errorMessage = this.obtenerMensajeError(
            error,
            'No se pudo inhabilitar el tipo.'
          );

          this.saving = false;
          this.closeConfirmation();
        }
      });

    } else {

      // HABILITAR TIPO

      // PUT /tipos/{coditipo}/habilitar

      this.http.put<TipoBackend>(
        `${this.apiUrl}/${type.id}/habilitar`,
        {}
      ).subscribe({

        next: () => {

          this.successNotification.show();

          this.saving = false;
          this.closeConfirmation();
          this.loadTypes();
        },

        error: (error: HttpErrorResponse) => {

          console.error(
            'Error al habilitar tipo:',
            error
          );

          this.errorMessage = this.obtenerMensajeError(
            error,
            'No se pudo habilitar el tipo.'
          );

          this.saving = false;
          this.closeConfirmation();
        }
      });
    }
  }

  // OBTENER MENSAJE DE ERROR

  /** Extrae de forma robusta los mensajes devueltos por el backend (GlobalExceptionHandler) o maneja fallos de red y estados HTTP. */
  private obtenerMensajeError(
    error: HttpErrorResponse,
    mensajeAlternativo: string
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

    // Extrae el mensaje específico enviado por el GlobalExceptionHandler de Spring Boot
    if (
      error.error &&
      typeof error.error === 'object' &&
      'message' in error.error &&
      typeof error.error.message === 'string'
    ) {
      return error.error.message;
    }

    return typeof error.error?.message === 'string'
      ? error.error.message
      : mensajeAlternativo;
  }

  // CERRAR CONFIRMACION

  /** Limpia la operación, tipo y borrador pendientes si no hay un guardado activo. */
  protected closeConfirmation(): void {

    if (this.saving) return;

    this.confirmationAction = null;
    this.confirmationType = null;
    this.pendingType = null;
  }

  // CERRAR EDITOR

  /** Cierra el editor y limpia el error del formulario si no hay un guardado activo. */
  protected closeEditor(): void {

    if (this.saving) return;

    this.editorOpen = false;
    this.formError = '';
  }

  // NORMALIZAR TEXTO

  /** Quita diacríticos y convierte value a minúsculas para buscar o comparar nombres. */
  private normalize(value: string): string {

    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('es');
  }
}