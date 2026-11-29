package com.example.Biblioteca_Inventario.controller;

import java.util.List;

import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import com.example.Biblioteca_Inventario.model.Areas;
import com.example.Biblioteca_Inventario.Service.AreasService;

@RestController
@RequestMapping("/areas")
public class AreasController {

    private final AreasService service;

    public AreasController(AreasService service) {
        this.service = service;
    }

    // LISTAR TODAS LAS AREAS
    @GetMapping
    public List<Areas> listar() {
        return service.listar();
    }

    // BUSCAR AREA POR CODIGO
    @GetMapping("/{coda}")
    public Areas obtener(@PathVariable Integer coda) {
        return service.obtener(coda);
    }

    // REGISTRAR NUEVA AREA
    @PostMapping
    public ResponseEntity<Areas> guardar(@RequestBody Areas dato) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(service.guardar(dato));
    }

    // MODIFICAR AREA
    @PutMapping("/{coda}")
    public Areas actualizar(
            @PathVariable Integer coda,
            @RequestBody Areas dato) {

        return service.actualizar(coda, dato);
    }

    // INHABILITAR AREA (ESTADO = 0)
    @PutMapping("/{coda}/eliminar")
    public ResponseEntity<Void> eliminar(
            @PathVariable Integer coda) {

        service.eliminar(coda);

        return ResponseEntity.noContent().build();
    }

    // HABILITAR AREA (ESTADO = 1)
    @PutMapping("/{coda}/habilitar")
    public Areas habilitar(@PathVariable Integer coda) {
        return service.habilitar(coda);
    }
}