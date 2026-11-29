package com.example.Biblioteca_Inventario.controller;

import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.example.Biblioteca_Inventario.Service.FileStorageService;
import com.example.Biblioteca_Inventario.Service.TipoTexService;
import com.example.Biblioteca_Inventario.model.TipoTex;
import com.example.Biblioteca_Inventario.model.TipoTexId;

@RestController
@RequestMapping("/tipotex")
public class TipoTexController {

    private final TipoTexService service;
    private final FileStorageService fileStorageService;

    public TipoTexController(TipoTexService service, FileStorageService fileStorageService) {
        this.service = service;
        this.fileStorageService = fileStorageService;
    }

    @GetMapping
    public List<TipoTex> listar() {
        return service.listar();
    }

    @GetMapping("/{codt}/{coditipo}")
    public TipoTex obtener(@PathVariable Integer codt, @PathVariable Integer coditipo) {
        return service.obtener(new TipoTexId(codt, coditipo));
    }

    @PostMapping
    public ResponseEntity<TipoTex> guardar(@RequestBody TipoTex dato) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(service.guardar(dato));
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Object> subirDocumentoPdf(@RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Collections.singletonMap("message", "Debe seleccionar un archivo PDF."));
        }

        String nombreOriginal = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";
        boolean esPdf = nombreOriginal.endsWith(".pdf") || "application/pdf".equals(contentType);

        if (!esPdf) {
            return ResponseEntity.badRequest()
                    .body(Collections.singletonMap("message", "Solo se permiten archivos en formato PDF."));
        }

        String nombreGuardado = fileStorageService.guardarDocumentoTexto(file);
        if (nombreGuardado == null || nombreGuardado.trim().isEmpty()) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("message", "No se pudo guardar el archivo PDF en el servidor."));
        }

        Map<String, String> respuesta = new HashMap<>();
        respuesta.put("docum", nombreGuardado);
        respuesta.put("archivo", nombreGuardado);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(respuesta);
    }

    @PutMapping("/{codt}/{coditipo}")
    public TipoTex actualizar(@PathVariable Integer codt, @PathVariable Integer coditipo, @RequestBody TipoTex dato) {
        return service.actualizar(new TipoTexId(codt, coditipo), dato);
    }

    @DeleteMapping("/{codt}/{coditipo}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer codt, @PathVariable Integer coditipo) {
        service.eliminar(new TipoTexId(codt, coditipo));
        return ResponseEntity.noContent().build();
    }
}