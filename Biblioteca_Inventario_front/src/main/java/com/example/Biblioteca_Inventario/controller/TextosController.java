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
import com.example.Biblioteca_Inventario.Service.TextosService;
import com.example.Biblioteca_Inventario.model.Textos;

@RestController
@RequestMapping("/textos")
public class TextosController {

    private final TextosService service;
    private final FileStorageService fileStorageService;

    public TextosController(TextosService service, FileStorageService fileStorageService) {
        this.service = service;
        this.fileStorageService = fileStorageService;
    }

    @GetMapping
    public List<Textos> listar() {
        return service.listar();
    }

    @GetMapping("/{codt}")
    public Textos obtener(@PathVariable Integer codt) {
        return service.obtener(codt);
    }

    @PostMapping
    public ResponseEntity<Textos> guardar(@RequestBody Textos dato) {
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

    @PutMapping("/{codt}")
    public ResponseEntity<Textos> actualizar(@PathVariable Integer codt, @RequestBody Textos dato) {
        return ResponseEntity.ok(service.actualizar(codt, dato));
    }

    @DeleteMapping("/{codt}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer codt) {
        service.eliminar(codt);
        return ResponseEntity.noContent().build();
    }
}