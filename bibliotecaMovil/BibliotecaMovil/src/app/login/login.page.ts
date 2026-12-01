import { CommonModule } from '@angular/common';
import type { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonContent, IonInput, IonSpinner, NavController } from '@ionic/angular';
import type { ViewDidEnter, ViewWillEnter } from '@ionic/angular';
import { TimeoutError } from 'rxjs';

import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonButton, IonContent, IonInput, IonSpinner],
})
export class LoginPage implements ViewWillEnter, ViewDidEnter {
  protected username = '';
  protected password = '';
  protected loading = false;
  protected errorMessage = '';

  private readonly authService = inject(AuthService);
  private readonly navCtrl = inject(NavController);

  ionViewWillEnter(): void {
    this.reiniciarFormulario();
  }

  ionViewDidEnter(): void {
    this.loading = false;
  }

  private reiniciarFormulario(): void {
    this.username = '';
    this.password = '';
    this.loading = false;
    this.errorMessage = '';
  }

  onLogin(): void {
    if (this.loading) return;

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
        this.navCtrl
          .navigateRoot('/prestamos')
          .then((navigated) => {
            if (!navigated) {
              this.errorMessage = 'No se pudo abrir la sección de préstamos.';
            }
          })
          .catch((error: unknown) => {
            console.error('No se pudo navegar a préstamos:', error);
            this.errorMessage = 'No se pudo abrir la sección de préstamos.';
          });
      },
      error: (err: HttpErrorResponse | TimeoutError) => {
        this.loading = false;
        if (err instanceof TimeoutError) {
          this.errorMessage = 'El servidor tardó demasiado en responder. Intenta nuevamente.';
          return;
        }
        const backendMsg = err.error?.message;
        this.errorMessage = backendMsg || 'Usuario o contraseña incorrectos.';
      },
    });
  }
}