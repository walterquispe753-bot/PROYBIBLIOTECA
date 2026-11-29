
import { isPlatformBrowser } from '@angular/common';
import { HttpInterceptorFn } from '@angular/common/http';
import { inject, PLATFORM_ID } from '@angular/core';
import { environment } from '../../../environments/environment';

/** Añade el token a solicitudes protegidas; req es la petición y next continúa la cadena. */
export const tokenInterceptor: HttpInterceptorFn = (req, next) => {

  // Identificador de plataforma para evitar acceder al almacenamiento en SSR.
  const platformId = inject(PLATFORM_ID);

  if (!isPlatformBrowser(platformId)) {
    return next(req);
  }

  // Token de sesión disponible en el navegador.
  const token = sessionStorage.getItem('token');

  // URL base normalizada del API, sin barras finales.
  const apiUrl = environment.apiUrl.replace(/\/+$/, '');
  // Limita la modificación a solicitudes dirigidas al backend configurado.
  const esBackend = req.url === apiUrl ||
                    req.url.startsWith(apiUrl + '/');

  // Rutas públicas que no deben recibir el encabezado de autorización.
  const esLogin = req.url === `${apiUrl}/auth/login`;
  const esRegistro = req.url === `${apiUrl}/auth/register`;

  if (token && esBackend && !esLogin && !esRegistro) {

    // Copia inmutable de la solicitud original con el token agregado.
    const requestConToken = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });

    return next(requestConToken);
  }

  return next(req);
};
