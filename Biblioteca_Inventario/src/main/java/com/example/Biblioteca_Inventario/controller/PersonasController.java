package com.example.Biblioteca_Inventario.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.example.Biblioteca_Inventario.Service.PersonaService;
import com.example.Biblioteca_Inventario.model.Personas;
import com.example.Biblioteca_Inventario.model.Dto.PersonaActualizarDTO;

@RestController
@RequestMapping("/personas")
public class PersonasController {

    @Autowired
    private PersonaService personasServicio;
    
    @GetMapping
    public List<Personas> listaDePersonas() {
        return personasServicio.listaDePersonas();
    }

    @PostMapping
    public ResponseEntity<Personas> crearPersona(
            @RequestPart("persona") Personas persona,
            @RequestParam(value = "foto", required = false) MultipartFile foto) {
        Personas nuevaPersona = personasServicio.save(persona, foto);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevaPersona);
    }

    @DeleteMapping("/{codper}")
    public ResponseEntity<Void> eliminarPersona(@PathVariable Integer codper) {
        personasServicio.eliminarPersona(codper);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{codper}")
    public ResponseEntity<Personas> actualizarCompleta(
            @PathVariable Integer codper, 
            @RequestPart("persona") Personas persona,
            @RequestParam(value = "foto", required = false) MultipartFile foto) {
        Personas personaActualizada = personasServicio.actualizarPersonaCompleta(codper, persona, foto);
        return ResponseEntity.ok(personaActualizada);
    }

    @PatchMapping("/{codper}")
    public ResponseEntity<Personas> actualizarParcial(
            @PathVariable Integer codper, 
            @RequestPart(value = "dto", required = false) PersonaActualizarDTO dto,
            @RequestParam(value = "foto", required = false) MultipartFile foto) {
        
        // Si mandas el DTO junto con la foto, extraemos los datos de forma segura
        Personas personaDatos = (dto != null) ? dto.getPersona() : new Personas();
        List<String> telefonosDatos = (dto != null) ? dto.getTelefonos() : null;

        Personas personaActualizada = personasServicio.actualizarPersonaParcial(
                codper, 
                personaDatos, 
                telefonosDatos,
                foto
        );
        return ResponseEntity.ok(personaActualizada);
    }
}