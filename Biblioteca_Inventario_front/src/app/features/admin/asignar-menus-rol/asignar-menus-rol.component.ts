import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { forkJoin, Observable } from 'rxjs';
import { AuthService } from '../../../features/auth/auth.service';
import { Menu, MenusService } from '../../../core/services/menus.service';
import { Rol, RolMenu, RolesService } from '../../../core/services/roles.service';

type MenuAssignmentFilter = 'todos' | 'asignados' | 'no-asignados';

@Component({
  selector: 'app-asignar-menus-rol',
  standalone: true,
  templateUrl: './asignar-menus-rol.component.html',
  styleUrl: './asignar-menus-rol.component.css'
})
export class AsignarMenusRolComponent implements OnInit {
  protected roles: Rol[] = [];
  protected menus: Menu[] = [];
  protected asignaciones: RolMenu[] = [];
  protected selectedRoleId: number | null = null;

  protected roleSearchInput = '';
  protected roleSearchTerm = '';
  protected menuSearchInput = '';
  protected menuSearchTerm = '';
  protected menuFilter: MenuAssignmentFilter = 'todos';
  protected rolePage = 1;
  protected menuPage = 1;
  protected readonly pageSize = 10;

  protected loading = false;
  protected savingMenuId: number | null = null;
  protected errorMessage = '';
  protected successMessage = '';

  constructor(
    private readonly rolesService: RolesService,
    private readonly menusService: MenusService,
    private readonly authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  protected get filteredRoles(): Rol[] {
    const query = this.normalize(this.roleSearchTerm.trim());
    return this.roles.filter(role =>
      !query || this.normalize(role.nombre ?? '').includes(query)
    );
  }

  protected get visibleRoles(): Rol[] {
    const start = (this.rolePage - 1) * this.pageSize;
    return this.filteredRoles.slice(start, start + this.pageSize);
  }

  protected get roleTotalPages(): number {
    return Math.max(1, Math.ceil(this.filteredRoles.length / this.pageSize));
  }

  protected get rolePageNumbers(): number[] {
    return Array.from({ length: this.roleTotalPages }, (_, index) => index + 1);
  }

  protected get filteredMenus(): Menu[] {
    const query = this.normalize(this.menuSearchTerm.trim());
    return this.menus.filter(menu => {
      const assigned = this.isAssigned(menu);
      const matchesName = !query || this.normalize(menu.nombre ?? '').includes(query);
      const matchesAssignment =
        this.menuFilter === 'todos' ||
        (this.menuFilter === 'asignados' ? assigned : !assigned);
      return matchesName && matchesAssignment;
    });
  }

  protected get visibleMenus(): Menu[] {
    const start = (this.menuPage - 1) * this.pageSize;
    return this.filteredMenus.slice(start, start + this.pageSize);
  }

  protected get menuTotalPages(): number {
    return Math.max(1, Math.ceil(this.filteredMenus.length / this.pageSize));
  }

  protected get menuPageNumbers(): number[] {
    return Array.from({ length: this.menuTotalPages }, (_, index) => index + 1);
  }

  protected selectRole(role: Rol): void {
    if (role.codr == null) {
      this.errorMessage = 'No se puede seleccionar un rol sin código.';
      return;
    }

    this.selectedRoleId = Number(role.codr);
    this.menuPage = 1;
    this.errorMessage = '';
    this.successMessage = '';
  }

  protected onRoleSearchInput(event: Event): void {
    this.roleSearchInput = (event.target as HTMLInputElement).value;
  }

  protected applyRoleSearch(event: Event): void {
    event.preventDefault();
    this.roleSearchTerm = this.roleSearchInput.trim();
    this.rolePage = 1;
  }

  protected onMenuSearchInput(event: Event): void {
    this.menuSearchInput = (event.target as HTMLInputElement).value;
  }

  protected applyMenuSearch(event: Event): void {
    event.preventDefault();
    this.menuSearchTerm = this.menuSearchInput.trim();
    this.menuPage = 1;
  }

  protected setMenuFilter(filter: MenuAssignmentFilter): void {
    this.menuFilter = filter;
    this.menuPage = 1;
  }

  protected setRolePage(page: number): void {
    this.rolePage = Math.min(Math.max(page, 1), this.roleTotalPages);
  }

  protected setMenuPage(page: number): void {
    this.menuPage = Math.min(Math.max(page, 1), this.menuTotalPages);
  }

  protected isAssigned(menu: Menu): boolean {
    const codm = this.getMenuId(menu);
    if (this.selectedRoleId == null || codm == null) return false;
    return this.asignaciones.some(assignment =>
      this.getAssignmentRoleId(assignment) === this.selectedRoleId &&
      this.getAssignmentMenuId(assignment) === codm
    );
  }

  protected toggleMenu(menu: Menu, event: Event): void {
    const codr = this.selectedRoleId;
    const codm = this.getMenuId(menu);
    const checked = (event.target as HTMLInputElement).checked;

    if (codr == null || codm == null || this.savingMenuId != null) return;
    if (checked === this.isAssigned(menu)) return;

    this.savingMenuId = codm;
    this.errorMessage = '';
    this.successMessage = '';

    const request: Observable<unknown> = checked
      ? this.rolesService.createRolMenu({ id: { codr, codm } })
      : this.rolesService.deleteRolMenu(codr, codm);

    request.subscribe({
      next: () => {
        this.asignaciones = checked
          ? [...this.asignaciones, { id: { codr, codm } }]
          : this.asignaciones.filter(assignment =>
            !(this.getAssignmentRoleId(assignment) === codr &&
              this.getAssignmentMenuId(assignment) === codm)
          );
        this.syncRoleMenus(codr);
        this.savingMenuId = null;
        this.successMessage = checked
          ? 'Menú asignado al rol.'
          : 'Menú desasignado del rol.';
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al actualizar la asignación del menú:', error);
        this.errorMessage = this.getErrorMessage(
          error,
          checked ? 'No se pudo asignar el menú.' : 'No se pudo quitar el menú del rol.'
        );
        this.savingMenuId = null;
      }
    });
  }

  protected getRoleId(role: Rol): number | null {
    const id = Number(role.codr);
    return Number.isInteger(id) && id > 0 ? id : null;
  }

  protected getMenuId(menu: Menu): number | null {
    const id = Number(menu.codm);
    return Number.isInteger(id) && id > 0 ? id : null;
  }

  protected trackRole(index: number, role: Rol): number {
    return this.getRoleId(role) ?? index;
  }

  protected trackMenu(index: number, menu: Menu): number {
    return this.getMenuId(menu) ?? index;
  }

  protected closeError(): void {
    this.errorMessage = '';
  }

  protected closeSuccess(): void {
    this.successMessage = '';
  }

  private loadData(): void {
    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      roles: this.rolesService.getRoles(),
      menus: this.menusService.getMenus(),
      asignaciones: this.rolesService.getRolMenus()
    }).subscribe({
      next: ({ roles, menus, asignaciones }) => {
        this.roles = roles;
        this.menus = menus;
        this.asignaciones = asignaciones;
        this.roles.forEach(role => {
          const codr = this.getRoleId(role);
          if (
            codr != null &&
            this.asignaciones.some(assignment => this.getAssignmentRoleId(assignment) === codr)
          ) {
            this.syncRoleMenus(codr);
          }
        });
        this.rolePage = Math.min(this.rolePage, this.roleTotalPages);
        this.loading = false;
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al cargar roles, menús o asignaciones:', error);
        this.errorMessage = this.getErrorMessage(
          error,
          'No se pudieron cargar los roles, menús y asignaciones.'
        );
        this.loading = false;
      }
    });
  }

  private getAssignmentRoleId(assignment: RolMenu): number | null {
    const id = assignment.id ?? assignment.rolmeId;
    const codr = Number(assignment.codr ?? id?.codr ?? assignment.roles?.codr ?? assignment.role?.codr);
    return Number.isInteger(codr) && codr > 0 ? codr : null;
  }

  private getAssignmentMenuId(assignment: RolMenu): number | null {
    const id = assignment.id ?? assignment.rolmeId;
    const codm = Number(assignment.codm ?? id?.codm ?? assignment.menus?.codm ?? assignment.menu?.codm);
    return Number.isInteger(codm) && codm > 0 ? codm : null;
  }

  private syncRoleMenus(codr: number): void {
    const role = this.roles.find(item => this.getRoleId(item) === codr);
    if (!role?.nombre) return;

    const menuNames = this.asignaciones
      .filter(assignment => this.getAssignmentRoleId(assignment) === codr)
      .map(assignment => {
        const codm = this.getAssignmentMenuId(assignment);
        return this.menus.find(menu => this.getMenuId(menu) === codm)?.nombre;
      })
      .filter((name): name is string => typeof name === 'string' && name.trim().length > 0);

    this.authService.updateRoleMenus(role.nombre, [...new Set(menuNames)]);
  }

  private getErrorMessage(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 0) return 'No se pudo conectar con el servidor.';

    const response: unknown = error.error;
    if (typeof response === 'string' && response.trim()) return response;

    if (response && typeof response === 'object') {
      const details = response as { message?: unknown; detail?: unknown };
      if (typeof details.message === 'string' && details.message.trim()) return details.message;
      if (typeof details.detail === 'string' && details.detail.trim()) return details.detail;
    }

    if (error.status === 401) return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
    if (error.status === 403) return 'No tienes permisos para realizar esta operación.';
    return fallback;
  }

  private normalize(value: string): string {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
  }
}
