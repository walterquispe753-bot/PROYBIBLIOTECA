import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../features/auth/auth.service';

/** Restringe el acceso a usuarios autenticados que tengan el menú de Personal. */
export const authGuard: CanActivateFn = () => {
	// Servicio de sesión usado para consultar la autenticación y los menús.
	const authService = inject(AuthService);
	// Router utilizado para redirigir si no se cumplen los permisos.
	const router = inject(Router);
	// Comprueba el permiso ignorando espacios y diferencias de mayúsculas.
	const canManagePersonnel = authService.currentMenus().some(
		menu => menu.trim().toLocaleLowerCase('es') === 'personal'
	);
	// Conserva la navegación o devuelve una ruta segura cuando falta acceso.
	return authService.isLoggedIn() && canManagePersonnel ? true : router.createUrlTree(['/']);
};
