package com.example.Biblioteca_Inventario.controller;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.example.Biblioteca_Inventario.Service.DatosService;
import com.example.Biblioteca_Inventario.model.Datos;

@RestController
@RequestMapping("/datos")
public class DatosController {

    @Autowired
    private DatosService datosServicio;

    @GetMapping
    public List<Datos> listaDeDatos() {
        return datosServicio.listaDeDatos();
    }

    @PostMapping
    public ResponseEntity<Datos> crearDatos(@RequestBody Datos datos) {
        Datos nuevosDatos = datosServicio.save(datos);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevosDatos);
    }

    @DeleteMapping("/{ci}")
    public ResponseEntity<Void> eliminarDatos(@PathVariable Integer ci) {
        datosServicio.eliminarDatos(ci);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{ci}")
    public ResponseEntity<Datos> actualizarCompleta(@PathVariable Integer ci, @RequestBody Datos datos) {
        Datos datosActualizados = datosServicio.actualizarDatosCompleto(ci, datos);
        return ResponseEntity.ok(datosActualizados);
    }

    @PatchMapping("/{ci}")
    public ResponseEntity<Datos> actualizarParcial(@PathVariable Integer ci, @RequestBody Datos datos) {
        Datos datosActualizados = datosServicio.actualizarDatosParcial(ci, datos);
        return ResponseEntity.ok(datosActualizados);
    }
}