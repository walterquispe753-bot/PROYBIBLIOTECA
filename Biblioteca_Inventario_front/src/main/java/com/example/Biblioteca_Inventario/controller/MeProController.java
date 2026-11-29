package com.example.Biblioteca_Inventario.controller;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.example.Biblioteca_Inventario.Service.MeProService;
import com.example.Biblioteca_Inventario.model.MePro;

@RestController
@RequestMapping("/mepro")
public class MeProController {

    @Autowired
    private MeProService meproServicio;

    @GetMapping
    public List<MePro> listaDeMepro() {
        return meproServicio.listaDeMepro();
    }

    @PostMapping
    public ResponseEntity<MePro> crearMepro(@RequestBody MePro mepro) {
        MePro nuevoMepro = meproServicio.save(mepro);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoMepro);
    }

    @DeleteMapping("/{codm}/{codp}")
    public ResponseEntity<Void> eliminarMepro(@PathVariable Integer codm, @PathVariable Integer codp) {
        MePro.MeproId id = new MePro.MeproId(codm, codp);
        meproServicio.eliminarMepro(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{codm}/{codp}")
    public ResponseEntity<MePro> actualizarCompleta(@PathVariable Integer codm, @PathVariable Integer codp, @RequestBody MePro mepro) {
        MePro.MeproId id = new MePro.MeproId(codm, codp);
        MePro meproActualizado = meproServicio.actualizarMeproCompleto(id, mepro);
        return ResponseEntity.ok(meproActualizado);
    }

    @PatchMapping("/{codm}/{codp}")
    public ResponseEntity<MePro> actualizarParcial(@PathVariable Integer codm, @PathVariable Integer codp, @RequestBody MePro mepro) {
        MePro.MeproId id = new MePro.MeproId(codm, codp);
        MePro meproActualizado = meproServicio.actualizarMeproParcial(id, mepro);
        return ResponseEntity.ok(meproActualizado);
    }
}