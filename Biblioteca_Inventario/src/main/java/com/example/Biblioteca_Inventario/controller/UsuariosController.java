package com.example.Biblioteca_Inventario.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.Biblioteca_Inventario.Service.UsuarioService;
import com.example.Biblioteca_Inventario.model.Usuarios;

@RestController
@RequestMapping("/usuarios")
public class UsuariosController {

    @Autowired
    private UsuarioService usuarioServicio;

    @GetMapping
    public List<Usuarios> listaDeUsuarios() {
        return usuarioServicio.listaDeUsuarios();
    }

    @PostMapping
    public ResponseEntity<Usuarios> crearUsuario(@RequestBody Usuarios usuario) {
        Usuarios nuevoUsuario = usuarioServicio.save(usuario);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoUsuario);
    }

    @DeleteMapping("/{login}")
    public ResponseEntity<Void> eliminarUsuario(@PathVariable String login) {
        usuarioServicio.eliminarUsuario(login);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{login}")
    public ResponseEntity<Usuarios> actualizarCompleta(@PathVariable String login, @RequestBody Usuarios usuario) {
        Usuarios usuarioActualizado = usuarioServicio.actualizarUsuarioCompleta(login, usuario);
        return ResponseEntity.ok(usuarioActualizado);
    }

    @PatchMapping("/{login}")
    public ResponseEntity<Usuarios> actualizarParcial(@PathVariable String login, @RequestBody Usuarios usuario) {
        Usuarios usuarioActualizado = usuarioServicio.actualizarUsuarioParcial(login, usuario);
        return ResponseEntity.ok(usuarioActualizado);
    }
}