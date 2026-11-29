package com.example.Biblioteca_Inventario.controller;

import java.util.List;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import com.example.Biblioteca_Inventario.model.DDevol;
import com.example.Biblioteca_Inventario.Service.DDevolService;
import com.example.Biblioteca_Inventario.model.DDevolId;

@RestController
@RequestMapping("/ddevol")
public class DDevolController {
    private final DDevolService service;
    public DDevolController(DDevolService service) { this.service = service; }
    @GetMapping
    public List<DDevol> listar() { return service.listar(); }
    @GetMapping("/{coddev}/{codinv}")
    public DDevol obtener(@PathVariable Integer coddev, @PathVariable Integer codinv) { return service.obtener(new DDevolId(coddev, codinv)); }
    @PostMapping
    public ResponseEntity<DDevol> guardar(@RequestBody DDevol dato) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.guardar(dato));
    }
    @PutMapping("/{coddev}/{codinv}")
    public DDevol actualizar(@PathVariable Integer coddev, @PathVariable Integer codinv, @RequestBody DDevol dato) {
        return service.actualizar(new DDevolId(coddev, codinv), dato);
    }
    @DeleteMapping("/{coddev}/{codinv}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer coddev, @PathVariable Integer codinv) {
        service.eliminar(new DDevolId(coddev, codinv));
        return ResponseEntity.noContent().build();
    }
}
