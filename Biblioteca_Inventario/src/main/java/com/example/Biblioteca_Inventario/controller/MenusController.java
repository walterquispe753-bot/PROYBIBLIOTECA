package com.example.Biblioteca_Inventario.controller;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.example.Biblioteca_Inventario.Service.MenusService;
import com.example.Biblioteca_Inventario.model.Menus;

@RestController
@RequestMapping("/menus")
public class MenusController {

    @Autowired
    private MenusService menusServicio;

    @GetMapping
    public List<Menus> listaDeMenus() {
        return menusServicio.listaDeMenus();
    }

    @PostMapping
    public ResponseEntity<Menus> crearMenu(@RequestBody Menus menu) {
        Menus nuevoMenu = menusServicio.save(menu);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoMenu);
    }

    @DeleteMapping("/{codm}")
    public ResponseEntity<Void> eliminarMenu(@PathVariable Integer codm) {
        menusServicio.eliminarMenu(codm);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{codm}")
    public ResponseEntity<Menus> actualizarCompleta(@PathVariable Integer codm, @RequestBody Menus menu) {
        Menus menuActualizado = menusServicio.actualizarMenuCompleto(codm, menu);
        return ResponseEntity.ok(menuActualizado);
    }

    @PatchMapping("/{codm}")
    public ResponseEntity<Menus> actualizarParcial(@PathVariable Integer codm, @RequestBody Menus menu) {
        Menus menuActualizado = menusServicio.actualizarMenuParcial(codm, menu);
        return ResponseEntity.ok(menuActualizado);
    }
}