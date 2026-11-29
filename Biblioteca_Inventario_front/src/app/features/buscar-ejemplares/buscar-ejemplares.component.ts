import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { environment } from '../../../environments/environment';

interface TextoApi {
  codt: number;
  titulo: string;
  coda?: number;
  code?: number;
  codtipo?: number;
  coditipo?: number;
  fechapub?: string;
  estado?: number;
  autores?: string;
}

interface AreaApi {
  coda: number;
  nombre: string;
}

interface EditorialApi {
  code: number;
  nombre: string;
}

interface TipoApi {
  codtipo: number;
  nombre: string;
  sw?: number;
}

interface TipoTexApi {
  id?: {
    codt?: number;
    coditipo?: number;
    codtipo?: number;
  };
  docum?: string | null;
}

interface EscribenApi {
  id?: {
    codt?: number;
    coda?: number;
  };
  codt?: number;
  coda?: number;
}

interface AutorApi {
  coda: number;
  nombre: string;
  ap?: string | null;
  am?: string | null;
}

interface ResultadoTexto {
  codt: number;
  titulo: string;
  autor: string;
  editorial: string;
  fecha: string;
  area: string;
  tipo: string;
  esDigital: boolean;
  documentoPdf: string | null;
}

@Component({
  selector: 'app-buscar-ejemplares',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './buscar-ejemplares.component.html',
  styleUrl: './buscar-ejemplares.component.css'
})
export class BuscarEjemplaresComponent implements OnInit, OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly apiUrl = environment.apiUrl;

  textos: TextoApi[] = [];
  areas: AreaApi[] = [];
  editoriales: EditorialApi[] = [];
  tipos: TipoApi[] = [];
  tipoTextos: TipoTexApi[] = [];
  autoresPorTexto: EscribenApi[] = [];
  autores: AutorApi[] = [];

  filtroTitulo = '';
  filtroAutor = '';
  filtroArea = '';
  filtroEditorial = '';
  filtroTipo = '';
  pagina = 1;
  readonly porPagina = 10;

  cargando = false;
  errorGeneral = '';
  textoSeleccionado: ResultadoTexto | null = null;
  urlPdfSeleccionado: SafeResourceUrl | null = null;
  errorPdf = '';

  private urlObjetoPdf: string | null = null;

  ngOnInit(): void {
    this.cargarCatalogo();
  }

  ngOnDestroy(): void {
    this.cerrarVisor();
  }

  private cargarCatalogo(): void {
    this.cargando = true;
    this.errorGeneral = '';

    forkJoin({
      textos: this.http.get<TextoApi[]>(`${this.apiUrl}/textos`),
      areas: this.http.get<AreaApi[]>(`${this.apiUrl}/areas`),
      editoriales: this.http.get<EditorialApi[]>(`${this.apiUrl}/editoriales`),
      tipos: this.http.get<TipoApi[]>(`${this.apiUrl}/tipos`),
      tipoTextos: this.http.get<TipoTexApi[]>(`${this.apiUrl}/tipotex`),
      autoresPorTexto: this.http.get<EscribenApi[]>(`${this.apiUrl}/escriben`),
      autores: this.http.get<AutorApi[]>(`${this.apiUrl}/autores`)
    }).subscribe({
      next: data => {
        this.textos = data.textos ?? [];
        this.areas = data.areas ?? [];
        this.editoriales = data.editoriales ?? [];
        this.tipos = data.tipos ?? [];
        this.tipoTextos = data.tipoTextos ?? [];
        this.autoresPorTexto = data.autoresPorTexto ?? [];
        this.autores = data.autores ?? [];
        this.cargando = false;
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error al cargar el catálogo de ejemplares:', error);
        this.errorGeneral = this.mensajeError(error);
        this.cargando = false;
      }
    });
  }

  get resultados(): ResultadoTexto[] {
    const titulo = this.normalizar(this.filtroTitulo);
    const autor = this.normalizar(this.filtroAutor);
    const area = this.filtroArea;
    const editorial = this.filtroEditorial;
    const tipo = this.filtroTipo;

    return this.textos
      .filter(texto => Number(texto.estado ?? 1) === 1)
      .map(texto => this.crearResultado(texto))
      .filter(resultado =>
        this.normalizar(resultado.titulo).includes(titulo) &&
        this.normalizar(resultado.autor).includes(autor) &&
        (!area || resultado.area === area) &&
        (!editorial || resultado.editorial === editorial) &&
        (!tipo || resultado.tipo === tipo)
      );
  }

  get resultadosPagina(): ResultadoTexto[] {
    const paginaSegura = Math.min(Math.max(1, this.pagina), this.totalPaginas);
    const inicio = (paginaSegura - 1) * this.porPagina;
    return this.resultados.slice(inicio, inicio + this.porPagina);
  }

  get totalPaginas(): number {
    return Math.max(1, Math.ceil(this.resultados.length / this.porPagina));
  }

  get paginas(): number[] {
    const inicio = Math.max(1, Math.min(this.pagina - 2, this.totalPaginas - 4));
    const fin = Math.min(this.totalPaginas, inicio + 4);
    return Array.from({ length: fin - inicio + 1 }, (_, indice) => inicio + indice);
  }

  get areasDisponibles(): AreaApi[] {
    return this.areas.filter(area =>
      this.textos.some(texto => Number(texto.coda) === Number(area.coda))
    );
  }

  get editorialesDisponibles(): EditorialApi[] {
    return this.editoriales.filter(editorial =>
      this.textos.some(texto => Number(texto.code) === Number(editorial.code))
    );
  }

  get tiposDisponibles(): TipoApi[] {
    const codigos = new Set(
      this.textos.map(texto => this.codigoTipo(texto)).filter((codigo): codigo is number => codigo !== null)
    );
    return this.tipos.filter(tipo => codigos.has(Number(tipo.codtipo)));
  }

  aplicarFiltro(): void {
    this.pagina = 1;
  }

  visualizar(resultado: ResultadoTexto): void {
    this.textoSeleccionado = resultado;
    this.errorPdf = '';
    this.urlPdfSeleccionado = null;
    this.liberarUrlPdf();

    if (resultado.esDigital) {
      const url = resultado.documentoPdf ? this.resolverUrlPdf(resultado.documentoPdf) : null;
      if (!url) {
        this.errorPdf = resultado.documentoPdf
          ? 'No se pudo determinar una dirección válida para el archivo PDF.'
          : 'Este ejemplar digital todavía no tiene un archivo PDF asociado.';
      } else {
        this.http.get(url, { responseType: 'blob' }).subscribe({
          next: blob => {
            const pdfBlob = blob.type === 'application/pdf'
              ? blob
              : new Blob([blob], { type: 'application/pdf' });
            this.urlObjetoPdf = URL.createObjectURL(pdfBlob);
            this.urlPdfSeleccionado = this.sanitizer.bypassSecurityTrustResourceUrl(this.urlObjetoPdf);
          },
          error: (error: HttpErrorResponse) => {
            console.error('Error al obtener el PDF:', error);
            this.errorPdf = error.status === 403
              ? 'No tienes permisos para acceder a este archivo PDF.'
              : `No se pudo cargar el archivo PDF (HTTP ${error.status}).`;
          }
        });
      }
    }

    setTimeout(() => {
      document.getElementById('vista-ejemplar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  cerrarVisor(): void {
    this.liberarUrlPdf();
    this.textoSeleccionado = null;
    this.urlPdfSeleccionado = null;
    this.errorPdf = '';
  }

  cambiarPagina(pagina: number): void {
    this.pagina = Math.min(Math.max(1, pagina), this.totalPaginas);
  }

  private liberarUrlPdf(): void {
    if (this.urlObjetoPdf) {
      URL.revokeObjectURL(this.urlObjetoPdf);
      this.urlObjetoPdf = null;
    }
  }

  private crearResultado(texto: TextoApi): ResultadoTexto {
    const codtipo = this.codigoTipo(texto);
    const tipo = this.tipos.find(item => Number(item.codtipo) === codtipo);
    const tipoTexto = this.tipoTextos.find(item => Number(item.id?.codt) === Number(texto.codt));
    const documentoPdf = tipoTexto?.docum?.trim() || null;

    return {
      codt: Number(texto.codt),
      titulo: texto.titulo || `Texto ${texto.codt}`,
      autor: this.autoresDeTexto(texto),
      editorial: this.editoriales.find(item => Number(item.code) === Number(texto.code))?.nombre ?? '—',
      fecha: texto.fechapub || '—',
      area: this.areas.find(item => Number(item.coda) === Number(texto.coda))?.nombre ?? '—',
      tipo: tipo?.nombre ?? '—',
      esDigital: Number(tipo?.sw ?? 0) === 1,
      documentoPdf
    };
  }

  private codigoTipo(texto: TextoApi): number | null {
    const relacion = this.tipoTextos.find(item => Number(item.id?.codt) === Number(texto.codt));
    const codigo = relacion?.id?.coditipo ?? relacion?.id?.codtipo ?? texto.coditipo ?? texto.codtipo;
    const valor = Number(codigo);
    return Number.isInteger(valor) && valor > 0 ? valor : null;
  }

  private autoresDeTexto(texto: TextoApi): string {
    const codigos = this.autoresPorTexto
      .filter(item => Number(item.id?.codt ?? item.codt) === Number(texto.codt))
      .map(item => Number(item.id?.coda ?? item.coda))
      .filter(codigo => Number.isInteger(codigo) && codigo > 0);

    if (codigos.length) {
      return [...new Set(codigos)].map(codigo => {
        const autor = this.autores.find(item => Number(item.coda) === codigo);
        return autor
          ? [autor.ap, autor.am, autor.nombre].filter(Boolean).join(' ')
          : String(codigo);
      }).join(', ');
    }

    return String(texto.autores ?? '')
      .split('|')
      .map(nombre => nombre.trim())
      .filter(Boolean)
      .join(', ') || '—';
  }

  private resolverUrlPdf(documento: string): string | null {
    try {
      let limpio = documento.trim().replace(/\\/g, '/').replace(/^\/+/, '');

      if (limpio.startsWith('uploads/')) {
        limpio = limpio.slice('uploads/'.length);
      }

      const rutaRelativa = limpio.startsWith('documents/')
        ? `uploads/${limpio}`
        : `uploads/documents/${limpio}`;

      const apiBase = new URL(this.apiUrl);
      const url = new URL(rutaRelativa, `${this.apiUrl.replace(/\/+$/, '')}/`);
      if (!['http:', 'https:'].includes(url.protocol) || url.origin !== apiBase.origin) {
        return null;
      }
      return url.href;
    } catch {
      return null;
    }
  }

  private normalizar(valor: string): string {
    return valor.trim().toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  private mensajeError(error: HttpErrorResponse): string {
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor del catálogo.';
    }
    return `No se pudo cargar el catálogo (HTTP ${error.status}).`;
  }
}