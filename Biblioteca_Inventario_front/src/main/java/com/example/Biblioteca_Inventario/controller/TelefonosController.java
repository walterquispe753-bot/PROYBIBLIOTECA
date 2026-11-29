package com.example.Biblioteca_Inventario.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.Biblioteca_Inventario.Service.TelefonosService;
import com.example.Biblioteca_Inventario.model.Telefonos;

@RestController
@RequestMapping("/telefonos")
public class TelefonosController {

    @Autowired
    private TelefonosService telefonosServicio;

    @GetMapping
    public List<Telefonos> listaDeTelefonos() {
        return telefonosServicio.listaDeTelefonos();
    }

    @PostMapping
    public ResponseEntity<Telefonos> crearTelefono(@RequestBody Telefonos telefono) {
        Telefonos nuevoTelefono = telefonosServicio.save(telefono);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoTelefono);
    }

    @DeleteMapping("/{codper}/{numero}")
    public ResponseEntity<Void> eliminarTelefono(@PathVariable Integer codper, @PathVariable String numero) {
        telefonosServicio.eliminarTelefono(codper, numero);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{codper}/{numero}")
    public ResponseEntity<Telefonos> actualizarTelefono(
            @PathVariable Integer codper, 
            @PathVariable String numero, 
            @RequestBody Telefonos telefono) {
        Telefonos telefonoActualizado = telefonosServicio.actualizarTelefono(codper, numero, telefono);
        return ResponseEntity.ok(telefonoActualizado);
    }
}