import { CommonModule } from '@angular/common';
import type { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonInput, IonSpinner } from '@ionic/angular';

import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonButton, IonContent, IonInput, IonSpinner],
})
export class LoginPage {
  protected username = '';
  protected password = '';
  protected loading = false;
  protected errorMessage = '';

  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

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
        this.router
          .navigateByUrl('/prestamos')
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

      //metodo para manejar el error de login
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        const backendMsg = err.error?.message;
        this.errorMessage = backendMsg || 'Usuario o contraseña incorrectos.';
      },
    });
  }
}
