import { Routes } from '@angular/router';

import { AUTH_ROUTES } from './features/auth/auth.routes';
import { STUDENTS_ROUTES } from './features/students/students.routes';
import { DashboardComponent } from './layout/main-layout/dashboard/dashboard.component';
import { MainLayoutComponent } from './layout/main-layout/main-layout.component';
import { GestionUsuariosComponent } from './features/admin/gestion-usuarios/gestion-usuarios.component';
import { GestionRolesComponent } from './features/admin/gestion-roles/gestion-roles.component';
import { GestionMenusComponent } from './features/admin/gestion-menus/gestion-menus.component';
import { AsignarProcesosMenuComponent } from './features/admin/asignar-procesos-menu/asignar-procesos-menu.component';
import { AsignarMenusRolComponent } from './features/admin/asignar-menus-rol/asignar-menus-rol.component';
import { AsignarRolesUsuarioComponent } from './features/admin/asignar-roles-usuario/asignar-roles-usuario.component';
import { GestionAreasComponent } from './features/gestion-areas/gestion-areas';
import { GestionEditorialesComponent } from './features/gestion-editoriales/gestion-editoriales.component';
import { GestionTiposComponent } from './features/gestion-tipos/gestion-tipos.component';
import { GestionAutoresComponent } from './features/gestion-autores/gestion-autores.component';
import { GestionTextosComponent } from './features/gestion-textos/gestion-textos.component';
import { GestionEjemplaresComponent } from './features/gestion-ejemplares/gestion-ejemplares.component';
import { GestionPrestamosEjComponent } from './features/gestion-prestamos-ej/gestion-prestamos-ej.component';
import { GestionDevolucionesComponent } from './features/gestion-devoluciones/gestion-devoluciones.component';
import { AnulacionDevolucionesComponent } from './features/anulacion-devoluciones/anulacion-devoluciones.component';
import { ServiciosComponent } from './features/servicios/servicios';
import { authGuard } from './core/guards/auth.guard';

// Define las rutas de navegación, las vistas asociadas y las secciones protegidas.
export const routes: Routes = [
  // Las pantallas de autenticación tienen rutas independientes del diseño principal.
  { path: 'auth', children: AUTH_ROUTES },
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      // La ruta raíz muestra el panel principal.
      { path: '', component: DashboardComponent },
      // Agrupa las secciones de estudiantes y del catálogo bibliográfico.
      { path: 'students', children: STUDENTS_ROUTES },
      {
        path: 'libros',
        children: [
          { path: 'areas', component: GestionAreasComponent },
          { path: 'editoriales', component: GestionEditorialesComponent },
          { path: 'tipos', component: GestionTiposComponent },
          { path: 'autores', component: GestionAutoresComponent },
          { path: 'textos', component: GestionTextosComponent },
          { path: 'ejemplares', component: GestionEjemplaresComponent },
          { path: 'prestamos-ej', component: GestionPrestamosEjComponent }
        ]
      },
      {
        path: 'servicios',
        children: [
          { path: '', component: ServiciosComponent },
          { path: 'devoluciones', component: GestionDevolucionesComponent },
          { path: 'anulacion-devoluciones', component: AnulacionDevolucionesComponent }
        ]
      },
      {
        path: 'admin',
        children: [
          // El guard valida el acceso a las opciones de administración del personal.
          { path: 'personal', component: GestionUsuariosComponent, canActivate: [authGuard] },
          { path: 'roles', component: GestionRolesComponent, canActivate: [authGuard] },
          { path: 'menus', component: GestionMenusComponent, canActivate: [authGuard] },
          { path: 'asignar-menus-rol', component: AsignarMenusRolComponent, canActivate: [authGuard] },
          { path: 'asignar-roles-usuario', component: AsignarRolesUsuarioComponent, canActivate: [authGuard] },
          { path: 'asignar-procesos-menu', component: AsignarProcesosMenuComponent, canActivate: [authGuard] }
        ]
      }
    ]
  },
  // Envía las direcciones no reconocidas a la página inicial.
  { path: '**', redirectTo: '' }
];