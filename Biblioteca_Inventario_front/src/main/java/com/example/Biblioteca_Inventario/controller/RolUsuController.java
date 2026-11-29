package com.example.Biblioteca_Inventario.controller;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.example.Biblioteca_Inventario.Service.RolUsuService;
import com.example.Biblioteca_Inventario.model.RolUsu;

@RestController
@RequestMapping("/rolusu")
public class RolUsuController {

    @Autowired
    private RolUsuService rolusuServicio;

    @GetMapping
    public List<RolUsu> listaDeRolusu() {
        return rolusuServicio.listaDeRolusu();
    }

    @PostMapping
    public ResponseEntity<RolUsu> crearRolusu(@RequestBody RolUsu rolusu) {
        RolUsu nuevoRolusu = rolusuServicio.save(rolusu);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoRolusu);
    }

    @DeleteMapping("/{codr}/{login}")
    public ResponseEntity<Void> eliminarRolusu(@PathVariable Integer codr, @PathVariable String login) {
        RolUsu.RolusuId id = new RolUsu.RolusuId(codr, login);
        rolusuServicio.eliminarRolusu(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{codr}/{login}")
    public ResponseEntity<RolUsu> actualizarCompleta(@PathVariable Integer codr, @PathVariable String login, @RequestBody RolUsu rolusu) {
        RolUsu.RolusuId id = new RolUsu.RolusuId(codr, login);
        RolUsu rolusuActualizado = rolusuServicio.actualizarRolusuCompleto(id, rolusu);
        return ResponseEntity.ok(rolusuActualizado);
    }

    @PatchMapping("/{codr}/{login}")
    public ResponseEntity<RolUsu> actualizarParcial(@PathVariable Integer codr, @PathVariable String login, @RequestBody RolUsu rolusu) {
        RolUsu.RolusuId id = new RolUsu.RolusuId(codr, login);
        RolUsu rolusuActualizado = rolusuServicio.actualizarRolusuParcial(id, rolusu);
        return ResponseEntity.ok(rolusuActualizado);
    }
}