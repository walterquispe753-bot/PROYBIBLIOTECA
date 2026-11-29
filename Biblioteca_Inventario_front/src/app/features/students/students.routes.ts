import { Routes } from '@angular/router';
import { DashboardComponent } from '../../layout/main-layout/dashboard/dashboard.component';
import { BuscarEjemplaresComponent } from '../buscar-ejemplares/buscar-ejemplares.component';

/** Rutas del área de estudiantes, actualmente servidas por el dashboard. */
export const STUDENTS_ROUTES: Routes = [
  /** Entrada principal del área de estudiantes. */
  { path: '', component: DashboardComponent },
  /** Ruta del catálogo de estudiantes. */
  { path: 'catalog', component: BuscarEjemplaresComponent },
  /** Ruta de la lista de estudiantes. */
  { path: 'students', component: DashboardComponent },
  /** Ruta de recomendaciones relacionadas con estudiantes. */
  { path: 'recommendations', component: DashboardComponent }
];
