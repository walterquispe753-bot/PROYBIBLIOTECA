import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonContent,
  IonInput,
  IonSpinner,
  NavController,
  ViewWillEnter,
} from '@ionic/angular';
import { TimeoutError } from 'rxjs';

import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonButton, IonContent, IonInput, IonSpinner],
})
export class HomePage implements ViewWillEnter {
  protected username = '';
  protected password = '';
  protected loading = false;
  protected errorMessage = '';

  private readonly authService = inject(AuthService);
  private readonly navCtrl = inject(NavController);

  ionViewWillEnter(): void {
    this.password = '';
    this.loading = false;
    this.errorMessage = '';
  }

  onLogin(): void {
    const login = this.username.trim();
    const passwd = this.password;

    if (!login || !passwd) {
      this.errorMessage = 'Ingresa tu usuario y contraseña.';
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.authService.login(login, passwd).subscribe({
      next: (res) => {
        this.loading = false;
        if (res?.status === false) {
          this.errorMessage = res.message || 'No se pudo iniciar sesión.';
          return;
        }
        this.password = '';
        this.navCtrl.navigateRoot('/prestamos').catch((error: unknown) => {
          console.error('No se pudo navegar a préstamos:', error);
          this.errorMessage = 'No se pudo abrir la sección de préstamos.';
        });
      },
      error: (err: unknown) => {
        this.loading = false;
        this.errorMessage = this.resolveLoginError(err);
      },
    });
  }

  private resolveLoginError(err: unknown): string {
    const errorObj = (typeof err === 'object' && err !== null ? err : {}) as {
      name?: string;
      status?: number;
      error?: unknown;
    };

    if (err instanceof TimeoutError || errorObj.name === 'TimeoutError') {
      return 'El servidor tardó demasiado en responder. Revisa la conexión y el puerto 8181.';
    }
    if (errorObj.status === 0) {
      return 'No hay conexión con el servidor. Verifica la IP, el Wi-Fi y el firewall.';
    }
    if (typeof errorObj.error === 'string' && errorObj.error.trim()) {
      return errorObj.error;
    }
    if (typeof errorObj.error === 'object' && errorObj.error !== null && 'message' in errorObj.error) {
      const msg = (errorObj.error as { message?: unknown }).message;
      if (typeof msg === 'string' && msg.trim()) {
        return msg;
      }
    }

    return `Error al iniciar sesión (código ${errorObj.status ?? 'desconocido'}).`;
  }
}