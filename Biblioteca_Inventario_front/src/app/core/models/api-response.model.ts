/** Estructura común de las respuestas del API, con datos de tipo variable. */
export interface ApiResponse<T> {
  /** Contenido devuelto por el servidor. */
  data: T;
  /** Mensaje informativo opcional asociado al resultado. */
  message?: string;
  /** Indica si la operación terminó correctamente. */
  success: boolean;
}
