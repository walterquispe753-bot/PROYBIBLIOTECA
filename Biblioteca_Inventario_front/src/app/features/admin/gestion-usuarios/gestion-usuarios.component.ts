import { Component, Inject, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable, catchError, forkJoin, of, switchMap, throwError } from 'rxjs';
import { AuthService } from '../../auth/auth.service';
import { PersonaService } from '../../../core/services/persona.service';
import { RolesService } from '../../../core/services/roles.service';
import { SuccessNotificationService } from '../../../core/services/success-notification.service';

type PersonnelGender = 'Masculino' | 'Femenino';
type PersonnelTypeCode = 'a' | 'p';
type StatusFilter = 'activos' | 'bajas' | 'todos';

interface Personnel {
  // Código que identifica a la persona en el servidor.
  codper: number;
  // Número de identificación personal.
  cedula: string;
  // Nombres de la persona.
  names: string;
  // Apellido paterno de la persona.
  paternalSurname: string;
  // Apellido materno de la persona.
  maternalSurname: string;
  // Género de la persona, expresado como masculino o femenino.
  gender: PersonnelGender;
  // Tipo de personal o material asociado al registro.
  type: string;
  // Código de tipo de personal recibido del servidor.
  tipoper: string;
  // URL de la foto disponible para mostrar.
  photo: string | null;
  // Origen de la foto, antes de resolver una URL protegida.
  photoSource: string | null;
  // Números telefónicos asociados a la persona.
  phones: string[];
  // Indica si el registro está habilitado.
  active: boolean;
  // Indica si la persona tiene acceso al sistema.
  hasAccess: boolean;
}

@Component({
  selector: 'app-gestion-usuarios',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './gestion-usuarios.component.html',
  styleUrl: './gestion-usuarios.component.css'
})
export class GestionUsuariosComponent implements OnInit, OnDestroy {
  private readonly successNotification = inject(SuccessNotificationService);
  // Lista de personas preparada para mostrarse y filtrarse.
  protected personnel: Personnel[] = [];
  // URL temporales de fotos que se revocan al sustituirlas o destruir el componente.
  private readonly photoObjectUrls = new Map<number, string>();
  // Roles válidos disponibles para asignar acceso.
  protected roleOptions: string[] = [];
  // Texto de búsqueda actualmente aplicado.
  protected searchTerm = '';
  // Tipo de personal seleccionado para filtrar la lista.
  protected typeFilter = 'Todos';
  // Estado seleccionado para filtrar los registros.
  protected statusFilter: StatusFilter = 'activos';
  // Página actual de resultados.
  protected page = 1;
  // Cantidad de registros mostrados en cada página.
  protected readonly pageSize = 10;
  // Indica si el formulario de edición está abierto.
  protected editorOpen = false;
  // Indica si está abierto el diálogo para crear credenciales.
  protected accessModalOpen = false;
  // Persona a la que se asignarán credenciales.
  protected accessPerson: Personnel | null = null;
  // Nombre de usuario propuesto para la persona seleccionada.
  protected accessUsername = '';
  // Contraseña introducida para la cuenta nueva.
  protected accessPassword = '';
  // Repetición usada para confirmar la contraseña.
  protected accessPasswordRepeat = '';
  // Mensaje de validación o error al guardar las credenciales.
  protected accessErrorMessage = '';
  // Indica si se está registrando el acceso.
  protected accessSaving = false;
  // Indica si se solicita confirmar el guardado de la persona.
  protected saveConfirmationOpen = false;
  // Error mostrado al guardar una persona.
  protected saveErrorMessage = '';
  // Indica si está abierta la confirmación de baja.
  protected deleteConfirmationOpen = false;
  // Error mostrado al dar de baja una persona.
  protected deleteErrorMessage = '';
  // Indica si la baja está en curso.
  protected deleteSaving = false;
  // Indica si está abierta la confirmación de activación.
  protected enableConfirmationOpen = false;
  // Código de la persona que se está editando, o null al crear.
  protected editingCodper: number | null = null;
  // Código de persona cuya baja está pendiente.
  protected pendingDeleteCodper: number | null = null;
  // Código de persona cuya activación está pendiente.
  protected pendingEnableCodper: number | null = null;
  // Cédula introducida en el formulario de persona.
  protected draftCedula = '';
  // Nombres introducidos en el formulario de persona.
  protected draftNames = '';
  // Apellido paterno introducido en el formulario.
  protected draftPaternalSurname = '';
  // Apellido materno introducido en el formulario.
  protected draftMaternalSurname = '';
  // Género seleccionado para la persona en edición.
  protected draftGender: PersonnelGender = 'Masculino';
  // Código del tipo de personal seleccionado.
  protected draftType: PersonnelTypeCode = 'a';
  // Vista previa de la foto del borrador de persona.
  protected draftPhoto: string | null = null;
  
  // Archivo de imagen elegido para subir al servidor.
  protected selectedPhotoFile: File | null = null;

  // Teléfonos que se guardarán para la persona editada.
  protected draftPhones: string[] = [];
  // Número telefónico que se está escribiendo antes de añadirlo.
  protected phoneNumber = '';
  // Persona cuya ficha se muestra durante la impresión.
  protected printingPerson: Personnel | null = null;

  /** Inyecta los servicios de autenticación, personas y roles utilizados por la pantalla. */
  constructor(
    protected authService: AuthService,
    private personaService: PersonaService,
    @Inject(RolesService) private rolesService: RolesService
  ) {}

  /** Carga al iniciar la pantalla las personas y los roles disponibles. */
  ngOnInit(): void {
    this.cargarPersonas();
    this.cargarRoles();
  }

  /** Libera las URL temporales de fotos al destruir el componente. */
  ngOnDestroy(): void {
    this.clearPhotoObjectUrls();
  }

  /** Obtiene y combina personas, cédulas y teléfonos para construir la lista visible; maneja errores opcionales de datos y teléfonos. */
  cargarPersonas(): void {
    forkJoin({
      personas: this.personaService.getPersonas(),
      datos: this.personaService.getDatos().pipe(catchError(() => of([]))),
      telefonos: this.personaService.getTelefonos().pipe(catchError(() => of([])))
    }).subscribe({
      next: ({ personas, datos, telefonos }) => {
        // Mapa que relaciona el código de persona con su cédula.
        const ciByPerson = new Map<number, string>();
        // Mapa de teléfonos agrupados por código de persona.
        const phonesByPerson = new Map<number, string[]>();
        for (const dato of datos) {
          // Código de persona usado para relacionar los datos.
          const codper = dato.personas?.codper;
          if (codper != null && dato.ci != null) {
            ciByPerson.set(Number(codper), String(dato.ci));
          }
        }
        for (const telefono of telefonos) {
          // Datos del teléfono, ya sea anidado o en la raíz de la respuesta.
          const phoneData = telefono.id ?? telefono;
          // Código de persona usado para relacionar los datos.
          const codper = Number(phoneData.personas?.codper ?? phoneData.codper);
          // Número telefónico limpio recibido del servidor.
          const numero = String(phoneData.numero ?? '').trim();
          if (!Number.isFinite(codper) || !numero) continue;
          phonesByPerson.set(codper, [...(phonesByPerson.get(codper) ?? []), numero]);
        }

        this.clearPhotoObjectUrls();
        this.personnel = personas.map(p => {
          // Código de tipo de personal original recibido del servidor.
          const rawTipoper = String(p.tipoper ?? 'P');
          // Tipo de material procesado o seleccionado.
          const type = this.normalizeTipoPersonalLabel(rawTipoper) || 'Público';
          // URL de origen de la fotografía de la persona.
          const photoSource = this.personaService.getPhotoUrl(p.foto);
          
          // Indica si la foto requiere descargarse mediante el servicio protegido.
          const isProtectedUpload = photoSource?.includes('/uploads/') ?? false;

          return {
            codper: p.codper,
            cedula: ciByPerson.get(Number(p.codper)) ?? String(p.ci ?? p.cedula ?? ''),
            names: p.nombre || '',
            paternalSurname: p.ap || '',
            maternalSurname: p.am || '',
            gender: p.genero === 'M' ? 'Masculino' : 'Femenino',
            type,
            tipoper: rawTipoper,
            photo: isProtectedUpload ? null : photoSource,
            photoSource,
            phones: phonesByPerson.get(Number(p.codper)) ?? p.phones ?? [],
            active: p.estado === 1,
            hasAccess: false
          };
        });
        this.personnel.forEach(person => this.loadProtectedPhoto(person));
      },
      error: (err: unknown) => {
        console.error('Error al obtener la lista de personas:', err);
      }
    });
  }

  /** Carga y normaliza los roles admitidos, usando los roles de sesión como alternativa si falla el servicio. */
  cargarRoles(): void {
    this.rolesService.getRoles().subscribe({
      next: (roles) => {
        this.roleOptions = [...new Set(
          roles
            .map(r => r?.nombre)
            .filter((nombre): nombre is string => typeof nombre === 'string' && nombre.trim().length > 0)
            .map(nombre => this.normalizeRoleLabel(nombre))
            .filter((role): role is string => this.isValidRole(role))
        )];
      },
      error: (err: unknown) => {
        console.error('Error al cargar roles:', err);
        this.roleOptions = [...new Set(
          this.authService.currentRoles()
            .map(role => this.normalizeRoleLabel(role))
            .filter((role): role is string => this.isValidRole(role))
        )];
      }
    });
  }

  /** Proporciona los códigos y etiquetas de los tipos de personal para la vista. */
  /** Proporciona los códigos y etiquetas de tipos de personal disponibles. */
  get personnelTypes(): { code: PersonnelTypeCode; label: string }[] {
    return [
      { code: 'a', label: 'Administrativo' },
      { code: 'p', label: 'Público' }
    ];
  }

  /** Devuelve las opciones de filtro por tipo de personal. */
  /** Devuelve las opciones del filtro de tipo de personal. */
  get typeFilterOptions(): string[] {
    return ['Todos', 'Administrativo', 'Público'];
  }

  /** Filtra el personal por texto, tipo y estado según los filtros actuales. */
  /** Filtra el personal por búsqueda, tipo y estado. */
  get filteredPersonnel(): Personnel[] {
    // Texto de búsqueda normalizado para comparar sin diferencias de acentos o mayúsculas.
    const query = this.normalize(this.searchTerm.trim());
    return this.personnel.filter(person => {
      // Nombre completo normalizado que se usa para buscar a la persona.
      const fullName = this.normalize(`${person.names} ${person.paternalSurname} ${person.maternalSurname} ${person.cedula}`);
      // Indica si el nombre coincide con el texto de búsqueda.
      const matchesName = !query || fullName.includes(query);
      // Indica si el tipo coincide con el filtro seleccionado.
      const matchesType = this.typeFilter === 'Todos'
        || this.matchesRole(person, this.typeFilter);
      // Indica si el estado coincide con el filtro seleccionado.
      const matchesStatus = this.statusFilter === 'todos'
        || (this.statusFilter === 'activos' ? person.active : !person.active);
      return matchesName && matchesType && matchesStatus;
    });
  }

  /** Devuelve la página actual del personal filtrado. */
  /** Devuelve la página actual del personal filtrado. */
  get visiblePersonnel(): Personnel[] {
    // índice inicial del tramo correspondiente a la página actual.
    const start = (this.page - 1) * this.pageSize;
    return this.filteredPersonnel.slice(start, start + this.pageSize);
  }

  /** Calcula la cantidad de páginas necesarias para mostrar los resultados. */
  /** Calcula el total de páginas para los resultados actuales. */
  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredPersonnel.length / this.pageSize));
  }

  /** Genera los números de página disponibles. */
  /** Genera los números de página disponibles. */
  get pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, index) => index + 1);
  }

  /** Calcula el índice del primer resultado de la página actual. */
  /** Calcula la posición del primer registro de la página actual. */
  get firstItem(): number {
    return this.filteredPersonnel.length ? (this.page - 1) * this.pageSize + 1 : 0;
  }

  /** Calcula el índice del último resultado de la página actual. */
  /** Calcula la posición del último registro de la página actual. */
  get lastItem(): number {
    return Math.min(this.page * this.pageSize, this.filteredPersonnel.length);
  }

  /** Actualiza la búsqueda desde el campo del formulario y vuelve a la primera página; event aporta el valor ingresado. */
  onSearchInput(event: Event): void {
    this.searchTerm = (event.target as HTMLInputElement).value;
    this.page = 1;
  }

  /** Evita el envío del formulario y reinicia la paginación al aplicar filtros; event es el evento del formulario. */
  applyFilters(event: Event): void {
    event.preventDefault();
    this.page = 1;
  }

  /** Actualiza el filtro de tipo desde el selector y vuelve a la primera página; event contiene la selección. */
  onTypeChange(event: Event): void {
    this.typeFilter = (event.target as HTMLSelectElement).value;
    this.page = 1;
  }

  /** Establece el filtro de estado y reinicia la paginación; filter indica el estado elegido. */
  setStatusFilter(filter: StatusFilter): void {
    this.statusFilter = filter;
    this.page = 1;
  }

  /** Cambia a la página solicitada, limitada al intervalo válido; page es el número deseado. */
  setPage(page: number): void {
    this.page = Math.min(Math.max(page, 1), this.totalPages);
  }

  /** Inicializa un formulario vacío para registrar una persona. */
  openNewPerson(): void {
    this.editingCodper = null;
    this.draftCedula = '';
    this.draftNames = '';
    this.draftPaternalSurname = '';
    this.draftMaternalSurname = '';
    this.draftGender = 'Masculino';
    this.draftType = 'a';
    this.draftPhoto = null;
    this.selectedPhotoFile = null;
    this.draftPhones = [];
    this.phoneNumber = '';
    this.editorOpen = true;
  }

  /** Carga los datos de person en el formulario para modificar esa persona. */
  editPerson(person: Personnel): void {
    this.editingCodper = person.codper;
    this.draftCedula = person.cedula;
    this.draftNames = person.names;
    this.draftPaternalSurname = person.paternalSurname;
    this.draftMaternalSurname = person.maternalSurname;
    this.draftGender = person.gender;
    this.draftType = this.normalizeTipoPersonalCode(person.tipoper || person.type) || 'a';
    this.draftPhoto = person.photo;
    this.selectedPhotoFile = null;
    this.draftPhones = [...person.phones];
    this.phoneNumber = '';
    this.editorOpen = true;
  }

  /** Detiene el envío del formulario, limpia errores y abre la confirmación de guardado; event es el evento del formulario. */
  savePerson(event: Event): void {
    event.preventDefault();
    this.saveErrorMessage = '';
    this.saveConfirmationOpen = true;
  }

  /** Crea o actualiza la persona con los datos del borrador, validando la cédula y guardando teléfonos y foto. */
  confirmSavePerson(): void {
    // Datos de persona preparados para enviar al servicio.
    const record = {
      nombre: this.draftNames.trim(),
      ap: this.draftPaternalSurname.trim(),
      am: this.draftMaternalSurname.trim(),
      genero: this.draftGender === 'Masculino' ? 'M' : 'F',
      tipoper: this.draftType,
      estado: 1
    };

    if (this.editingCodper === null) {
      this.personaService.getDatos().pipe(
        switchMap(datos => {
          // Cédula normalizada para comprobar que no está repetida.
          const cedula = this.normalizeCedula(this.draftCedula);
          // Indica si la cédula ya existe en los datos cargados.
          const cedulaRegistrada = datos.some(dato => this.normalizeCedula(String(dato.ci ?? '')) === cedula);
          if (cedulaRegistrada) {
            return throwError(() => new Error('La cédula ya está registrada.'));
          }

          return this.personaService.getPersonas().pipe(
            switchMap(personas => {
              // Código de persona usado para relacionar los datos.
              const codper = personas.reduce((max, persona) => Math.max(max, Number(persona.codper) || 0), 0) + 1;
              return this.personaService.crearPersona({ ...record, codper }, this.selectedPhotoFile || undefined);
            }),
            switchMap(persona => this.personaService.crearDatos({
              ci: Number(this.draftCedula),
              personas: { codper: persona.codper }
            }).pipe(
              switchMap(() => this.draftPhones.length
                ? this.personaService.actualizarParcial(persona.codper, record, this.draftPhones)
                : of(null))
            ))
          );
        })
      ).subscribe({
        next: () => {
          this.cargarPersonas();
          this.cerrarModal();
        },
        error: (err: unknown) => {
          console.error('Error al crear persona:', err);
          // Respuesta recibida del servidor.
          const response = err as { error?: { message?: string }; message?: string };
          this.saveErrorMessage = response.error?.message ?? response.message ?? 'No se pudo guardar la persona. Verifica los datos e inténtalo de nuevo.';
        }
      });
    } else {
      // Código de persona usado para relacionar los datos.
      const codper = this.editingCodper;

      this.personaService.actualizarParcial(
        codper,
        record,
        this.draftPhones,
        this.selectedPhotoFile || undefined
      ).subscribe({
        next: () => {
          this.successNotification.show();
          this.cargarPersonas();
          this.cerrarModal();
        },
        error: (err: unknown) => {
          console.error('Error al actualizar persona:', err);
          // Respuesta recibida del servidor.
          const response = err as { error?: { message?: string }; message?: string };
          this.saveErrorMessage = response.error?.message ?? response.message ?? 'No se pudieron guardar los cambios de la persona.';
        }
      });
    }
  }

  /** Guarda el código codper de la persona y abre la confirmación de baja. */
  deletePerson(codper: number): void {
    this.pendingDeleteCodper = codper;
    this.deleteErrorMessage = '';
    this.deleteConfirmationOpen = true;
  }

  /** Da de baja la persona y su usuario asociado, mostrando el resultado de la operación. */
  confirmDeletePerson(): void {
    // Código de persona usado para relacionar los datos.
    const codper = this.pendingDeleteCodper;
    if (codper === null) return;

    this.deleteSaving = true;
    this.deleteErrorMessage = '';
    this.updatePersonAndUserStatus(codper, 0).subscribe({
      next: () => {
        this.successNotification.show();
        this.deleteSaving = false;
        this.cancelDeletePerson();
        this.cargarPersonas();
      },
      error: (err: unknown) => {
        console.error('Error al eliminar persona:', err);
        // Respuesta recibida del servidor.
        const response = err as { error?: { message?: string }; message?: string };
        this.deleteErrorMessage = response.error?.message ?? response.message ?? 'No se pudo actualizar el estado de la persona y su usuario.';
        this.deleteSaving = false;
      }
    });
  }

  /** Cierra la confirmación de baja y limpia su código pendiente si no hay una operación en curso. */
  cancelDeletePerson(): void {
    if (this.deleteSaving) return;
    this.deleteConfirmationOpen = false;
    this.pendingDeleteCodper = null;
    this.deleteErrorMessage = '';
  }

  /** Guarda el código codper de la persona y solicita confirmar su activación. */
  activatePerson(codper: number): void {
    this.pendingEnableCodper = codper;
    this.enableConfirmationOpen = true;
  }

  /** Activa la persona y su usuario asociado y actualiza la lista al finalizar. */
  confirmEnablePerson(): void {
    // Código de persona usado para relacionar los datos.
    const codper = this.pendingEnableCodper;
    if (codper === null) return;

    this.updatePersonAndUserStatus(codper, 1).subscribe({
      next: () => {
        this.successNotification.show();
        this.cancelEnablePerson();
        this.cargarPersonas();
      },
      error: (err: unknown) => {
        console.error('Error al activar persona y usuario:', err);
        this.cancelEnablePerson();
      }
    });
  }

  /** Cierra la confirmación de activación y elimina el código pendiente. */
  cancelEnablePerson(): void {
    this.enableConfirmationOpen = false;
    this.pendingEnableCodper = null;
  }

  /** Actualiza el estado de la persona y, si existe, el de su usuario; codper identifica la persona y status es 0 (baja) o 1 (activa). */
  private updatePersonAndUserStatus(codper: number, status: 0 | 1): Observable<unknown> {
    // Operación que actualiza el estado de la persona identificada.
    const updatePerson = () => this.personaService.actualizarParcial(codper, { estado: status }, []);
    return this.personaService.getUsuarios().pipe(
      switchMap(users => {
        // Cuenta vinculada a la persona, si existe.
        const user = users.find(item => Number(item.personas?.codper) === codper);
        if (!user) return updatePerson();

        return this.personaService.actualizarUsuarioParcial(user.login, { estado: status }).pipe(
          switchMap(() => updatePerson())
        );
      })
    );
  }

  /** Prepara el formulario de credenciales para la persona seleccionada. */
  toggleAccess(person: Personnel): void {
    this.accessPerson = person;
    this.accessUsername = '';
    this.accessPassword = '';
    this.accessPasswordRepeat = '';
    this.accessErrorMessage = '';
    this.accessModalOpen = true;
  }

  /** Cierra el diálogo de acceso y limpia la persona seleccionada cuando no se está guardando. */
  closeAccessModal(): void {
    if (this.accessSaving) return;
    this.accessModalOpen = false;
    this.accessPerson = null;
  }

  /** Valida y registra las credenciales para la persona seleccionada; event es el envío del formulario. */
  saveAccess(event: Event): void {
    event.preventDefault();
    // Persona procesada o seleccionada en esta operación.
    const person = this.accessPerson;
    if (!person) return;

    if (this.accessPassword !== this.accessPasswordRepeat) {
      this.accessErrorMessage = 'Las contraseñas no coinciden.';
      return;
    }

    this.accessSaving = true;
    this.accessErrorMessage = '';
    this.authService.register({
      login: this.accessUsername.trim(),
      passwd: this.accessPassword,
      estado: 1,
      codper: person.codper
    }).subscribe({
      next: () => {
        this.personnel = this.personnel.map(item => item.codper === person.codper
          ? { ...item, hasAccess: true }
          : item);
        this.accessSaving = false;
        this.closeAccessModal();
      },
      error: (err: unknown) => {
        // Respuesta recibida del servidor.
        const response = err as { error?: { message?: string }; message?: string };
        this.accessErrorMessage = response.error?.message ?? response.message ?? 'No se pudieron guardar los datos de acceso.';
        this.accessSaving = false;
      }
    });
  }

  /** Ñade el teléfono ingresado al borrador si no está vacío y limpia el campo. */
  addPhone(): void {
    // Número telefónico recortado que se añadirá al borrador.
    const phone = this.phoneNumber.trim();
    if (!phone) return;
    this.draftPhones = [...this.draftPhones, phone];
    this.phoneNumber = '';
  }

  /** Elimina del borrador el teléfono ubicado en index. */
  removePhone(index: number): void {
    this.draftPhones = this.draftPhones.filter((_, phoneIndex) => phoneIndex !== index);
  }

  /** Valida la imagen elegida, prepara su nombre y muestra una vista previa; event contiene el archivo seleccionado. */
  onPhotoSelected(event: Event): void {
    // Control de archivo HTML que produjo el evento.
    const input = event.target as HTMLInputElement;
    // Archivo seleccionado por el usuario.
    const file = input.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    
    // Archivo de imagen con el nombre ajustado para la carga.
    const photoFile = this.limitarNombreFoto(file);
    this.selectedPhotoFile = photoFile;

    // Lector que genera la vista previa de la imagen.
    const reader = new FileReader();
    reader.onload = () => this.draftPhoto = reader.result as string;
    reader.readAsDataURL(photoFile);
  }

  /** Devuelve file sin cambios o con un nombre acortado que conserva una extensión válida. */
  private limitarNombreFoto(file: File): File {
    // Caracteres del nombre original del archivo.
    const name = Array.from(file.name);
    if (name.length <= 40) return file;

    // Posición del punto que inicia la extensión del archivo.
    const extensionIndex = name.lastIndexOf('.');
    // Caracteres de la extensión original del archivo.
    const extension = extensionIndex > 0 ? name.slice(extensionIndex) : [];
    // Extensión que se conservará si cabe en el límite.
    const keptExtension = extension.length < 40 ? extension : [];
    // Nombre del archivo sin la extensión que se conservará.
    const baseName = keptExtension.length ? name.slice(0, extensionIndex) : name;
    // Nombre final del archivo dentro del límite permitido.
    const shortenedName = [
      ...baseName.slice(0, 40 - keptExtension.length),
      ...keptExtension
    ].join('');

    return new File([file], shortenedName, {
      type: file.type,
      lastModified: file.lastModified
    });
  }

  /** Prepara e inicia la impresión de la ficha de person. */
  printPerson(person: Personnel): void {
    this.printingPerson = person;
    setTimeout(() => {
      window.print();
    }, 150);

    // Manejador que limpia la persona de impresión tras terminar.
    const afterPrintHandler = () => {
      this.printingPerson = null;
      window.removeEventListener('afterprint', afterPrintHandler);
    };
    window.addEventListener('afterprint', afterPrintHandler);
  }

  /** Cancela la edición y cierra el formulario. */
  cancelEditor(): void {
    this.cerrarModal();
  }

  /** Cierra el editor y descarta el archivo de foto pendiente. */
  private cerrarModal(): void {
    this.saveConfirmationOpen = false;
    this.editorOpen = false;
    this.selectedPhotoFile = null;
  }

  /** Compara el tipo de person con selectedRole usando etiquetas normalizadas. */
  private matchesRole(person: Personnel, selectedRole: string): boolean {
    // Tipo elegido convertido a su etiqueta canónica.
    const normalizedSelected = this.normalizeTipoPersonalLabel(selectedRole);
    if (!normalizedSelected || normalizedSelected === 'Todos') {
      return true;
    }

    // Tipo canónico asignado a la persona.
    const personType = this.normalizeTipoPersonalLabel(person.tipoper || person.type);
    return personType === normalizedSelected;
  }

  /** Convierte los alias conocidos de tipo de personal en una etiqueta canónica. */
  private normalizeTipoPersonalLabel(value: string): string {
    // Texto normalizado para resolver un alias o hacer una comparación.
    const normalized = this.normalize(value || '').replace(/\s+/g, '');

    if (!normalized) {
      return '';
    }

    if (['a', 'administrativo', 'administrativa', 'administrativos', 'administrativas', 'admin'].includes(normalized)) {
      return 'Administrativo';
    }

    if (['p', 'publica', 'publico', 'publicas', 'publicos', 'public'].includes(normalized)) {
      return 'Público';
    }

    return '';
  }

  /** Obtiene el código corto del tipo de personal a partir de value. */
  private normalizeTipoPersonalCode(value: string): PersonnelTypeCode | '' {
    // Etiqueta canónica obtenida para el tipo.
    const label = this.normalizeTipoPersonalLabel(value);
    return label === 'Administrativo' ? 'a' : label === 'Público' ? 'p' : '';
  }

  /** Quita espacios y ceros iniciales de la cédula para comparaciones consistentes. */
  private normalizeCedula(value: string): string {
    return value.trim().replace(/^0+(?=\d)/, '');
  }

  /** Descarga la foto protegida de person y actualiza sus vistas con una URL temporal. */
  private loadProtectedPhoto(person: Personnel): void {
    // URL de origen de la fotografía de la persona.
    const photoSource = person.photoSource;
    if (!photoSource?.includes('/uploads/')) return;

    this.personaService.getFoto(photoSource).subscribe({
      next: blob => {
        // URL temporal anterior que debe revocarse antes de reemplazarla.
        const previousUrl = this.photoObjectUrls.get(person.codper);
        if (previousUrl) URL.revokeObjectURL(previousUrl);

        // URL temporal creada para mostrar el contenido de la foto.
        const objectUrl = URL.createObjectURL(blob);
        this.photoObjectUrls.set(person.codper, objectUrl);
        this.personnel = this.personnel.map(current =>
          current.codper === person.codper && current.photoSource === photoSource
            ? { ...current, photo: objectUrl }
            : current
        );
        if (this.editingCodper === person.codper && !this.selectedPhotoFile) {
          this.draftPhoto = objectUrl;
        }
        if (this.printingPerson?.codper === person.codper) {
          this.printingPerson = { ...this.printingPerson, photo: objectUrl };
        }
      },
      error: (err: unknown) => console.error('Error al cargar la foto de la persona:', err)
    });
  }

  /** Revoca todas las URL temporales de fotos y vacía el registro. */
  private clearPhotoObjectUrls(): void {
    this.photoObjectUrls.forEach(url => URL.revokeObjectURL(url));
    this.photoObjectUrls.clear();
  }

  /** Determina si value representa un rol utilizable, descartando etiquetas genéricas. */
  private isValidRole(value: string): boolean {
    // Texto normalizado para resolver un alias o hacer una comparación.
    const normalized = this.normalize(value);
    if (!normalized || normalized.length <= 1) {
      return false;
    }

    // Roles genéricos que no deben ofrecerse como asignables.
    const invalid = ['p', 'personal', 'usuario', 'user', 'rol', 'roles'];
    return !invalid.includes(normalized);
  }

  /** Normaliza los alias de roles conocidos y conserva otros nombres legibles. */
  private normalizeRoleLabel(value: string): string {
    // Texto normalizado para resolver un alias o hacer una comparación.
    const normalized = this.normalize(value);

    if (normalized === 'a' || normalized === 'admin' || normalized === 'administrador') {
      return 'ADMINISTRADOR';
    }

    if (normalized === 'c' || normalized === 'cli' || normalized === 'cliente' || normalized === 'client') {
      return 'CLIENTE';
    }

    if (normalized === 'bibliotecario' || normalized === 'biblio' || normalized === 'bibliotecarios') {
      return 'BIBLIOTECARIO';
    }

    // Nombre de rol recortado que se conserva como alternativa.
    const cleaned = value.trim();
    return cleaned;
  }

  /** Quita diacríticos y prefijos de rol, y convierte value a minúsculas para búsquedas y comparaciones. */
  private normalize(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/^ROLE[_\s-]*/i, '')
      .trim()
      .toLocaleLowerCase('es');
  }
}