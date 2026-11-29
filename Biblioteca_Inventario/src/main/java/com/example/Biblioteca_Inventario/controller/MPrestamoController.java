package com.example.Biblioteca_Inventario.controller;

import java.util.List;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import com.example.Biblioteca_Inventario.model.MPrestamo;
import com.example.Biblioteca_Inventario.Service.MPrestamoService;

@RestController
@RequestMapping("/mprestamo")
public class MPrestamoController {
    private final MPrestamoService service;

    public MPrestamoController(MPrestamoService service) {
        this.service = service;
    }

    @GetMapping
    public List<MPrestamo> listar() { return service.listar(); }

    @GetMapping("/{codip}")
    public MPrestamo obtener(@PathVariable Integer codip) { return service.obtener(codip); }

    @PostMapping
    public ResponseEntity<MPrestamo> guardar(@RequestBody MPrestamo dato) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.guardar(dato));
    }

    @PutMapping("/{codip}")
    public MPrestamo actualizar(@PathVariable Integer codip, @RequestBody MPrestamo dato) {
        return service.actualizar(codip, dato);
    }

    @DeleteMapping("/{codip}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer codip) {
        service.eliminar(codip);
        return ResponseEntity.noContent().build();
    }
}