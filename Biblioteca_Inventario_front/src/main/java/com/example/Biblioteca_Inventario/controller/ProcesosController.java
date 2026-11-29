package com.example.Biblioteca_Inventario.controller;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.example.Biblioteca_Inventario.Service.ProcesosService;
import com.example.Biblioteca_Inventario.model.Procesos;

@RestController
@RequestMapping("/procesos")
public class ProcesosController {

    @Autowired
    private ProcesosService procesosServicio;

    @GetMapping
    public List<Procesos> listaDeProcesos() {
        return procesosServicio.listaDeProcesos();
    }

    @PostMapping
    public ResponseEntity<Procesos> crearProceso(@RequestBody Procesos proceso) {
        Procesos nuevoProceso = procesosServicio.save(proceso);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoProceso);
    }

    @DeleteMapping("/{codp}")
    public ResponseEntity<Void> eliminarProceso(@PathVariable Integer codp) {
        procesosServicio.eliminarProceso(codp);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{codp}")
    public ResponseEntity<Procesos> actualizarCompleta(@PathVariable Integer codp, @RequestBody Procesos proceso) {
        Procesos procesoActualizado = procesosServicio.actualizarProcesoCompleto(codp, proceso);
        return ResponseEntity.ok(procesoActualizado);
    }

    @PatchMapping("/{codp}")
    public ResponseEntity<Procesos> actualizarParcial(@PathVariable Integer codp, @RequestBody Procesos proceso) {
        Procesos procesoActualizado = procesosServicio.actualizarProcesoParcial(codp, proceso);
        return ResponseEntity.ok(procesoActualizado);
    }
}