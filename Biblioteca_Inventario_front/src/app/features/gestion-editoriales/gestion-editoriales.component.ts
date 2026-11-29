import { Component, OnInit, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { SuccessNotificationService } from '../../core/services/success-notification.service';

type StatusFilter = 'activos' | 'bajas' | 'todos';
type ConfirmationAction = 'save' | 'delete' | 'enable';

interface Editorial {
  // Identificador del registro en la interfaz.
  id: number;
  // Nombre del registro.
  nombre: string;
  // Indica si el área o editorial está habilitada.
  activa: boolean;
}

interface EditorialBackend {
  // Identificador de la editorial en el servidor.
  code: number;
  // Nombre del registro.
  nombre: string;
  // Estado numérico del registro: activo o dado de baja.
  estado: number;
}

@Component({
  selector: 'app-gestion-editoriales',
  standalone: true,
  imports: [],
  templateUrl: './gestion-editoriales.component.html',
  styleUrl: './gestion-editoriales.component.css'
})
export class GestionEditorialesComponent implements OnInit {
  private readonly successNotification = inject(SuccessNotificationService);

  // Dirección del recurso de la API para esta pantalla.
  private apiUrl = `${environment.apiUrl}/editoriales`;

  // Lista de editoriales cargadas desde el servidor.
  protected editoriales: Editorial[] = [];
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
  // Identificador de la editorial que se edita, o null al crear.
  protected editingEditorialId: number | null = null;
  // Nombre introducido en el formulario.
  protected draftName = '';
  // Mensaje de validación del formulario.
  protected formError = '';

  // Operación que espera confirmación.
  protected confirmationAction: ConfirmationAction | null = null;
  // Editorial seleccionada para la operación pendiente.
  protected confirmationEditorial: Editorial | null = null;
  // Nombre validado pendiente de guardar.
  protected pendingName = '';

  // Indica si se están cargando registros.
  protected loading = false;
  // Indica si hay una operación de escritura en curso.
  protected saving = false;
  // Mensaje de error general mostrado al usuario.
  protected errorMessage = '';
  // Mensaje de confirmación de una operación exitosa.
  protected successMessage = '';

  /** Inyecta HttpClient para consultar y modificar las editoriales en el servidor. */
  constructor(private http: HttpClient) {}

  /** Carga las editoriales al iniciar el componente. */
  ngOnInit(): void {
    this.loadEditoriales();
  }

  // LISTAR EDITORIALES DESDE POSTGRESQL

  /** Obtiene las editoriales, adapta el formato del servidor y actualiza la paginación y los errores. */
  private loadEditoriales(): void {

    this.loading = true;
    this.errorMessage = '';

    this.http.get<EditorialBackend[]>(this.apiUrl).subscribe({

      next: (response) => {

        this.editoriales = response.map(editorial => ({
          id: editorial.code,
          nombre: editorial.nombre,
          activa: editorial.estado === 1
        }));

        this.page = Math.min(this.page, this.totalPages);
        this.loading = false;
      },

      error: (error: HttpErrorResponse) => {
        console.error('Error al cargar editoriales:', error);

        this.errorMessage = this.obtenerMensajeError(
          error,
          'No se pudieron cargar las editoriales.'
        );

        this.loading = false;
      }
    });
  }

  // FILTRAR EDITORIALES

  /** Filtra las editoriales por nombre normalizado y estado. */
  protected get filteredEditoriales(): Editorial[] {

    // Texto de búsqueda normalizado para comparar sin diferencias de acentos o mayúsculas.
    const query = this.normalize(this.searchTerm.trim());

    return this.editoriales.filter(editorial => {

      // Indica si el nombre coincide con el texto de búsqueda.
      const matchesName =
        !query || this.normalize(editorial.nombre).includes(query);

      // Indica si el estado coincide con el filtro seleccionado.
      const matchesStatus =
        this.statusFilter === 'todos' ||
        (this.statusFilter === 'activos'
          ? editorial.activa
          : !editorial.activa);

      return matchesName && matchesStatus;
    });
  }

  // PAGINACION

  /** Devuelve las editoriales de la página actual. */
  protected get visibleEditoriales(): Editorial[] {

    // índice inicial del tramo correspondiente a la página actual.
    const start = (this.page - 1) * this.pageSize;

    return this.filteredEditoriales.slice(
      start,
      start + this.pageSize
    );
  }

  /** Calcula el total de páginas para los resultados actuales. */
  protected get totalPages(): number {

    return Math.max(
      1,
      Math.ceil(this.filteredEditoriales.length / this.pageSize)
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

    return this.filteredEditoriales.length
      ? (this.page - 1) * this.pageSize + 1
      : 0;
  }

  /** Calcula la posición del último registro de la página actual. */
  protected get lastItem(): number {

    return Math.min(
      this.page * this.pageSize,
      this.filteredEditoriales.length
    );
  }

  // ABRIR FORMULARIO DE REGISTRO

  /** Prepara el formulario vacío para registrar una editorial. */
  protected openNewEditorial(): void {

    this.editingEditorialId = null;
    this.draftName = '';
    this.formError = '';
    this.errorMessage = '';
    this.editorOpen = true;
  }

  // EDITAR EDITORIAL

  /** Carga editorial en el formulario para modificarla. */
  protected editEditorial(editorial: Editorial): void {

    this.editingEditorialId = editorial.id;
    this.draftName = editorial.nombre;
    this.formError = '';
    this.errorMessage = '';
    this.editorOpen = true;
  }

  // VALIDAR Y SOLICITAR CONFIRMACION

  /** Valida el nombre y prepara la confirmación de guardado; event es el envío del formulario. */
  protected saveEditorial(event: Event): void {

    event.preventDefault();

    if (this.saving) return;

    // Nombre ya recortado y validado para guardar.
    const nombre = this.draftName.trim();

    if (!nombre) {
      this.formError = 'Ingresa el nombre de la editorial.';
      return;
    }

    if (nombre.length > 40) {
      this.formError =
        'El nombre no puede superar 40 caracteres.';
      return;
    }

    // Nota: La validación anti-duplicados definitiva e inflexible se realiza en el backend (EditorialesService),
    // pero mantenemos esta validación local opcional o permitimos que el backend maneje el conflicto 409.
    this.formError = '';
    this.errorMessage = '';
    this.pendingName = nombre;
    this.confirmationAction = 'save';
    this.confirmationEditorial = null;
  }

  // BUSQUEDA POR NOMBRE

  /** Actualiza el texto del campo de búsqueda; event contiene el valor ingresado. */
  protected onSearchInput(event: Event): void {
    this.searchInput =
      (event.target as HTMLInputElement).value;
  }

  /** Aplica el texto de búsqueda y reinicia la paginación; event es el evento del formulario. */
  protected applySearch(event: Event): void {

    event.preventDefault();

    this.searchTerm = this.searchInput.trim();
    this.page = 1;
  }

  // FILTRAR POR ESTADO

  /** Establece el estado que se filtrará y vuelve a la primera página; filter es la selección. */
  protected setStatusFilter(filter: StatusFilter): void {

    this.statusFilter = filter;
    this.page = 1;
  }

  /** Establece la página solicitada dentro de los límites válidos; page es el número deseado. */
  protected setPage(page: number): void {

    this.page = Math.min(
      Math.max(page, 1),
      this.totalPages
    );
  }

  // SOLICITAR BAJA O HABILITACION

  /** Solicita confirmar la baja o habilitación de editorial; action define la operación. */
  protected requestAction(
    editorial: Editorial,
    action: 'delete' | 'enable'
  ): void {

    if (this.saving) return;

    this.confirmationEditorial = editorial;
    this.confirmationAction = action;
    this.errorMessage = '';
  }

  // CONFIRMAR OPERACIONES CON SPRING BOOT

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

      // Objeto con los campos que se enviarán al servidor.
      const datos = {
        nombre: this.pendingName
      };

      if (this.editingEditorialId === null) {

        // POST /editoriales

        this.http.post<EditorialBackend>(
          this.apiUrl,
          datos
        ).subscribe({

          next: () => {

            this.successMessage =
              'Editorial registrada correctamente.';

            this.saving = false;
            this.closeConfirmation();
            this.closeEditor();
            this.loadEditoriales();
          },

          error: (error: HttpErrorResponse) => {

            console.error(
              'Error al registrar editorial:',
              error
            );

            this.formError = this.obtenerMensajeError(
              error,
              'No se pudo registrar la editorial.'
            );

            this.saving = false;
            this.closeConfirmation();
          }
        });

      } else {

        // PUT /editoriales/{code}

        this.http.put<EditorialBackend>(
          `${this.apiUrl}/${this.editingEditorialId}`,
          datos
        ).subscribe({

          next: () => {

            this.successNotification.show();

            this.saving = false;
            this.closeConfirmation();
            this.closeEditor();
            this.loadEditoriales();
          },

          error: (error: HttpErrorResponse) => {

            console.error(
              'Error al modificar editorial:',
              error
            );

            this.formError = this.obtenerMensajeError(
              error,
              'No se pudo modificar la editorial.'
            );

            this.saving = false;
            this.closeConfirmation();
          }
        });
      }

      return;
    }

    // VERIFICAR EDITORIAL SELECCIONADA

    const editorial = this.confirmationEditorial;

    if (!editorial) {
      this.saving = false;
      return;
    }

    // INHABILITAR EDITORIAL

    if (action === 'delete') {

      // PUT /editoriales/{code}/eliminar

      this.http.put<void>(
        `${this.apiUrl}/${editorial.id}/eliminar`,
        {}
      ).subscribe({

        next: () => {

          this.successNotification.show();

          this.saving = false;
          this.closeConfirmation();
          this.loadEditoriales();
        },

        error: (error: HttpErrorResponse) => {

          console.error(
            'Error al inhabilitar editorial:',
            error
          );

          this.errorMessage = this.obtenerMensajeError(
            error,
            'No se pudo inhabilitar la editorial.'
          );

          this.saving = false;
          this.closeConfirmation();
        }
      });

    } else {

      // HABILITAR EDITORIAL

      // PUT /editoriales/{code}/habilitar

      this.http.put<EditorialBackend>(
        `${this.apiUrl}/${editorial.id}/habilitar`,
        {}
      ).subscribe({

        next: () => {

          this.successNotification.show();

          this.saving = false;
          this.closeConfirmation();
          this.loadEditoriales();
        },

        error: (error: HttpErrorResponse) => {

          console.error(
            'Error al habilitar editorial:',
            error
          );

          this.errorMessage = this.obtenerMensajeError(
            error,
            'No se pudo habilitar la editorial.'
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

  /** Limpia la operación y la editorial pendientes si no hay un guardado activo. */
  protected closeConfirmation(): void {

    if (this.saving) return;

    this.confirmationAction = null;
    this.confirmationEditorial = null;
    this.pendingName = '';
  }

  // CERRAR EDITOR

  /** Cierra el formulario y limpia su error si no hay un guardado activo. */
  protected closeEditor(): void {

    if (this.saving) return;

    this.editorOpen = false;
    this.formError = '';
  }

  // NORMALIZAR NOMBRE

  /** Quita diacríticos y convierte value a minúsculas para comparar nombres. */
  private normalize(value: string): string {

    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('es');
  }
}