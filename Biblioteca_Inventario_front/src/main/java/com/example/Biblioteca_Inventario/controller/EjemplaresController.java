package com.example.Biblioteca_Inventario.controller;

import java.util.List;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import com.example.Biblioteca_Inventario.model.Ejemplares;
import com.example.Biblioteca_Inventario.Service.EjemplaresService;

@RestController
@RequestMapping("/ejemplares")
public class EjemplaresController {
    private final EjemplaresService service;
    public EjemplaresController(EjemplaresService service) { this.service = service; }
    @GetMapping
    public List<Ejemplares> listar() { return service.listar(); }
    @GetMapping("/{codinv}")
    public Ejemplares obtener(@PathVariable Integer codinv) { return service.obtener(codinv); }
    @PostMapping
    public ResponseEntity<Ejemplares> guardar(@RequestBody Ejemplares dato) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.guardar(dato));
    }
    @PutMapping("/{codinv}")
    public Ejemplares actualizar(@PathVariable Integer codinv, @RequestBody Ejemplares dato) {
        return service.actualizar(codinv, dato);
    }
    @DeleteMapping("/{codinv}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer codinv) {
        service.eliminar(codinv);
        return ResponseEntity.noContent().build();
    }
}
