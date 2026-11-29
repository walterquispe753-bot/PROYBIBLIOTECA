package com.example.Biblioteca_Inventario.controller;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.example.Biblioteca_Inventario.Service.RolMeService;
import com.example.Biblioteca_Inventario.model.RolMe;

@RestController
@RequestMapping("/rolme")
public class RolMeController {

    @Autowired
    private RolMeService rolmeServicio;

    @GetMapping
    public List<RolMe> listaDeRolme() {
        return rolmeServicio.listaDeRolme();
    }

    @PostMapping
    public ResponseEntity<RolMe> crearRolme(@RequestBody RolMe rolme) {
        RolMe nuevoRolme = rolmeServicio.save(rolme);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoRolme);
    }

    @DeleteMapping("/{codr}/{codm}")
    public ResponseEntity<Void> eliminarRolme(@PathVariable Integer codr, @PathVariable Integer codm) {
        RolMe.RolmeId id = new RolMe.RolmeId(codr, codm);
        rolmeServicio.eliminarRolme(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{codr}/{codm}")
    public ResponseEntity<RolMe> actualizarCompleta(@PathVariable Integer codr, @PathVariable Integer codm, @RequestBody RolMe rolme) {
        RolMe.RolmeId id = new RolMe.RolmeId(codr, codm);
        RolMe rolmeActualizado = rolmeServicio.actualizarRolmeCompleto(id, rolme);
        return ResponseEntity.ok(rolmeActualizado);
    }

    @PatchMapping("/{codr}/{codm}")
    public ResponseEntity<RolMe> actualizarParcial(@PathVariable Integer codr, @PathVariable Integer codm, @RequestBody RolMe rolme) {
        RolMe.RolmeId id = new RolMe.RolmeId(codr, codm);
        RolMe rolmeActualizado = rolmeServicio.actualizarRolmeParcial(id, rolme);
        return ResponseEntity.ok(rolmeActualizado);
    }
}