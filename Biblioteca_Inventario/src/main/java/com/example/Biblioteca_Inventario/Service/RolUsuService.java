package com.example.Biblioteca_Inventario.Service;

import java.util.List;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.model.RolUsu;
import com.example.Biblioteca_Inventario.model.Roles;
import com.example.Biblioteca_Inventario.model.Usuarios;
import com.example.Biblioteca_Inventario.repository.RolUsuRepo;
import com.example.Biblioteca_Inventario.repository.RolesRepo;
import com.example.Biblioteca_Inventario.repository.UsuariosRepo;

@Service
public class RolUsuService {

    @Autowired
    private RolUsuRepo rolusuRepo;

    @Autowired
    private RolesRepo rolesRepo;

    @Autowired
    private UsuariosRepo usuariosRepo;

    public List<RolUsu> listaDeRolusu() {
        return rolusuRepo.findAll();
    }

    public RolUsu obtenerRolusu(RolUsu.RolusuId id) {
        if (id == null || id.getCodr() == null || id.getLogin() == null || id.getLogin().isBlank()) {
            throw new IllegalArgumentException("Debe indicar el código del rol (codr) y el login del usuario.");
        }
        return rolusuRepo.findById(id).orElseThrow(() ->
            new RuntimeException("No se encontró la asignación rol-usuario con codr=" + id.getCodr() + " y login=" + id.getLogin() + ".")
        );
    }

    @Transactional
    public RolUsu save(RolUsu rolusu) {
        if (rolusu == null) {
            throw new IllegalArgumentException("Debe ingresar los datos de la asignación rol-usuario.");
        }

        Integer codr = resolverCodr(rolusu);
        String login = resolverLogin(rolusu);

        if (codr == null || login == null || login.isBlank()) {
            throw new IllegalArgumentException("Debe indicar un rol (codr) y un usuario (login) válidos.");
        }

        String loginNormalizado = login.trim();
        Roles rol = rolesRepo.findById(codr).orElseThrow(() ->
            new RuntimeException("No se encontró el rol con el código: " + codr)
        );
        Usuarios usuario = usuariosRepo.findById(loginNormalizado).orElseThrow(() ->
            new RuntimeException("No se encontró el usuario con el login: " + loginNormalizado)
        );

        RolUsu.RolusuId id = new RolUsu.RolusuId(codr, loginNormalizado);
        if (rolusuRepo.existsById(id)) {
            throw new IllegalStateException(
                "El usuario \"" + loginNormalizado + "\" ya tiene asignado el rol \"" + rol.getNombre() + "\"."
            );
        }

        rolusu.setId(id);
        rolusu.setRoles(rol);
        rolusu.setUsuarios(usuario);

        return rolusuRepo.save(rolusu);
    }

    @Transactional
    public void eliminarRolusu(RolUsu.RolusuId id) {
        RolUsu existente = obtenerRolusu(id);
        rolusuRepo.delete(existente);
    }

    @Transactional
    public RolUsu actualizarRolusuCompleto(RolUsu.RolusuId id, RolUsu rolusuActualizado) {
        obtenerRolusu(id);

        if (rolusuActualizado == null) {
            throw new IllegalArgumentException("Debe ingresar los datos para actualizar la asignación rol-usuario.");
        }

        Integer codr = resolverCodr(rolusuActualizado) != null ? resolverCodr(rolusuActualizado) : id.getCodr();
        String loginResuelto = resolverLogin(rolusuActualizado);
        String login = (loginResuelto != null && !loginResuelto.isBlank()) ? loginResuelto.trim() : id.getLogin();

        Roles rol = rolesRepo.findById(codr).orElseThrow(() ->
            new RuntimeException("No se encontró el rol con el código: " + codr)
        );
        Usuarios usuario = usuariosRepo.findById(login).orElseThrow(() ->
            new RuntimeException("No se encontró el usuario con el login: " + login)
        );

        RolUsu.RolusuId nuevoId = new RolUsu.RolusuId(codr, login);
        if (!Objects.equals(id, nuevoId) && rolusuRepo.existsById(nuevoId)) {
            throw new IllegalStateException(
                "No se puede actualizar: ya existe la asignación del rol " + codr + " para el usuario \"" + login + "\"."
            );
        }

        rolusuActualizado.setId(nuevoId);
        rolusuActualizado.setRoles(rol);
        rolusuActualizado.setUsuarios(usuario);

        return rolusuRepo.save(rolusuActualizado);
    }

    @Transactional
    public RolUsu actualizarRolusuParcial(RolUsu.RolusuId id, RolUsu datosNuevos) {
        RolUsu rolusuExistente = obtenerRolusu(id);

        if (datosNuevos == null) {
            throw new IllegalArgumentException("Debe ingresar los datos a modificar.");
        }

        Integer codr = resolverCodr(datosNuevos);
        String login = resolverLogin(datosNuevos);

        if (codr != null || (login != null && !login.isBlank())) {
            Integer finalCodr = codr != null ? codr : rolusuExistente.getRoles().getCodr();
            String finalLogin = (login != null && !login.isBlank())
                ? login.trim()
                : rolusuExistente.getUsuarios().getLogin();

            Roles rol = rolesRepo.findById(finalCodr).orElseThrow(() ->
                new RuntimeException("No se encontró el rol con el código: " + finalCodr)
            );
            Usuarios usuario = usuariosRepo.findById(finalLogin).orElseThrow(() ->
                new RuntimeException("No se encontró el usuario con el login: " + finalLogin)
            );

            RolUsu.RolusuId nuevoId = new RolUsu.RolusuId(finalCodr, finalLogin);
            if (!Objects.equals(id, nuevoId) && rolusuRepo.existsById(nuevoId)) {
                throw new IllegalStateException(
                    "No se puede modificar: ya existe la asignación del rol " + finalCodr + " para el usuario \"" + finalLogin + "\"."
                );
            }

            rolusuExistente.setId(nuevoId);
            rolusuExistente.setRoles(rol);
            rolusuExistente.setUsuarios(usuario);
        }

        return rolusuRepo.save(rolusuExistente);
    }

    private Integer resolverCodr(RolUsu rolusu) {
        if (rolusu.getRoles() != null && rolusu.getRoles().getCodr() != null) {
            return rolusu.getRoles().getCodr();
        }
        if (rolusu.getId() != null && rolusu.getId().getCodr() != null) {
            return rolusu.getId().getCodr();
        }
        return null;
    }

    private String resolverLogin(RolUsu rolusu) {
        if (rolusu.getUsuarios() != null && rolusu.getUsuarios().getLogin() != null) {
            return rolusu.getUsuarios().getLogin();
        }
        if (rolusu.getId() != null && rolusu.getId().getLogin() != null) {
            return rolusu.getId().getLogin();
        }
        return null;
    }
}