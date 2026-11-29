package com.example.Biblioteca_Inventario.controller;

import java.util.List;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import com.example.Biblioteca_Inventario.model.DPrestamo;
import com.example.Biblioteca_Inventario.Service.DPrestamoService;
import com.example.Biblioteca_Inventario.model.DPrestamoId;

@RestController
@RequestMapping("/dprestamo")
public class DPrestamoController {
    private final DPrestamoService service;
    public DPrestamoController(DPrestamoService service) { this.service = service; }
    @GetMapping
    public List<DPrestamo> listar() { return service.listar(); }
    @GetMapping("/{codip}/{codinv}")
    public DPrestamo obtener(@PathVariable Integer codip, @PathVariable Integer codinv) { return service.obtener(new DPrestamoId(codip, codinv)); }
    @PostMapping
    public ResponseEntity<DPrestamo> guardar(@RequestBody DPrestamo dato) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.guardar(dato));
    }
    @PutMapping("/{codip}/{codinv}")
    public DPrestamo actualizar(@PathVariable Integer codip, @PathVariable Integer codinv, @RequestBody DPrestamo dato) {
        return service.actualizar(new DPrestamoId(codip, codinv), dato);
    }
    @DeleteMapping("/{codip}/{codinv}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer codip, @PathVariable Integer codinv) {
        service.eliminar(new DPrestamoId(codip, codinv));
        return ResponseEntity.noContent().build();
    }
}
