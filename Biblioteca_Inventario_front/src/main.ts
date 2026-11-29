import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

// Inicia la aplicación Angular con el componente raíz y su configuración global.
bootstrapApplication(App, appConfig)
  // err contiene cualquier fallo que impida completar el arranque.
  .catch((err) => console.error(err));
