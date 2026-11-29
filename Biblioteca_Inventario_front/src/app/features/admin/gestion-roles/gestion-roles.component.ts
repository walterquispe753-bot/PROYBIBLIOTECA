import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { Rol, RolesService } from '../../../core/services/roles.service';
import { SuccessNotificationService } from '../../../core/services/success-notification.service';

type RoleStatusFilter = 'activos' | 'bajas' | 'todos';
type RoleAction = 'delete' | 'enable';

@Component({
  selector: 'app-gestion-roles',
  standalone: true,
  templateUrl: './gestion-roles.component.html',
  styleUrl: './gestion-roles.component.css'
})
export class GestionRolesComponent implements OnInit {
  protected roles: Rol[] = [];
  protected searchInput = '';
  protected searchTerm = '';
  protected statusFilter: RoleStatusFilter = 'activos';
  protected page = 1;
  protected readonly pageSize = 15;

  protected editorOpen = false;
  protected editingRoleId: number | null = null;
  protected draftName = '';
  protected formError = '';
  protected saveConfirmationOpen = false;

  protected confirmationOpen = false;
  protected confirmationAction: RoleAction | null = null;
  protected confirmationRole: Rol | null = null;

  protected loading = false;
  protected saving = false;
  protected errorMessage = '';
  protected successMessage = '';

  constructor(
    private readonly rolesService: RolesService,
    private readonly successNotification: SuccessNotificationService
  ) {}

  ngOnInit(): void {
    this.loadRoles();
  }

  protected get filteredRoles(): Rol[] {
    const query = this.normalize(this.searchTerm.trim());

    return this.roles.filter(role => {
      const name = role.nombre ?? '';
      const active = Number(role.estado ?? 1) === 1;
      const matchesName = !query || this.normalize(name).includes(query);
      const matchesStatus =
        this.statusFilter === 'todos' ||
        (this.statusFilter === 'activos' ? active : !active);
      return matchesName && matchesStatus;
    });
  }

  protected get visibleRoles(): Rol[] {
    const start = (this.page - 1) * this.pageSize;
    return this.filteredRoles.slice(start, start + this.pageSize);
  }

  protected get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredRoles.length / this.pageSize));
  }

  protected get pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, index) => index + 1);
  }

  protected get firstItem(): number {
    return this.filteredRoles.length ? (this.page - 1) * this.pageSize + 1 : 0;
  }

  protected get lastItem(): number {
    return Math.min(this.page * this.pageSize, this.filteredRoles.length);
  }

  protected openNewRole(): void {
    this.editingRoleId = null;
    this.draftName = '';
    this.formError = '';
    this.errorMessage = '';
    this.successMessage = '';
    this.editorOpen = true;
  }

  protected editRole(role: Rol): void {
    if (role.codr == null) {
      this.errorMessage = 'No se puede modificar un rol sin código.';
      return;
    }

    this.editingRoleId = role.codr;
    this.draftName = role.nombre ?? '';
    this.formError = '';
    this.errorMessage = '';
    this.successMessage = '';
    this.editorOpen = true;
  }

  protected saveRole(event: Event): void {
    event.preventDefault();
    const nombre = this.draftName.trim();
    this.formError = '';

    if (!nombre) {
      this.formError = 'Ingresa el nombre del rol.';
      return;
    }

    if (nombre.length > 100) {
      this.formError = 'El nombre no puede superar 100 caracteres.';
      return;
    }

    if (this.editingRoleId === null) {
      this.saveConfirmationOpen = true;
      return;
    }

    this.persistRole();
  }

  protected confirmSaveRole(): void {
    if (this.saving || !this.saveConfirmationOpen) return;
    this.saveConfirmationOpen = false;
    this.persistRole();
  }

  protected cancelSaveConfirmation(): void {
    if (this.saving) return;
    this.saveConfirmationOpen = false;
  }

  private persistRole(): void {
    const editingRoleId = this.editingRoleId;
    const nombre = this.draftName.trim();
    const currentRole = this.roles.find(role => role.codr === editingRoleId);
    const payload = { nombre, estado: Number(currentRole?.estado ?? 1) };

    // Endpoint: POST /roles (crear) o PUT /roles/{codr} (actualizar completo) vía RolesService
    const request = editingRoleId === null
      ? this.rolesService.createRol({ nombre, estado: 1 })
      : this.rolesService.updateRol(editingRoleId, payload);

    this.saving = true;
    this.errorMessage = '';
    request.subscribe({
      next: () => {
        this.saving = false;
        this.closeEditor();
        this.successMessage = editingRoleId === null
          ? 'Rol registrado correctamente.'
          : 'Rol modificado correctamente.';
        this.successNotification.show(this.successMessage);
        this.loadRoles();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al guardar rol:', error);
        this.formError = this.getErrorMessage(error, 'No se pudo guardar el rol.');
        this.saving = false;
      }
    });
  }

  protected onSearchInput(event: Event): void {
    this.searchInput = (event.target as HTMLInputElement).value;
  }

  protected applySearch(event: Event): void {
    event.preventDefault();
    this.searchTerm = this.searchInput.trim();
    this.page = 1;
  }

  protected setStatusFilter(filter: RoleStatusFilter): void {
    this.statusFilter = filter;
    this.page = 1;
  }

  protected setPage(page: number): void {
    this.page = Math.min(Math.max(page, 1), this.totalPages);
  }

  protected requestRoleAction(role: Rol, action: RoleAction): void {
    if (role.codr == null) {
      this.errorMessage = 'No se puede actualizar un rol sin código.';
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.confirmationRole = role;
    this.confirmationAction = action;
    this.confirmationOpen = true;
  }

  protected confirmRoleAction(): void {
    const codr = this.confirmationRole?.codr;
    if (this.saving || !this.confirmationAction || codr == null) return;

    const action = this.confirmationAction;
    this.saving = true;

    const estado = action === 'delete' ? 0 : 1;
    // Endpoint: PATCH /roles/{codr} (baja con estado 0 o habilitar con estado 1) vía RolesService
    const request: Observable<unknown> = this.rolesService.patchRol(codr, { estado });

    request.subscribe({
      next: () => {
        this.saving = false;
        this.closeConfirmation();
        this.successMessage = action === 'delete'
          ? 'Rol dado de baja correctamente.'
          : 'Rol habilitado correctamente.';
        this.successNotification.show(this.successMessage);
        this.loadRoles();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al cambiar el estado del rol:', error);
        this.errorMessage = this.getErrorMessage(
          error,
          action === 'delete' ? 'No se pudo dar de baja el rol.' : 'No se pudo habilitar el rol.'
        );
        this.saving = false;
        this.closeConfirmation();
      }
    });
  }

  protected closeEditor(): void {
    if (this.saving) return;
    this.editorOpen = false;
    this.saveConfirmationOpen = false;
    this.formError = '';
  }

  protected closeConfirmation(): void {
    if (this.saving) return;
    this.confirmationOpen = false;
    this.confirmationAction = null;
    this.confirmationRole = null;
  }

  protected closeError(): void {
    this.errorMessage = '';
  }

  protected closeSuccess(): void {
    this.successMessage = '';
  }

  private loadRoles(): void {
    this.loading = true;
    this.errorMessage = '';

    // Endpoint: GET /roles vía RolesService
    this.rolesService.getRoles().subscribe({
      next: roles => {
        this.roles = roles;
        this.page = Math.min(this.page, this.totalPages);
        this.loading = false;
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al cargar roles:', error);
        this.errorMessage = this.getErrorMessage(error, 'No se pudieron cargar los roles.');
        this.loading = false;
      }
    });
  }

  private getErrorMessage(error: HttpErrorResponse, fallback: string): string {
    if (!error) return fallback;
    if (error.status === 0) return 'No se pudo conectar con el servidor.';

    const response: unknown = error.error;
    if (typeof response === 'string' && response.trim()) {
      try {
        const parsed = JSON.parse(response) as Record<string, unknown>;
        const msg = parsed['message'] ?? parsed['mensaje'] ?? parsed['detail'] ?? parsed['error'];
        if (typeof msg === 'string' && msg.trim()) return msg.trim();
      } catch {
        return response.trim();
      }
      return response.trim();
    }

    if (response && typeof response === 'object') {
      const details = response as Record<string, unknown>;
      const msg = details['message'] ?? details['mensaje'] ?? details['detail'] ?? details['error'];
      if (typeof msg === 'string' && msg.trim()) return msg.trim();
    }

    if (error.status === 401) return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
    if (error.status === 403) return 'No tienes permisos para realizar esta operación.';
    return fallback;
  }

  private normalize(value: string): string {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
  }
}