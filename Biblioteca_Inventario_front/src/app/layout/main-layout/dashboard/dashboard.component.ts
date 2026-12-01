import { Component, HostListener } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../features/auth/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
// Componente independiente que presenta el panel principal de la biblioteca.
export class DashboardComponent {
  protected loginPromptOpen = false;

  constructor(protected authService: AuthService) {}

  handleCatalogShortcut(): void {
    if (!this.authService.isLoggedIn()) {
      this.loginPromptOpen = true;
    }
  }

  closeLoginPrompt(): void {
    this.loginPromptOpen = false;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeLoginPrompt();
  }
}