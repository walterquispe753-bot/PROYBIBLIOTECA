import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { forkJoin, Observable } from 'rxjs';
import { PersonaService } from '../../../core/services/persona.service';
import { Rol, RolUsuario, RolesService } from '../../../core/services/roles.service';

type RoleAssignmentFilter = 'todos' | 'asignados' | 'no-asignados';

interface UserAccount {
  login?: string;
  personas?: { codper?: number };
  persona?: { codper?: number };
}

interface PersonRecord {
  codper?: number;
  nombre?: string;
  ap?: string;
  am?: string;
}

interface UserOption {
  login: string;
  nombreCompleto: string;
}

@Component({
  selector: 'app-asignar-roles-usuario',
  standalone: true,
  templateUrl: './asignar-roles-usuario.component.html',
  styleUrl: './asignar-roles-usuario.component.css'
})
export class AsignarRolesUsuarioComponent implements OnInit {
  protected usuarios: UserOption[] = [];
  protected roles: Rol[] = [];
  protected asignaciones: RolUsuario[] = [];
  protected selectedLogin: string | null = null;

  protected userSearchInput = '';
  protected userSearchTerm = '';
  protected roleSearchInput = '';
  protected roleSearchTerm = '';
  protected roleFilter: RoleAssignmentFilter = 'todos';
  protected userPage = 1;
  protected rolePage = 1;
  protected readonly pageSize = 10;

  protected loading = false;
  protected savingRoleId: number | null = null;
  protected errorMessage = '';
  protected successMessage = '';

  constructor(
    private readonly personaService: PersonaService,
    private readonly rolesService: RolesService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  protected get filteredUsers(): UserOption[] {
    const query = this.normalize(this.userSearchTerm.trim());
    return this.usuarios.filter(user =>
      !query || this.normalize(`${user.nombreCompleto} ${user.login}`).includes(query)
    );
  }

  protected get visibleUsers(): UserOption[] {
    const start = (this.userPage - 1) * this.pageSize;
    return this.filteredUsers.slice(start, start + this.pageSize);
  }

  protected get userTotalPages(): number {
    return Math.max(1, Math.ceil(this.filteredUsers.length / this.pageSize));
  }

  protected get userPageNumbers(): number[] {
    return Array.from({ length: this.userTotalPages }, (_, index) => index + 1);
  }

  protected get filteredRoles(): Rol[] {
    const query = this.normalize(this.roleSearchTerm.trim());
    return this.roles.filter(role => {
      const assigned = this.isAssigned(role);
      const matchesName = !query || this.normalize(role.nombre ?? '').includes(query);
      const matchesAssignment =
        this.roleFilter === 'todos' ||
        (this.roleFilter === 'asignados' ? assigned : !assigned);
      return matchesName && matchesAssignment;
    });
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

  protected selectUser(user: UserOption): void {
    this.selectedLogin = user.login;
    this.rolePage = 1;
    this.errorMessage = '';
    this.successMessage = '';
  }

  protected onUserSearchInput(event: Event): void {
    this.userSearchInput = (event.target as HTMLInputElement).value;
  }

  protected applyUserSearch(event: Event): void {
    event.preventDefault();
    this.userSearchTerm = this.userSearchInput.trim();
    this.userPage = 1;
  }

  protected onRoleSearchInput(event: Event): void {
    this.roleSearchInput = (event.target as HTMLInputElement).value;
  }

  protected applyRoleSearch(event: Event): void {
    event.preventDefault();
    this.roleSearchTerm = this.roleSearchInput.trim();
    this.rolePage = 1;
  }

  protected setRoleFilter(filter: RoleAssignmentFilter): void {
    this.roleFilter = filter;
    this.rolePage = 1;
  }

  protected setUserPage(page: number): void {
    this.userPage = Math.min(Math.max(page, 1), this.userTotalPages);
  }

  protected setRolePage(page: number): void {
    this.rolePage = Math.min(Math.max(page, 1), this.roleTotalPages);
  }

  protected isAssigned(role: Rol): boolean {
    const codr = this.getRoleId(role);
    if (this.selectedLogin == null || codr == null) return false;
    return this.asignaciones.some(assignment =>
      this.getAssignmentLogin(assignment) === this.selectedLogin &&
      this.getAssignmentRoleId(assignment) === codr
    );
  }

  protected toggleRole(role: Rol, event: Event): void {
    const login = this.selectedLogin;
    const codr = this.getRoleId(role);
    const checked = (event.target as HTMLInputElement).checked;

    if (login == null || codr == null || this.savingRoleId != null) return;
    if (checked === this.isAssigned(role)) return;

    this.savingRoleId = codr;
    this.errorMessage = '';
    this.successMessage = '';

    const request: Observable<unknown> = checked
      ? this.rolesService.createRolUsuario({ id: { codr, login } })
      : this.rolesService.deleteRolUsuario(codr, login);

    request.subscribe({
      next: () => {
        this.asignaciones = checked
          ? [...this.asignaciones, { id: { codr, login } }]
          : this.asignaciones.filter(assignment =>
            !(this.getAssignmentRoleId(assignment) === codr &&
              this.getAssignmentLogin(assignment) === login)
          );
        this.savingRoleId = null;
        this.successMessage = checked
          ? 'Rol asignado al usuario.'
          : 'Rol desasignado del usuario.';
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al actualizar la asignación del rol:', error);
        this.errorMessage = this.getErrorMessage(
          error,
          checked ? 'No se pudo asignar el rol.' : 'No se pudo quitar el rol del usuario.'
        );
        this.savingRoleId = null;
      }
    });
  }

  protected getRoleId(role: Rol): number | null {
    const id = Number(role.codr);
    return Number.isInteger(id) && id > 0 ? id : null;
  }

  protected trackUser(index: number, user: UserOption): string {
    return user.login || String(index);
  }

  protected trackRole(index: number, role: Rol): number {
    return this.getRoleId(role) ?? index;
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
      usuarios: this.personaService.getUsuarios(),
      personas: this.personaService.getPersonas(),
      roles: this.rolesService.getRoles(),
      asignaciones: this.rolesService.getRolUsuarios()
    }).subscribe({
      next: ({ usuarios, personas, roles, asignaciones }) => {
        const peopleById = new Map<number, PersonRecord>();
        (personas as PersonRecord[]).forEach(person => {
          const codper = Number(person.codper);
          if (Number.isInteger(codper)) peopleById.set(codper, person);
        });

        this.usuarios = (usuarios as UserAccount[])
          .filter(user => typeof user.login === 'string' && user.login.trim())
          .map(user => {
            const login = user.login!.trim();
            const codper = Number(user.personas?.codper ?? user.persona?.codper);
            const person = peopleById.get(codper);
            const nombreCompleto = [person?.nombre, person?.ap, person?.am]
              .filter((name): name is string => typeof name === 'string' && name.trim().length > 0)
              .join(' ');

            return { login, nombreCompleto: nombreCompleto || login };
          });
        this.roles = roles;
        this.asignaciones = asignaciones;
        this.userPage = Math.min(this.userPage, this.userTotalPages);
        this.loading = false;
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al cargar usuarios, roles o asignaciones:', error);
        this.errorMessage = this.getErrorMessage(
          error,
          'No se pudieron cargar los usuarios, roles y asignaciones.'
        );
        this.loading = false;
      }
    });
  }

  private getAssignmentRoleId(assignment: RolUsuario): number | null {
    const id = assignment.id ?? assignment.rolusuId;
    const codr = Number(assignment.codr ?? id?.codr ?? assignment.roles?.codr ?? assignment.role?.codr);
    return Number.isInteger(codr) && codr > 0 ? codr : null;
  }

  private getAssignmentLogin(assignment: RolUsuario): string | null {
    const id = assignment.id ?? assignment.rolusuId;
    const login = assignment.login ?? id?.login ??
      assignment.usuarios?.login ?? assignment.usuario?.login ?? assignment.user?.login;
    return typeof login === 'string' && login.trim() ? login.trim() : null;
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
