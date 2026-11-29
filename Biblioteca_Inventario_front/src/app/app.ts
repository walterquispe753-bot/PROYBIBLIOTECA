import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SuccessNotificationService } from './core/services/success-notification.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  // Señal reactiva con el nombre de la aplicación mostrado por la interfaz.
  protected readonly title = signal('Biblioteca_Inventario');
  protected readonly successNotification = inject(SuccessNotificationService);
}
