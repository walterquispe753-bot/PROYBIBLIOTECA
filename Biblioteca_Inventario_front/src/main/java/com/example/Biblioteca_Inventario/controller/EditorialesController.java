
package com.example.Biblioteca_Inventario.controller;

import java.util.List;

import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import com.example.Biblioteca_Inventario.model.Editoriales;
import com.example.Biblioteca_Inventario.Service.EditorialesService;

@RestController
@RequestMapping("/editoriales")
public class EditorialesController {

    private final EditorialesService service;

    public EditorialesController(EditorialesService service) {
        this.service = service;
    }

    // LISTAR TODAS LAS EDITORIALES
    @GetMapping
    public List<Editoriales> listar() {
        return service.listar();
    }

    // BUSCAR EDITORIAL POR CODIGO
    @GetMapping("/{code}")
    public Editoriales obtener(@PathVariable Integer code) {
        return service.obtener(code);
    }

    // REGISTRAR NUEVA EDITORIAL
    @PostMapping
    public ResponseEntity<Editoriales> guardar(
            @RequestBody Editoriales dato) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(service.guardar(dato));
    }

    // MODIFICAR EDITORIAL
    @PutMapping("/{code}")
    public Editoriales actualizar(
            @PathVariable Integer code,
            @RequestBody Editoriales dato) {

        return service.actualizar(code, dato);
    }

    // INHABILITAR EDITORIAL (ESTADO = 0)
    @PutMapping("/{code}/eliminar")
    public ResponseEntity<Void> eliminar(
            @PathVariable Integer code) {

        service.eliminar(code);

        return ResponseEntity.noContent().build();
    }

    // HABILITAR EDITORIAL (ESTADO = 1)
    @PutMapping("/{code}/habilitar")
    public Editoriales habilitar(
            @PathVariable Integer code) {

        return service.habilitar(code);
    }
}
