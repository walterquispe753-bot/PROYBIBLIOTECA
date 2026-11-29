
package com.example.Biblioteca_Inventario.controller;

import java.util.List;

import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import com.example.Biblioteca_Inventario.model.Autores;
import com.example.Biblioteca_Inventario.Service.AutoresService;

@RestController
@RequestMapping("/autores")
public class AutoresController {

    private final AutoresService service;

    public AutoresController(AutoresService service) {
        this.service = service;
    }

    // LISTAR TODOS LOS AUTORES
    @GetMapping
    public List<Autores> listar() {
        return service.listar();
    }

    // BUSCAR AUTOR POR CODIGO
    @GetMapping("/{coda}")
    public Autores obtener(@PathVariable Integer coda) {
        return service.obtener(coda);
    }

    // REGISTRAR NUEVO AUTOR
    @PostMapping
    public ResponseEntity<Autores> guardar(
            @RequestBody Autores dato) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(service.guardar(dato));
    }

    // MODIFICAR DATOS DEL AUTOR
    @PutMapping("/{coda}")
    public Autores actualizar(
            @PathVariable Integer coda,
            @RequestBody Autores dato) {

        return service.actualizar(coda, dato);
    }

    // INHABILITAR AUTOR (ESTADO = 0)
    @PutMapping("/{coda}/eliminar")
    public ResponseEntity<Void> eliminar(
            @PathVariable Integer coda) {

        service.eliminar(coda);

        return ResponseEntity.noContent().build();
    }

    // HABILITAR AUTOR (ESTADO = 1)
    @PutMapping("/{coda}/habilitar")
    public Autores habilitar(
            @PathVariable Integer coda) {

        return service.habilitar(coda);
    }
}
