package com.example.Biblioteca_Inventario.controller;

import java.util.List;

import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import com.example.Biblioteca_Inventario.model.Tipos;
import com.example.Biblioteca_Inventario.Service.TiposService;

@RestController
@RequestMapping("/tipos")
public class TiposController {

    private final TiposService service;

    public TiposController(TiposService service) {
        this.service = service;
    }

    // LISTAR TODOS LOS TIPOS
    @GetMapping
    public List<Tipos> listar() {
        return service.listar();
    }

    // BUSCAR TIPO POR CODIGO
    @GetMapping("/{codtipo}")
    public Tipos obtener(@PathVariable Integer codtipo) {
        return service.obtener(codtipo);
    }

    // REGISTRAR NUEVO TIPO
    @PostMapping
    public ResponseEntity<Tipos> guardar(
            @RequestBody Tipos dato) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(service.guardar(dato));
    }

    // MODIFICAR NOMBRE Y SW
    @PutMapping("/{codtipo}")
    public Tipos actualizar(
            @PathVariable Integer codtipo,
            @RequestBody Tipos dato) {

        return service.actualizar(codtipo, dato);
    }

    // INHABILITAR TIPO (ESTADO = 0)
    @PutMapping("/{codtipo}/eliminar")
    public ResponseEntity<Void> eliminar(
            @PathVariable Integer codtipo) {

        service.eliminar(codtipo);

        return ResponseEntity.noContent().build();
    }

    // HABILITAR TIPO (ESTADO = 1)
    @PutMapping("/{codtipo}/habilitar")
    public Tipos habilitar(
            @PathVariable Integer codtipo) {

        return service.habilitar(codtipo);
    }
}