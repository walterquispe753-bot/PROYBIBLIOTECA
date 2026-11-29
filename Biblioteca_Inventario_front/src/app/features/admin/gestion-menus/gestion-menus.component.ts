import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { Menu, MenusService } from '../../../core/services/menus.service';
import { SuccessNotificationService } from '../../../core/services/success-notification.service';

type MenuStatusFilter = 'activos' | 'bajas' | 'todos';
type MenuAction = 'delete' | 'enable';

@Component({
  selector: 'app-gestion-menus',
  standalone: true,
  templateUrl: './gestion-menus.component.html',
  styleUrl: './gestion-menus.component.css'
})
export class GestionMenusComponent implements OnInit {
  protected menus: Menu[] = [];
  protected searchInput = '';
  protected searchTerm = '';
  protected statusFilter: MenuStatusFilter = 'activos';
  protected page = 1;
  protected readonly pageSize = 10;

  protected editorOpen = false;
  protected editingMenuId: number | null = null;
  protected draftName = '';
  protected formError = '';
  protected saveConfirmationOpen = false;

  protected confirmationOpen = false;
  protected confirmationAction: MenuAction | null = null;
  protected confirmationMenu: Menu | null = null;

  protected loading = false;
  protected saving = false;
  protected errorMessage = '';
  protected successMessage = '';

  constructor(
    private readonly menusService: MenusService,
    private readonly successNotification: SuccessNotificationService
  ) {}

  ngOnInit(): void {
    this.loadMenus();
  }

  protected get filteredMenus(): Menu[] {
    const query = this.normalize(this.searchTerm.trim());

    return this.menus.filter(menu => {
      const active = Number(menu.estado ?? 1) === 1;
      const matchesName = !query || this.normalize(menu.nombre ?? '').includes(query);
      const matchesStatus =
        this.statusFilter === 'todos' ||
        (this.statusFilter === 'activos' ? active : !active);
      return matchesName && matchesStatus;
    });
  }

  protected get visibleMenus(): Menu[] {
    const start = (this.page - 1) * this.pageSize;
    return this.filteredMenus.slice(start, start + this.pageSize);
  }

  protected get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredMenus.length / this.pageSize));
  }

  protected get pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, index) => index + 1);
  }

  protected get firstItem(): number {
    return this.filteredMenus.length ? (this.page - 1) * this.pageSize + 1 : 0;
  }

  protected get lastItem(): number {
    return Math.min(this.page * this.pageSize, this.filteredMenus.length);
  }

  protected openNewMenu(): void {
    this.editingMenuId = null;
    this.draftName = '';
    this.formError = '';
    this.errorMessage = '';
    this.successMessage = '';
    this.editorOpen = true;
  }

  protected editMenu(menu: Menu): void {
    if (menu.codm == null) {
      this.errorMessage = 'No se puede modificar un menú sin código.';
      return;
    }

    this.editingMenuId = menu.codm;
    this.draftName = menu.nombre ?? '';
    this.formError = '';
    this.errorMessage = '';
    this.successMessage = '';
    this.editorOpen = true;
  }

  protected saveMenu(event: Event): void {
    event.preventDefault();
    const nombre = this.draftName.trim();
    this.formError = '';

    if (!nombre) {
      this.formError = 'Ingresa el nombre del menú.';
      return;
    }

    if (nombre.length > 100) {
      this.formError = 'El nombre no puede superar 100 caracteres.';
      return;
    }

    this.saveConfirmationOpen = true;
  }

  protected confirmSaveMenu(): void {
    if (this.saving || !this.saveConfirmationOpen) return;
    this.saveConfirmationOpen = false;
    this.persistMenu();
  }

  protected cancelSaveConfirmation(): void {
    if (this.saving) return;
    this.saveConfirmationOpen = false;
  }

  private persistMenu(): void {
    const editingMenuId = this.editingMenuId;
    const nombre = this.draftName.trim();
    const currentMenu = this.menus.find(menu => menu.codm === editingMenuId);
    const payload = { nombre, estado: Number(currentMenu?.estado ?? 1) };

    // Endpoint: POST /menus (crear) o PUT /menus/{codm} (actualizar completo) vía MenusService
    const request = editingMenuId === null
      ? this.menusService.createMenu({ nombre, estado: 1 })
      : this.menusService.updateMenu(editingMenuId, payload);

    this.saving = true;
    this.errorMessage = '';
    request.subscribe({
      next: () => {
        this.saving = false;
        this.closeEditor();
        this.successMessage = editingMenuId === null
          ? 'Menú registrado correctamente.'
          : 'Menú modificado correctamente.';
        this.successNotification.show(this.successMessage);
        this.loadMenus();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al guardar menú:', error);
        this.formError = this.getErrorMessage(error, 'No se pudo guardar el menú.');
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

  protected setStatusFilter(filter: MenuStatusFilter): void {
    this.statusFilter = filter;
    this.page = 1;
  }

  protected setPage(page: number): void {
    this.page = Math.min(Math.max(page, 1), this.totalPages);
  }

  protected requestMenuAction(menu: Menu, action: MenuAction): void {
    if (menu.codm == null) {
      this.errorMessage = 'No se puede actualizar un menú sin código.';
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.confirmationMenu = menu;
    this.confirmationAction = action;
    this.confirmationOpen = true;
  }

  protected confirmMenuAction(): void {
    const codm = this.confirmationMenu?.codm;
    if (this.saving || !this.confirmationAction || codm == null) return;

    const action = this.confirmationAction;
    const estado = action === 'delete' ? 0 : 1;

    // Endpoint: PATCH /menus/{codm} (baja con estado 0 o habilitar con estado 1) vía MenusService
    const request: Observable<unknown> = this.menusService.patchMenu(codm, { estado });

    this.saving = true;
    request.subscribe({
      next: () => {
        this.saving = false;
        this.closeConfirmation();
        this.successMessage = action === 'delete'
          ? 'Menú dado de baja correctamente.'
          : 'Menú habilitado correctamente.';
        this.successNotification.show(this.successMessage);
        this.loadMenus();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al cambiar el estado del menú:', error);
        this.errorMessage = this.getErrorMessage(
          error,
          action === 'delete' ? 'No se pudo dar de baja el menú.' : 'No se pudo habilitar el menú.'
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
    this.confirmationMenu = null;
  }

  protected closeError(): void {
    this.errorMessage = '';
  }

  protected closeSuccess(): void {
    this.successMessage = '';
  }

  private loadMenus(): void {
    this.loading = true;
    this.errorMessage = '';

    // Endpoint: GET /menus vía MenusService
    this.menusService.getMenus().subscribe({
      next: menus => {
        this.menus = menus;
        this.page = Math.min(this.page, this.totalPages);
        this.loading = false;
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al cargar menús:', error);
        this.errorMessage = this.getErrorMessage(error, 'No se pudieron cargar los menús.');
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