import { Routes } from '@angular/router';
import { LoginComponent } from './login/login.component';

/** Rutas de autenticación: formulario de acceso y redirección inicial al login. */
export const AUTH_ROUTES: Routes = [
  /** Presenta el formulario para iniciar sesión. */
  { path: 'login', component: LoginComponent },
  /** Envía la ruta base de autenticación al formulario de login. */
  { path: '', redirectTo: 'login', pathMatch: 'full' }
];