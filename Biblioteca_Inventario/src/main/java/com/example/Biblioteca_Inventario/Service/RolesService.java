package com.example.Biblioteca_Inventario.Service;

import java.util.List;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.Biblioteca_Inventario.model.Roles;
import com.example.Biblioteca_Inventario.repository.RolesRepo;

@Service
public class RolesService {

    @Autowired
    private RolesRepo rolesRepo;

    public List<Roles> listaDeRoles() {
        return rolesRepo.findAll();
    }

    public Roles obtenerRol(Integer codr) {
        if (codr == null) {
            throw new IllegalArgumentException("Debe indicar el código del rol.");
        }
        return rolesRepo.findById(codr).orElseThrow(() ->
            new RuntimeException("No se encontró el rol con el código: " + codr)
        );
    }

    @Transactional
    public Roles save(Roles rol) {
        if (rol == null) {
            throw new IllegalArgumentException("Debe ingresar los datos del rol.");
        }

        String nombreNormalizado = normalizarNombre(rol.getNombre());
        if (nombreNormalizado.isEmpty()) {
            throw new IllegalArgumentException("Debe ingresar el nombre del rol.");
        }

        boolean duplicado = rolesRepo.findAll().stream()
            .anyMatch(r -> normalizarNombre(r.getNombre()).equals(nombreNormalizado));
        if (duplicado) {
            throw new IllegalStateException(
                "Ya existe un rol registrado con el nombre: " + rol.getNombre().trim()
            );
        }

        Integer id = rol.getCodr();
        if (id == null) {
            id = rolesRepo.findAll().stream()
                .map(Roles::getCodr)
                .filter(Objects::nonNull)
                .max(Integer::compareTo)
                .orElse(0) + 1;
            rol.setCodr(id);
        } else if (rolesRepo.existsById(id)) {
            throw new IllegalStateException(
                "Ya existe un rol con el código: " + id
            );
        }

        rol.setNombre(rol.getNombre().trim());
        if (rol.getEstado() == null) {
            rol.setEstado(1);
        }

        return rolesRepo.save(rol);
    }

    @Transactional
    public void eliminarRol(int codr) {
        Roles rolExistente = obtenerRol(codr);
        rolExistente.setEstado(0);
        rolesRepo.save(rolExistente);
    }

    @Transactional
    public Roles actualizarRolCompleto(Integer codr, Roles rolActualizado) {
        Roles rolExistente = obtenerRol(codr);

        if (rolActualizado == null) {
            throw new IllegalArgumentException("Debe ingresar los datos para actualizar el rol.");
        }

        String nombreNormalizado = normalizarNombre(rolActualizado.getNombre());
        if (nombreNormalizado.isEmpty()) {
            throw new IllegalArgumentException("Debe ingresar el nombre del rol.");
        }

        boolean duplicado = rolesRepo.findAll().stream()
            .anyMatch(r -> !Objects.equals(r.getCodr(), codr)
                && normalizarNombre(r.getNombre()).equals(nombreNormalizado));
        if (duplicado) {
            throw new IllegalStateException(
                "No se puede actualizar: ya existe otro rol con el nombre: " + rolActualizado.getNombre().trim()
            );
        }

        rolActualizado.setCodr(codr);
        rolActualizado.setNombre(rolActualizado.getNombre().trim());
        if (rolActualizado.getEstado() == null) {
            rolActualizado.setEstado(rolExistente.getEstado() != null ? rolExistente.getEstado() : 1);
        }

        return rolesRepo.save(rolActualizado);
    }

    @Transactional
    public Roles actualizarRolParcial(Integer codr, Roles datosNuevos) {
        Roles rolExistente = obtenerRol(codr);

        if (datosNuevos == null) {
            throw new IllegalArgumentException("Debe ingresar los datos a modificar.");
        }

        if (datosNuevos.getNombre() != null) {
            String nombreNormalizado = normalizarNombre(datosNuevos.getNombre());
            if (nombreNormalizado.isEmpty()) {
                throw new IllegalArgumentException("El nombre del rol no puede quedar vacío.");
            }

            boolean duplicado = rolesRepo.findAll().stream()
                .anyMatch(r -> !Objects.equals(r.getCodr(), codr)
                    && normalizarNombre(r.getNombre()).equals(nombreNormalizado));
            if (duplicado) {
                throw new IllegalStateException(
                    "No se puede modificar: ya existe otro rol con el nombre: " + datosNuevos.getNombre().trim()
                );
            }

            rolExistente.setNombre(datosNuevos.getNombre().trim());
        }

        if (datosNuevos.getEstado() != null) {
            rolExistente.setEstado(datosNuevos.getEstado());
        }

        return rolesRepo.save(rolExistente);
    }

    private String normalizarNombre(String nombre) {
        if (nombre == null) {
            return "";
        }
        return nombre.trim().replaceAll("\\s+", " ").toLowerCase();
    }
}