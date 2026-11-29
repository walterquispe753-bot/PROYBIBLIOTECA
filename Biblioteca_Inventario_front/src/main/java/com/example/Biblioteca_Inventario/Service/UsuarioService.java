package com.example.Biblioteca_Inventario.Service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.example.Biblioteca_Inventario.model.Usuarios;
import com.example.Biblioteca_Inventario.repository.UsuariosRepo;

@Service
public class UsuarioService {
    
    @Autowired
    private UsuariosRepo usuarioRepo;
    
    public List<Usuarios> listaDeUsuarios() {
        return usuarioRepo.findAll();
    }

    public Usuarios save(Usuarios usuario) {
        return usuarioRepo.save(usuario);
    }

    public void eliminarUsuario(String login) {
        usuarioRepo.deleteById(login);
    }

    public Usuarios actualizarUsuarioCompleta(String login, Usuarios usuarioActualizado) {
        usuarioActualizado.setLogin(login); 
        return usuarioRepo.save(usuarioActualizado);
    }

    public Usuarios actualizarUsuarioParcial(String login, Usuarios datosNuevos) {
        Usuarios usuarioExistente = usuarioRepo.findById(login).orElseThrow(() -> 
            new RuntimeException("Usuario no encontrado con el login: " + login)
        );

        // Cambia esto dependiendo de si tu método en el modelo es getPasswd() o getPassword()
        if (datosNuevos.getPasswd() != null && !datosNuevos.getPasswd().isEmpty()) {
            usuarioExistente.setPasswd(datosNuevos.getPasswd());
        }
        if (datosNuevos.getEstado() != null) {
            usuarioExistente.setEstado(datosNuevos.getEstado());
        }
        if (datosNuevos.getPersonas() != null) {
            usuarioExistente.setPersonas(datosNuevos.getPersonas());
        }

        return usuarioRepo.save(usuarioExistente);
    }
}