import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap, throwError } from 'rxjs';
import { AuthService } from '../auth.service';
import { PersonaService } from '../../../core/services/persona.service';
import { SuccessNotificationService } from '../../../core/services/success-notification.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
/** Administra el inicio de sesión y la actualización de la foto del perfil. */
export class LoginComponent implements OnInit, OnDestroy {
  private readonly successNotification = inject(SuccessNotificationService);
  /** Indica si el formulario se muestra como parte de un flujo de conexión. */
  @Input() connectionMode = false;
  /** Mensaje inicial que puede proporcionar el componente contenedor. */
  @Input() initialMessage = '';
  /** Solicita al contenedor iniciar la conexión, opcionalmente con un mensaje. */
  @Output() connectRequested = new EventEmitter<string | null>();
  /** Notifica que el usuario inició sesión correctamente. */
  @Output() authenticated = new EventEmitter<void>();
  /** Notifica que se canceló el flujo de conexión. */
  @Output() cancelled = new EventEmitter<void>();
  /** Notifica que se cerró una sesión activa. */
  @Output() disconnected = new EventEmitter<void>();

  /** Formulario reactivo con las credenciales de acceso. */
  loginForm: FormGroup;
  /** Mensaje de error mostrado en el formulario. */
  errorMessage: string = '';
  /** URL o contenido de la foto visible del perfil. */
  profileImage: string | null = null;
  /** Controla la visibilidad del diálogo para cambiar la foto. */
  protected photoModalOpen = false;
  /** Nombre del archivo seleccionado para la foto. */
  protected selectedPhotoName = '';
  /** Vista previa de la foto pendiente de guardar. */
  protected pendingProfileImage: string | null = null;
  /** Error relacionado con la selección o el guardado de la foto. */
  protected profilePhotoError = '';
  /** Indica que la actualización de la foto está en curso. */
  protected profilePhotoSaving = false;
  /** Archivo local pendiente de enviar al servicio. */
  private pendingProfileFile: File | null = null;
  /** URL temporal creada para la foto de perfil y que debe liberarse. */
  private profilePhotoObjectUrl: string | null = null;

  /** Inyecta dependencias y construye el formulario con credenciales obligatorias. */
  constructor(
    /** Herramienta para crear controles y grupos reactivos. */
    private fb: FormBuilder,
    /** Servicio que administra la sesión y sus datos. */
    protected authService: AuthService,
    /** Navegador utilizado después de autenticar al usuario. */
    private router: Router,
    /** Servicio para consultar personas y actualizar su foto. */
    private personaService: PersonaService
  ) {
    this.loginForm = this.fb.group({
      login: ['', [Validators.required]],
      passwd: ['', [Validators.required]]
    });
  }

  /** Carga la fotografía del usuario actual al iniciar el componente. */
  ngOnInit(): void {
    if (!this.authService.isLoggedIn() || typeof sessionStorage === 'undefined') return;

    // Login normalizado guardado por la sesión activa.
    const username = sessionStorage.getItem('username')?.toLocaleLowerCase();
    if (!username) return;

    // Recupera la foto y convierte errores de consulta en una foto vacía.
    this.personaService.getUserPhoto(username).pipe(
      // Error de consulta que se registra y se trata como ausencia de foto.
      catchError((err: unknown) => {
        console.error('Error al cargar la foto del perfil:', err);
        return of(null);
      })
    // Guarda la URL visible y conserva la URL temporal para poder liberarla.
    ).subscribe(photoUrl => {
      this.profileImage = photoUrl;
      this.profilePhotoObjectUrl = photoUrl?.startsWith('blob:') ? photoUrl : null;
    });
  }

  /** Libera la URL temporal de la foto al destruir el componente. */
  ngOnDestroy(): void {
    if (this.profilePhotoObjectUrl) URL.revokeObjectURL(this.profilePhotoObjectUrl);
  }

  /** Valida las credenciales y gestiona el resultado del intento de acceso. */
  onSubmit(): void {
    this.errorMessage = '';
    this.initialMessage = '';

    // Detiene el envío si faltan campos requeridos y muestra sus validaciones.
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    // Valores actuales del formulario, incluyendo todos sus controles.
    const credentials = this.loginForm.getRawValue();

    // Procesa la respuesta de autenticación y muestra errores de acceso.
    this.authService.login(credentials).subscribe({
      next: (res) => {
        // Respuesta del backend que puede incluir el token de sesión.
        // El backend puede devolver el token bajo cualquiera de estos nombres.
        const token = res?.jwt ?? res?.token;

        if (!token) {
          this.errorMessage = 'Usuario o contraseña incorrectos';
          this.loginForm.get('passwd')?.reset('');
          this.loginForm.get('passwd')?.markAsUntouched();
          return;
        }

        this.authenticated.emit();
        this.router.navigate(['/']);
      },
      error: (err) => {
        if (this.authService.isLoggedIn()) {
          this.errorMessage = 'Iniciaste sesión, pero no se pudieron cargar los menús asignados.';
        } else if (err.error && err.error.message) {
          // Captura el mensaje personalizado del backend (cuenta inactiva, persona inactiva, etc.)
          this.errorMessage = err.error.message;
        } else {
          this.errorMessage = 'Usuario o contraseña incorrectos';
        }
        
        this.loginForm.get('passwd')?.reset('');
        this.loginForm.get('passwd')?.markAsUntouched();
      }
    });
  }

  /** Cierra la sesión activa o solicita al contenedor iniciar una conexión. */
  submitProfile(): void {
    if (this.authService.isLoggedIn()) {
      this.authService.logout();
      this.disconnected.emit();
      return;
    }

    this.connectRequested.emit(null);
  }

  /** Notifica al componente contenedor que se canceló la conexión. */
  cancelConnection(): void {
    this.cancelled.emit();
  }

  /** Solicita autenticación antes de permitir cambiar la foto del perfil. */
  requestPhotoLogin(): void {
    this.connectRequested.emit('Inicie sesion para cambiar la foto de perfil');
  }

  /** Abre el diálogo y limpia cualquier selección o error anterior. */
  openPhotoModal(): void {
    this.selectedPhotoName = '';
    this.pendingProfileImage = null;
    this.pendingProfileFile = null;
    this.profilePhotoError = '';
    this.photoModalOpen = true;
  }

  /** Cierra el diálogo y descarta la selección si no hay un guardado en curso. */
  closePhotoModal(): void {
    if (this.profilePhotoSaving) return;
    this.photoModalOpen = false;
    this.selectedPhotoName = '';
    this.pendingProfileImage = null;
    this.pendingProfileFile = null;
    this.profilePhotoError = '';
  }

  /** Persiste la nueva foto junto con los datos asociados a la persona actual. */
  applyPhoto(): void {
    // Archivo original necesario para enviar la foto al servicio.
    const file = this.pendingProfileFile;
    // Vista previa que se mostrará cuando el guardado concluya.
    const preview = this.pendingProfileImage;
    // Cuenta actual normalizada; puede no estar disponible durante SSR.
    const username = typeof sessionStorage === 'undefined'
      ? null
      : sessionStorage.getItem('username')?.toLocaleLowerCase();

    // Evita guardar sin datos completos o duplicar un guardado existente.
    if (!file || !preview || !username || this.profilePhotoSaving) return;

    this.profilePhotoSaving = true;
    this.profilePhotoError = '';

    // Resuelve la persona, recopila sus datos y teléfonos y envía la actualización.
    this.personaService.getUsuarios().pipe(
      // Encuentra el código de persona asociado a la cuenta autenticada.
      map(usuarios => usuarios.find(user => String(user.login ?? '').toLocaleLowerCase() === username)?.personas?.codper),
      switchMap(codper => {
        if (codper == null) {
          return throwError(() => new Error('No se encontró la persona asociada a esta sesión.'));
        }

        return forkJoin({
          personas: this.personaService.getPersonas(),
          telefonos: this.personaService.getTelefonos()
        }).pipe(
          // Recupera en paralelo los registros necesarios para el DTO de actualización.
          map(({ personas, telefonos }) => {
            // Datos actuales de la persona para conservar sus campos al actualizar.
            const persona = personas.find(item => Number(item.codper) === Number(codper));
            if (!persona) throw new Error('No se encontraron los datos de la persona.');

            // Teléfonos limpios que pertenecen a la persona identificada.
            const phones = telefonos.flatMap(telefono => {
              // Registro de teléfono que puede tener sus datos anidados en id.
              const phoneData = telefono.id ?? telefono;
              // Código de persona y número extraídos del registro.
              const phoneCodper = Number(phoneData.personas?.codper ?? phoneData.codper);
              const numero = String(phoneData.numero ?? '').trim();
              return phoneCodper === Number(codper) && numero ? [numero] : [];
            });

            return { codper: Number(codper), persona, phones };
          }),
          // Envía los datos actuales y la foto nueva en una actualización parcial.
          switchMap(({ codper: personId, persona, phones }) => this.personaService.actualizarParcial(
            personId,
            {
              nombre: persona.nombre,
              ap: persona.ap,
              am: persona.am,
              genero: persona.genero,
              tipoper: persona.tipoper,
              estado: persona.estado
            },
            phones,
            file
          ))
        );
      })
    ).subscribe({
      next: () => {
        // Descarta la URL previa y publica la nueva foto en la vista y la sesión.
        if (this.profilePhotoObjectUrl) URL.revokeObjectURL(this.profilePhotoObjectUrl);
        this.profilePhotoObjectUrl = null;
        this.profileImage = preview;
        this.authService.setProfilePhoto(preview);
        this.successNotification.show();
        this.profilePhotoSaving = false;
        this.closePhotoModal();
      },
      error: (err: unknown) => {
        // Error de transporte o del API durante la actualización.
        console.error('Error al actualizar la foto del perfil:', err);
        // Usa primero el mensaje del API y luego el error local como alternativa.
        const response = err as { error?: { message?: string }; message?: string };
        this.profilePhotoError = response.error?.message ?? response.message ?? 'No se pudo guardar la foto. Inténtalo de nuevo.';
        this.profilePhotoSaving = false;
      }
    });
  }

  /** Guarda el archivo elegido y genera una vista previa en formato de datos. */
  /** @param event Evento de cambio del control de selección de archivo. */
  onPhotoSelected(event: Event): void {
    // Control HTML que contiene los archivos seleccionados por el usuario.
    const input = event.target as HTMLInputElement;
    // Primer archivo seleccionado; no se modifica el estado si no hay archivo.
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    this.pendingProfileFile = file;
    this.selectedPhotoName = file.name;
    this.profilePhotoError = '';
    // Lector que transforma el archivo local en una URL para la vista previa.
    const reader = new FileReader();
    reader.onload = () => {
      this.pendingProfileImage = reader.result as string;
    };
    reader.readAsDataURL(file);
  }
}