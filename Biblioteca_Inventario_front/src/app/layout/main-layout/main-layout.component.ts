import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { LoginComponent } from '../../features/auth/login/login.component';
import { AuthService } from '../../features/auth/auth.service';
import { PersonaService } from '../../core/services/persona.service';
import { catchError, of } from 'rxjs';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, LoginComponent, CommonModule],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.css'
})
export class MainLayoutComponent implements OnInit, OnDestroy {
  // Indica si la barra lateral está visible.
  protected sidebarOpen = false;
  // Indica si el menú de personal está desplegado.
  protected personalMenuOpen = false;
  // Indica si el menú de libros está desplegado.
  protected booksMenuOpen = false;
  // Indica si el menú de servicios está desplegado.
  protected servicesMenuOpen = false;
  // Indica si el diálogo de inicio de sesión está visible.
  protected loginModalOpen = false;
  // Indica si el diálogo de conexión está visible.
  protected connectionModalOpen = false;
  // Mensaje opcional mostrado en el diálogo de conexión.
  protected connectionNotice = '';

  // URL temporal de la foto, conservada para poder liberarla al terminar.
  private profilePhotoObjectUrl: string | null = null;

  // Inyecta los servicios de autenticación, navegación y datos de personas.
  constructor(
    // authService consulta y actualiza la sesión y sus permisos.
    protected authService: AuthService,
    // router permite inspeccionar y cambiar la ruta activa.
    private router: Router,
    // personaService obtiene la foto asociada al usuario.
    private personaService: PersonaService
  ) {}

  // Inicializa el menú de libros según la ruta actual y solicita la foto del perfil.
  ngOnInit(): void {
    this.booksMenuOpen =
      this.router.url.startsWith('/libros/') &&
      !this.router.url.startsWith('/libros/prestamos-ej');
    this.servicesMenuOpen =
      this.router.url.startsWith('/servicios') ||
      this.router.url.startsWith('/libros/prestamos-ej');
    this.loadProfilePhoto();
  }

  // Libera la URL temporal de la foto al destruir el componente.
  ngOnDestroy(): void {
    this.revokeProfilePhotoUrl();
  }

  // Carga la foto del usuario autenticado y descarta respuestas de otra sesión.
  private loadProfilePhoto(): void {
    if (!this.authService.isLoggedIn() || typeof sessionStorage === 'undefined') return;

    // username identifica al usuario para solicitar su foto y validar la respuesta.
    const username = sessionStorage.getItem('username')?.toLocaleLowerCase();
    if (!username) return;

    this.personaService.getUserPhoto(username).pipe(
      // Ante un fallo de red, registra el error y continúa sin foto.
      catchError((err: unknown) => {
        // err contiene el fallo devuelto al solicitar la foto.
        console.error('Error al cargar la foto del perfil:', err);
        return of(null);
      })
    ).subscribe(photoUrl => {
      // photoUrl es la dirección de la imagen recibida, o null si no está disponible.
      // currentUsername comprueba que la respuesta siga perteneciendo a la sesión activa.
      const currentUsername = typeof sessionStorage === 'undefined'
        ? null
        : sessionStorage.getItem('username')?.toLocaleLowerCase();
      if (!this.authService.isLoggedIn() || currentUsername !== username) {
        if (photoUrl?.startsWith('blob:')) URL.revokeObjectURL(photoUrl);
        return;
      }

      this.revokeProfilePhotoUrl();
      this.profilePhotoObjectUrl = photoUrl?.startsWith('blob:') ? photoUrl : null;
      this.authService.setProfilePhoto(photoUrl);
    });
  }

  // Revoca la URL blob guardada y limpia la referencia local.
  private revokeProfilePhotoUrl(): void {
    if (!this.profilePhotoObjectUrl) return;
    URL.revokeObjectURL(this.profilePhotoObjectUrl);
    this.profilePhotoObjectUrl = null;
  }

  // Atiende la autenticación correcta cerrando el aviso y cargando la foto.
  handleAuthenticated(): void {
    this.closeConnectionModal();
    this.loadProfilePhoto();
  }

  // Actualiza el rol desde el selector y ajusta los menús permitidos.
  // event proporciona el selector y su valor con el rol elegido.
  onRoleChange(event: Event): void {
    // selectElement representa el control del formulario; selectedRole es su valor.
    const selectElement = event.target as HTMLSelectElement;
    const selectedRole = selectElement.value;
    this.authService.setRole(selectedRole);

    // Determina si el nuevo rol conserva el acceso al menú de personal.
    const canManagePersonnel = this.authService.currentMenus().some(
      // menu es el nombre de una sección habilitada para el rol actual.
      menu => menu.trim().toLocaleLowerCase('es') === 'personal'
    );
    if (this.router.url.startsWith('/admin') && !canManagePersonnel) {
      this.personalMenuOpen = false;
      this.sidebarOpen = false;
      void this.router.navigateByUrl('/', { replaceUrl: true });
    }
    // menu representa cada sección disponible al comprobar el acceso a libros.
    if (!this.authService.currentMenus().some(menu => menu.trim().toLocaleLowerCase('es') === 'libros')) {
      this.booksMenuOpen = false;
    }
    if (!this.authService.currentMenus().some(menu => menu.trim().toLocaleLowerCase('es') === 'servicios')) {
      this.servicesMenuOpen = false;
    }
  }

  // Devuelve los roles disponibles para el usuario autenticado.
  getUserRoles(): string[] {
    return this.authService.getUserRoles();
  }

  // Muestra el diálogo de inicio de sesión.
  openLoginModal(): void {
    this.loginModalOpen = true;
  }

  // Oculta el diálogo de inicio de sesión.
  closeLoginModal(): void {
    this.loginModalOpen = false;
  }

  // Limpia la foto y los menús al cerrar sesión y vuelve a la página inicial.
  handleDisconnect(): void {
    this.revokeProfilePhotoUrl();
    this.closeLoginModal();
    this.personalMenuOpen = false;
    this.sidebarOpen = false;
    void this.router.navigateByUrl('/');
  }

  // Abre el diálogo de conexión con un mensaje opcional.
  // message contiene el aviso que se mostrará; si se omite, queda vacío.
  openConnectionModal(message: string | null = null): void {
    this.loginModalOpen = false;
    this.connectionModalOpen = true;
    this.connectionNotice = message ?? '';
  }

  // Cierra el diálogo de conexión y borra su aviso.
  closeConnectionModal(): void {
    this.connectionModalOpen = false;
    this.connectionNotice = '';
  }

  // Invierte la visibilidad de la barra lateral.
  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  // Invierte la visibilidad del menú de personal.
  togglePersonalMenu(): void {
    this.personalMenuOpen = !this.personalMenuOpen;
  }

  // Invierte la visibilidad del menú de libros.
  toggleBooksMenu(): void {
    this.booksMenuOpen = !this.booksMenuOpen;
  }

  // Invierte la visibilidad del menú de servicios.
  toggleServicesMenu(): void {
    this.servicesMenuOpen = !this.servicesMenuOpen;
  }

  // Cierra la barra lateral cuando la ventana cambia de tamaño.
  // event permite consultar la ventana y el ancho actual del viewport.
  @HostListener('window:resize', ['$event'])
  onWindowResize(event: UIEvent): void {
    // viewport es la ventana que originó el evento de redimensionamiento.
    const viewport = event.target as Window;
    if (viewport.innerWidth <= 650) {
      this.sidebarOpen = false;
    }
  }

  // Oculta la barra lateral cuando la ventana pierde el foco.
  @HostListener('window:blur')
  onWindowBlur(): void {
    this.sidebarOpen = false;
  }

  // Cierra explícitamente la barra lateral.
  closeSidebar(): void {
    this.sidebarOpen = false;
  }
}