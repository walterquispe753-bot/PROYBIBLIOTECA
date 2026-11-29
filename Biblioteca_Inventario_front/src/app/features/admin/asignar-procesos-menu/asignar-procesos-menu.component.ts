import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { forkJoin, Observable } from 'rxjs';
import { Menu, MenusService } from '../../../core/services/menus.service';
import { Mepro, MenuProcesosService, Proceso } from '../../../core/services/menu-procesos.service';

type ProcessFilter = 'todos' | 'asignados' | 'no-asignados';

@Component({
  selector: 'app-asignar-procesos-menu',
  standalone: true,
  templateUrl: './asignar-procesos-menu.component.html',
  styleUrl: './asignar-procesos-menu.component.css'
})
export class AsignarProcesosMenuComponent implements OnInit {
  protected menus: Menu[] = [];
  protected procesos: Proceso[] = [];
  protected asignaciones: Mepro[] = [];
  protected selectedMenuId: number | null = null;

  protected menuSearchInput = '';
  protected menuSearchTerm = '';
  protected processSearchInput = '';
  protected processSearchTerm = '';
  protected processFilter: ProcessFilter = 'todos';
  protected menuPage = 1;
  protected processPage = 1;
  protected readonly pageSize = 10;

  protected loading = false;
  protected savingProcessId: number | null = null;
  protected errorMessage = '';
  protected successMessage = '';

  constructor(
    private readonly menusService: MenusService,
    private readonly menuProcesosService: MenuProcesosService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  protected get filteredMenus(): Menu[] {
    const query = this.normalize(this.menuSearchTerm.trim());
    return this.menus.filter(menu =>
      !query || this.normalize(menu.nombre ?? '').includes(query)
    );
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

  protected get filteredProcesses(): Proceso[] {
    const query = this.normalize(this.processSearchTerm.trim());
    return this.procesos.filter(process => {
      const name = this.getProcessName(process);
      const assigned = this.isAssigned(process);
      const matchesName = !query || this.normalize(name).includes(query);
      const matchesAssignment =
        this.processFilter === 'todos' ||
        (this.processFilter === 'asignados' ? assigned : !assigned);
      return matchesName && matchesAssignment;
    });
  }

  protected get visibleProcesses(): Proceso[] {
    const start = (this.processPage - 1) * this.pageSize;
    return this.filteredProcesses.slice(start, start + this.pageSize);
  }

  protected get processTotalPages(): number {
    return Math.max(1, Math.ceil(this.filteredProcesses.length / this.pageSize));
  }

  protected get processPageNumbers(): number[] {
    return Array.from({ length: this.processTotalPages }, (_, index) => index + 1);
  }

  protected selectMenu(menu: Menu): void {
    if (menu.codm == null) {
      this.errorMessage = 'No se puede seleccionar un menú sin código.';
      return;
    }

    this.selectedMenuId = Number(menu.codm);
    this.processPage = 1;
    this.successMessage = '';
    this.errorMessage = '';
  }

  protected onMenuSearchInput(event: Event): void {
    this.menuSearchInput = (event.target as HTMLInputElement).value;
  }

  protected applyMenuSearch(event: Event): void {
    event.preventDefault();
    this.menuSearchTerm = this.menuSearchInput.trim();
    this.menuPage = 1;
  }

  protected onProcessSearchInput(event: Event): void {
    this.processSearchInput = (event.target as HTMLInputElement).value;
  }

  protected applyProcessSearch(event: Event): void {
    event.preventDefault();
    this.processSearchTerm = this.processSearchInput.trim();
    this.processPage = 1;
  }

  protected setProcessFilter(filter: ProcessFilter): void {
    this.processFilter = filter;
    this.processPage = 1;
  }

  protected setMenuPage(page: number): void {
    this.menuPage = Math.min(Math.max(page, 1), this.menuTotalPages);
  }

  protected setProcessPage(page: number): void {
    this.processPage = Math.min(Math.max(page, 1), this.processTotalPages);
  }

  protected isAssigned(process: Proceso): boolean {
    const codp = this.getProcessId(process);
    if (this.selectedMenuId == null || codp == null) return false;
    return this.asignaciones.some(assignment =>
      this.getAssignmentMenuId(assignment) === this.selectedMenuId &&
      this.getAssignmentProcessId(assignment) === codp
    );
  }

  protected toggleProcess(process: Proceso, event: Event): void {
    const codm = this.selectedMenuId;
    const codp = this.getProcessId(process);
    const checked = (event.target as HTMLInputElement).checked;

    if (codm == null || codp == null || this.savingProcessId != null) return;
    if (checked === this.isAssigned(process)) return;

    this.savingProcessId = codp;
    this.errorMessage = '';
    this.successMessage = '';

    const request: Observable<unknown> = checked
      ? this.menuProcesosService.createMepro({ codm, codp })
      : this.menuProcesosService.deleteMepro(codm, codp);

    request.subscribe({
      next: () => {
        this.asignaciones = checked
          ? [...this.asignaciones, { id: { codm, codp } }]
          : this.asignaciones.filter(assignment =>
            !(this.getAssignmentMenuId(assignment) === codm &&
              this.getAssignmentProcessId(assignment) === codp)
          );
        this.savingProcessId = null;
        this.successMessage = checked
          ? 'Proceso asignado al menú.'
          : 'Proceso desasignado del menú.';
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al actualizar la asignación del proceso:', error);
        this.errorMessage = this.getErrorMessage(
          error,
          checked ? 'No se pudo asignar el proceso.' : 'No se pudo quitar el proceso del menú.'
        );
        this.savingProcessId = null;
      }
    });
  }

  protected getProcessName(process: Proceso): string {
    return process.nombre ?? process.descripcion ?? `Proceso ${this.getProcessId(process) ?? ''}`;
  }

  protected getProcessId(process: Proceso): number | null {
    const id = Number(process.codp);
    return Number.isInteger(id) && id > 0 ? id : null;
  }

  protected trackProcess(index: number, process: Proceso): number {
    return this.getProcessId(process) ?? index;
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
      menus: this.menusService.getMenus(),
      procesos: this.menuProcesosService.getProcesos(),
      asignaciones: this.menuProcesosService.getMepros()
    }).subscribe({
      next: ({ menus, procesos, asignaciones }) => {
        this.menus = menus;
        this.procesos = procesos;
        this.asignaciones = asignaciones;
        this.menuPage = Math.min(this.menuPage, this.menuTotalPages);
        this.loading = false;
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al cargar menús, procesos o asignaciones:', error);
        this.errorMessage = this.getErrorMessage(
          error,
          'No se pudieron cargar los menús, procesos y asignaciones.'
        );
        this.loading = false;
      }
    });
  }

  private getAssignmentMenuId(assignment: Mepro): number | null {
    const id = assignment.id ?? assignment.meproId;
    const codm = Number(assignment.codm ?? id?.codm ?? assignment.menus?.codm ?? assignment.menu?.codm);
    return Number.isInteger(codm) && codm > 0 ? codm : null;
  }

  private getAssignmentProcessId(assignment: Mepro): number | null {
    const id = assignment.id ?? assignment.meproId;
    const codp = Number(assignment.codp ?? id?.codp ?? assignment.procesos?.codp ?? assignment.proceso?.codp);
    return Number.isInteger(codp) && codp > 0 ? codp : null;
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
