import { Component, OnInit, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { SuccessNotificationService } from '../../core/services/success-notification.service';

type AreaStatusFilter = 'activos' | 'bajas' | 'todos';

interface Area {
  id: number;
  nombre: string;
  activa: boolean;
}

interface AreaBackend {
  coda: number;
  nombre: string;
  estado: number;
}

@Component({
  selector: 'app-gestion-areas',
  standalone: true,
  imports: [],
  templateUrl: './gestion-areas.html',
  styleUrl: './gestion-areas.css'
})
export class GestionAreasComponent implements OnInit {
  private readonly successNotification = inject(SuccessNotificationService);

  private apiUrl = `${environment.apiUrl}/areas`;

  protected areas: Area[] = [];
  protected searchInput = '';
  protected searchTerm = '';
  protected statusFilter: AreaStatusFilter = 'activos';
  protected page = 1;
  protected readonly pageSize = 10;

  protected editorOpen = false;
  protected editingAreaId: number | null = null;
  protected draftName = '';
  protected formError = '';

  protected confirmationOpen = false;
  protected confirmationAction: 'delete' | 'enable' | 'save' | null = null;
  protected confirmationArea: Area | null = null;
  protected pendingAreaName = '';

  protected loading = false;
  protected saving = false;
  protected errorMessage = '';
  protected successMessage = '';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadAreas();
  }

  // OBTENER AREAS DESDE SPRING BOOT
  private loadAreas(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<AreaBackend[]>(this.apiUrl).subscribe({
      next: (response) => {
        this.areas = response.map(area => ({
          id: area.coda,
          nombre: area.nombre,
          activa: area.estado === 1
        }));

        this.page = Math.min(this.page, this.totalPages);
        this.loading = false;
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al cargar áreas:', error);
        this.errorMessage = this.obtenerMensajeError(
          error,
          'No se pudieron cargar las áreas.'
        );
        this.successMessage = '';
        this.loading = false;
      }
    });
  }

  // FILTRAR AREAS
  protected get filteredAreas(): Area[] {
    const query = this.normalize(this.searchTerm.trim());

    return this.areas.filter(area => {
      const matchesName =
        !query || this.normalize(area.nombre).includes(query);

      const matchesStatus =
        this.statusFilter === 'todos' ||
        (this.statusFilter === 'activos'
          ? area.activa
          : !area.activa);

      return matchesName && matchesStatus;
    });
  }

  // PAGINACION
  protected get visibleAreas(): Area[] {
    const start = (this.page - 1) * this.pageSize;
    return this.filteredAreas.slice(start, start + this.pageSize);
  }

  protected get totalPages(): number {
    return Math.max(
      1,
      Math.ceil(this.filteredAreas.length / this.pageSize)
    );
  }

  protected get pageNumbers(): number[] {
    return Array.from(
      { length: this.totalPages },
      (_, index) => index + 1
    );
  }

  protected get firstItem(): number {
    return this.filteredAreas.length
      ? (this.page - 1) * this.pageSize + 1
      : 0;
  }

  protected get lastItem(): number {
    return Math.min(
      this.page * this.pageSize,
      this.filteredAreas.length
    );
  }

  // ABRIR FORMULARIO NUEVA AREA
  protected openNewArea(): void {
    this.editingAreaId = null;
    this.draftName = '';
    this.formError = '';
    this.errorMessage = '';
    this.successMessage = '';
    this.editorOpen = true;
  }

  // EDITAR AREA
  protected editArea(area: Area): void {
    this.editingAreaId = area.id;
    this.draftName = area.nombre;
    this.formError = '';
    this.errorMessage = '';
    this.successMessage = '';
    this.editorOpen = true;
  }

  // VALIDAR Y SOLICITAR CONFIRMACION
  protected saveArea(event: Event): void {
    event.preventDefault();

    const nombre = this.draftName.trim();

    this.errorMessage = '';
    this.successMessage = '';
    this.formError = '';

    if (!nombre) {
      this.formError = 'Ingresa el nombre del área.';
      this.errorMessage = this.formError;
      return;
    }

    if (nombre.length > 40) {
      this.formError = 'El nombre no puede superar 40 caracteres.';
      this.errorMessage = this.formError;
      return;
    }

    if (
      this.editingAreaId !== null &&
      this.areas.some(area =>
        area.id !== this.editingAreaId &&
        this.normalize(area.nombre.trim()) === this.normalize(nombre)
      )
    ) {
      const mensaje = `Ya existe un área registrada con el nombre: ${nombre}`;
      this.formError = mensaje;
      this.errorMessage = mensaje;
      return;
    }

    this.formError = '';
    this.pendingAreaName = nombre;
    this.confirmationAction = 'save';
    this.confirmationArea = null;
    this.confirmationOpen = true;
  }

  // BUSQUEDA
  protected onSearchInput(event: Event): void {
    this.searchInput = (event.target as HTMLInputElement).value;
  }

  protected applySearch(event: Event): void {
    event.preventDefault();
    this.searchTerm = this.searchInput.trim();
    this.page = 1;
  }

  // FILTROS POR ESTADO
  protected setStatusFilter(filter: AreaStatusFilter): void {
    this.statusFilter = filter;
    this.page = 1;
  }

  protected setPage(page: number): void {
    this.page = Math.min(
      Math.max(page, 1),
      this.totalPages
    );
  }

  // SOLICITAR ELIMINACION O HABILITACION
  protected requestAreaAction(
    area: Area,
    action: 'delete' | 'enable'
  ): void {
    this.confirmationArea = area;
    this.confirmationAction = action;
    this.errorMessage = '';
    this.successMessage = '';
    this.confirmationOpen = true;
  }

  // CONFIRMAR OPERACIONES
  protected confirmAreaAction(): void {
    if (this.saving) return;

    const area = this.confirmationArea;
    const action = this.confirmationAction;

    if (!action) return;

    this.errorMessage = '';
    this.successMessage = '';
    this.formError = '';
    this.saving = true;

    // REGISTRAR O MODIFICAR
    if (action === 'save') {
      const datos = {
        nombre: this.pendingAreaName
      };

      if (this.editingAreaId === null) {
        // POST /areas
        this.http.post<AreaBackend>(this.apiUrl, datos).subscribe({
          next: () => {
            this.successMessage = 'Área registrada correctamente.';
            this.saving = false;
            this.closeConfirmation();
            this.closeEditor();
            this.loadAreas();
          },
          error: (error: HttpErrorResponse) => {
            console.error('Error al registrar área:', error);

            // Captura el mensaje que viene del backend (ej. 409 Conflict)
            const mensajeBackend = this.obtenerMensajeError(
              error,
              'No se pudo registrar el área.'
            );

            this.errorMessage = mensajeBackend;
            this.formError = mensajeBackend; // Muestra el error también en el formulario
            this.successMessage = '';
            this.saving = false;
            this.closeConfirmation();
            // IMPORTANTE: Ya NO cerramos el editor aquí para que el usuario vea el error
          }
        });

      } else {
        // PUT /areas/{coda}
        this.http.put<AreaBackend>(`${this.apiUrl}/${this.editingAreaId}`, datos).subscribe({
          next: () => {
            this.successNotification.show();
            this.saving = false;
            this.closeConfirmation();
            this.closeEditor();
            this.loadAreas();
          },
          error: (error: HttpErrorResponse) => {
            console.error('Error al modificar área:', error);

            const mensajeBackend = this.obtenerMensajeError(
              error,
              'No se pudo modificar el área.'
            );

            this.errorMessage = mensajeBackend;
            this.formError = mensajeBackend;
            this.successMessage = '';
            this.saving = false;
            this.closeConfirmation();
          }
        });
      }

      return;
    }

    if (!area) {
      this.saving = false;
      return;
    }

    // ELIMINACION LOGICA
    if (action === 'delete') {
      this.http.put<AreaBackend>(`${this.apiUrl}/${area.id}/eliminar`, { estado: 0 }).subscribe({
        next: () => {
          this.successNotification.show();
          this.saving = false;
          this.closeConfirmation();
          this.loadAreas();
        },
        error: (error: HttpErrorResponse) => {
          console.error('Error al eliminar área:', error);
          this.errorMessage = this.obtenerMensajeError(
            error,
            'No se pudo dar de baja el área.'
          );
          this.successMessage = '';
          this.saving = false;
          this.closeConfirmation();
        }
      });

    } else {
      // HABILITAR AREA
      this.http.put<AreaBackend>(`${this.apiUrl}/${area.id}/habilitar`, { estado: 1 }).subscribe({
        next: () => {
          this.successNotification.show();
          this.saving = false;
          this.closeConfirmation();
          this.loadAreas();
        },
        error: (error: HttpErrorResponse) => {
          console.error('Error al habilitar área:', error);
          this.errorMessage = this.obtenerMensajeError(
            error,
            'No se pudo habilitar el área.'
          );
          this.successMessage = '';
          this.saving = false;
          this.closeConfirmation();
        }
      });
    }
  }

  // OBTENER MENSAJES DEL BACKEND
  private obtenerMensajeError(
    error: HttpErrorResponse,
    mensajePredeterminado: string
  ): string {
    if (error.status === 0) {
      return 'No se pudo conectar con Spring Boot.';
    }

    const respuesta = error.error;

    if (respuesta && typeof respuesta === 'object') {
      if (
        typeof respuesta.message === 'string' &&
        respuesta.message.trim()
      ) {
        return respuesta.message; // <-- Aquí extrae el mensaje de tu ErrorResponse (ej: "Ya existe un área registrada con el nombre: ...")
      }

      if (
        typeof respuesta.detail === 'string' &&
        respuesta.detail.trim()
      ) {
        return respuesta.detail;
      }
    }

    if (typeof respuesta === 'string' && respuesta.trim()) {
      return respuesta;
    }

    if (error.status === 401) {
      return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
    }

    if (error.status === 403) {
      return 'No tienes permisos para realizar esta operación.';
    }

    return mensajePredeterminado;
  }

  protected cerrarMensajeError(): void {
    this.errorMessage = '';
  }

  protected cerrarMensajeExito(): void {
    this.successMessage = '';
  }

  protected closeConfirmation(): void {
    if (this.saving) return;

    this.confirmationOpen = false;
    this.confirmationAction = null;
    this.confirmationArea = null;
    this.pendingAreaName = '';
  }

  protected closeEditor(): void {
    if (this.saving) return;

    this.editorOpen = false;
    this.formError = '';
  }

  private normalize(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('es');
  }
}