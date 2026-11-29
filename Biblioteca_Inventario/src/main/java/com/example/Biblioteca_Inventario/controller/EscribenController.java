package com.example.Biblioteca_Inventario.controller;

import java.util.List;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import com.example.Biblioteca_Inventario.model.Escriben;
import com.example.Biblioteca_Inventario.Service.EscribenService;
import com.example.Biblioteca_Inventario.model.EscribenId;

@RestController
@RequestMapping("/escriben")
public class EscribenController {
    private final EscribenService service;
    public EscribenController(EscribenService service) { this.service = service; }
    @GetMapping
    public List<Escriben> listar() { return service.listar(); }
    @GetMapping("/{coda}/{codt}")
    public Escriben obtener(@PathVariable Integer coda, @PathVariable Integer codt) { return service.obtener(new EscribenId(coda, codt)); }
    @PostMapping
    public ResponseEntity<Escriben> guardar(@RequestBody Escriben dato) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.guardar(dato));
    }
    @PutMapping("/{coda}/{codt}")
    public Escriben actualizar(@PathVariable Integer coda, @PathVariable Integer codt, @RequestBody Escriben dato) {
        return service.actualizar(new EscribenId(coda, codt), dato);
    }
    @DeleteMapping("/{coda}/{codt}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer coda, @PathVariable Integer codt) {
        service.eliminar(new EscribenId(coda, codt));
        return ResponseEntity.noContent().build();
    }
}
