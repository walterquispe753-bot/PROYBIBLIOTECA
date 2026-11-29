package com.example.Biblioteca_Inventario.controller;

import java.util.List;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import com.example.Biblioteca_Inventario.model.MDevol;
import com.example.Biblioteca_Inventario.Service.MDevolService;

@RestController
@RequestMapping("/mdevol")
public class MDevolController {
    private final MDevolService service;
    public MDevolController(MDevolService service) { this.service = service; }
    @GetMapping
    public List<MDevol> listar() { return service.listar(); }
    @GetMapping("/{coddev}")
    public MDevol obtener(@PathVariable Integer coddev) { return service.obtener(coddev); }
    @PostMapping
    public ResponseEntity<MDevol> guardar(@RequestBody MDevol dato) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.guardar(dato));
    }
    @PutMapping("/{coddev}")
    public MDevol actualizar(@PathVariable Integer coddev, @RequestBody MDevol dato) {
        return service.actualizar(coddev, dato);
    }
    @DeleteMapping("/{coddev}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer coddev) {
        service.eliminar(coddev);
        return ResponseEntity.noContent().build();
    }
}
