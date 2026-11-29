package com.example.Biblioteca_Inventario.controller;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.example.Biblioteca_Inventario.Service.RolesService;
import com.example.Biblioteca_Inventario.model.Roles;

@RestController
@RequestMapping("/roles")
public class RolesController {

    @Autowired
    private RolesService rolesServicio;

    @GetMapping
    public List<Roles> listaDeRoles() {
        return rolesServicio.listaDeRoles();
    }

    @PostMapping
    public ResponseEntity<Roles> crearRol(@RequestBody Roles rol) {
        Roles nuevoRol = rolesServicio.save(rol);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoRol);
    }

    @DeleteMapping("/{codr}")
    public ResponseEntity<Void> eliminarRol(@PathVariable Integer codr) {
        rolesServicio.eliminarRol(codr);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{codr}")
    public ResponseEntity<Roles> actualizarCompleta(@PathVariable Integer codr, @RequestBody Roles rol) {
        Roles rolActualizado = rolesServicio.actualizarRolCompleto(codr, rol);
        return ResponseEntity.ok(rolActualizado);
    }

    @PatchMapping("/{codr}")
    public ResponseEntity<Roles> actualizarParcial(@PathVariable Integer codr, @RequestBody Roles rol) {
        Roles rolActualizado = rolesServicio.actualizarRolParcial(codr, rol);
        return ResponseEntity.ok(rolActualizado);
    }
}